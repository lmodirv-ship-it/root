// Captures a PayPal order, creates the platform order, items, and payment record.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.0";
import { corsHeaders, getPayPalAccessToken, PAYPAL_BASE } from "../_shared/paypal.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Missing authorization" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const authClient = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user } } = await authClient.auth.getUser();
    if (!user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { order_id } = await req.json();
    if (!order_id) {
      return new Response(JSON.stringify({ error: "order_id required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const accessToken = await getPayPalAccessToken();
    const capRes = await fetch(`${PAYPAL_BASE}/v2/checkout/orders/${order_id}/capture`, {
      method: "POST",
      headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
    });
    const capData = await capRes.json();
    if (!capRes.ok || capData.status !== "COMPLETED") {
      console.error("Capture failed:", capData);
      return new Response(JSON.stringify({ error: "Capture failed", details: capData }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const captureId = capData.purchase_units?.[0]?.payments?.captures?.[0]?.id;
    const amountVal = Number(capData.purchase_units?.[0]?.payments?.captures?.[0]?.amount?.value || 0);
    const currency = (capData.purchase_units?.[0]?.payments?.captures?.[0]?.amount?.currency_code || "USD").toLowerCase();

    const admin = createClient(supabaseUrl, serviceKey);

    // Find session
    const { data: session } = await admin
      .from("payment_sessions")
      .select("*")
      .eq("stripe_session_id", `pp_${order_id}`)
      .maybeSingle();

    if (!session) {
      return new Response(JSON.stringify({ error: "Session not found" }), {
        status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Resolve products + create order
    const cart = (session.cart_snapshot as any[]) || [];
    const productIds = cart.map((c: any) => c.product_id);
    const { data: products } = await admin.from("products").select("id, name, price, store_id").in("id", productIds);
    const pmap = new Map((products || []).map((p: any) => [p.id, p]));
    const storeId = (products || [])[0]?.store_id || null;
    const subtotal = cart.reduce((s, c) => s + (Number((pmap.get(c.product_id) as any)?.price) || 0) * c.quantity, 0);

    const { data: order, error: orderErr } = await admin.from("orders").insert({
      customer_id: user.id,
      store_id: storeId,
      status: "paid",
      payment_method: "paypal",
      subtotal,
      total: amountVal,
      shipping_address: (session.shipping_info as any)?.address || null,
      shipping_city: (session.shipping_info as any)?.city || null,
      shipping_phone: (session.shipping_info as any)?.phone || null,
    }).select().single();

    if (orderErr) {
      console.error("Order creation error:", orderErr);
      return new Response(JSON.stringify({ error: "Order creation failed" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Items
    const itemsRows = cart.map((c: any) => ({
      order_id: order.id,
      product_id: c.product_id,
      quantity: c.quantity,
      price: Number((pmap.get(c.product_id) as any)?.price || 0),
      selected_color: c.selected_color,
      selected_size: c.selected_size,
    }));
    if (itemsRows.length) await admin.from("order_items").insert(itemsRows);

    // Payment record
    await admin.from("payments").insert({
      order_id: order.id,
      user_id: user.id,
      amount: amountVal,
      currency,
      payment_method: "paypal",
      status: "completed",
      paypal_order_id: order_id,
      paypal_capture_id: captureId,
      paid_at: new Date().toISOString(),
      environment: "sandbox",
    });

    await admin.from("payment_sessions").update({
      status: "paid",
      order_id: order.id,
      completed_at: new Date().toISOString(),
    }).eq("id", session.id);

    return new Response(JSON.stringify({ success: true, order_id: order.id, order_number: order.order_number }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("capture-paypal-order error:", err);
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
