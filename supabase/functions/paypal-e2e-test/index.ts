// End-to-end PayPal sandbox test:
// create order → capture (sandbox auto-approves test buyer) → verify DB rows.
// NOTE: Sandbox capture requires an approved order. Without buyer approval,
// capture will fail with ORDER_NOT_APPROVED. This function therefore:
//  - creates a PayPal order via our create-paypal-order logic
//  - returns the approval URL for manual approval, OR
//  - if `order_id` + `approved=true` is provided, runs capture and verifies DB.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.0";
import { corsHeaders, getPayPalAccessToken, PAYPAL_BASE } from "../_shared/paypal.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return json({ error: "Missing authorization" }, 401);
    }
    const authClient = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user } } = await authClient.auth.getUser();
    if (!user) return json({ error: "Unauthorized" }, 401);

    const admin = createClient(supabaseUrl, serviceKey);
    const body = await req.json().catch(() => ({}));
    const phase: "create" | "capture" | "verify" = body.phase || "create";
    const accessToken = await getPayPalAccessToken();

    // ============ PHASE 1: CREATE ============
    if (phase === "create") {
      // Pick first active product as test item
      const { data: products } = await admin
        .from("products")
        .select("id, name, price, store_id, status")
        .eq("status", "active")
        .limit(1);
      if (!products?.length) return json({ error: "No active products to test" }, 400);

      const p = products[0];
      const qty = 1;
      const subtotal = Number(p.price) * qty;
      const total = subtotal;
      const currency = "USD";

      const orderRes = await fetch(`${PAYPAL_BASE}/v2/checkout/orders`, {
        method: "POST",
        headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          intent: "CAPTURE",
          purchase_units: [{
            amount: {
              currency_code: currency,
              value: total.toFixed(2),
              breakdown: {
                item_total: { currency_code: currency, value: subtotal.toFixed(2) },
                shipping: { currency_code: currency, value: "0.00" },
                tax_total: { currency_code: currency, value: "0.00" },
              },
            },
            items: [{
              name: String(p.name).slice(0, 127),
              unit_amount: { currency_code: currency, value: Number(p.price).toFixed(2) },
              quantity: String(qty),
            }],
          }],
          application_context: {
            return_url: `${supabaseUrl}/e2e-return`,
            cancel_url: `${supabaseUrl}/e2e-cancel`,
            user_action: "PAY_NOW",
          },
        }),
      });
      const orderData = await orderRes.json();
      if (!orderRes.ok) return json({ error: "create failed", details: orderData }, 500);

      const approveLink = orderData.links?.find((l: any) => l.rel === "approve")?.href;

      await admin.from("payment_sessions").insert({
        user_id: user.id,
        stripe_session_id: `pp_${orderData.id}`,
        amount: total,
        currency: currency.toLowerCase(),
        status: "pending",
        cart_snapshot: [{ product_id: p.id, quantity: qty }],
        shipping_info: { provider: "paypal", e2e_test: true },
        environment: "sandbox",
      });

      return json({
        phase: "create",
        order_id: orderData.id,
        status: orderData.status,
        approve_url: approveLink,
        next_step: "Open approve_url in sandbox buyer, then call this function with phase='capture' and order_id.",
      });
    }

    // ============ PHASE 2: CAPTURE ============
    if (phase === "capture") {
      const orderId = body.order_id;
      if (!orderId) return json({ error: "order_id required" }, 400);

      const capRes = await fetch(`${PAYPAL_BASE}/v2/checkout/orders/${orderId}/capture`, {
        method: "POST",
        headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
      });
      const capData = await capRes.json();
      if (!capRes.ok || capData.status !== "COMPLETED") {
        return json({ error: "capture failed", details: capData }, 400);
      }

      const captureId = capData.purchase_units?.[0]?.payments?.captures?.[0]?.id;
      const amountVal = Number(capData.purchase_units?.[0]?.payments?.captures?.[0]?.amount?.value || 0);

      // Resolve session and create order/payment rows
      const { data: session } = await admin
        .from("payment_sessions").select("*")
        .eq("stripe_session_id", `pp_${orderId}`).maybeSingle();
      if (!session) return json({ error: "session missing" }, 404);

      const cart = (session.cart_snapshot as any[]) || [];
      const productIds = cart.map((c: any) => c.product_id);
      const { data: products } = await admin.from("products").select("id, name, price, store_id").in("id", productIds);
      const pmap = new Map((products || []).map((p: any) => [p.id, p]));
      const subtotal = cart.reduce((s, c) => s + (Number((pmap.get(c.product_id) as any)?.price) || 0) * c.quantity, 0);

      const { data: order, error: oErr } = await admin.from("orders").insert({
        customer_id: user.id,
        store_id: (products || [])[0]?.store_id || null,
        status: "paid",
        payment_method: "paypal",
        subtotal,
        total: amountVal,
      }).select().single();
      if (oErr) return json({ error: "order insert failed", details: oErr }, 500);

      await admin.from("order_items").insert(cart.map((c: any) => ({
        order_id: order.id,
        product_id: c.product_id,
        quantity: c.quantity,
        price: Number((pmap.get(c.product_id) as any)?.price || 0),
      })));

      await admin.from("payments").insert({
        order_id: order.id,
        user_id: user.id,
        amount: amountVal,
        currency: "usd",
        payment_method: "paypal",
        status: "completed",
        paypal_order_id: orderId,
        paypal_capture_id: captureId,
        paid_at: new Date().toISOString(),
        environment: "sandbox",
      });

      await admin.from("payment_sessions").update({
        status: "paid", order_id: order.id, completed_at: new Date().toISOString(),
      }).eq("id", session.id);

      return json({
        phase: "capture",
        order_id: orderId,
        capture_id: captureId,
        db_order_id: order.id,
        order_number: order.order_number,
        next_step: "Call phase='verify' with order_id to confirm DB + webhook state.",
      });
    }

    // ============ PHASE 3: VERIFY ============
    if (phase === "verify") {
      const orderId = body.order_id;
      if (!orderId) return json({ error: "order_id required" }, 400);

      const { data: session } = await admin.from("payment_sessions")
        .select("id, status, order_id, completed_at")
        .eq("stripe_session_id", `pp_${orderId}`).maybeSingle();
      const { data: payment } = await admin.from("payments")
        .select("id, status, amount, paypal_capture_id, paid_at, notes")
        .eq("paypal_order_id", orderId).maybeSingle();
      const { data: order } = session?.order_id
        ? await admin.from("orders").select("id, order_number, status, total, payment_method").eq("id", session.order_id).maybeSingle()
        : { data: null } as any;
      const { data: items } = order?.id
        ? await admin.from("order_items").select("id, product_id, quantity, price").eq("order_id", order.id)
        : { data: [] } as any;

      const checks = {
        session_paid: session?.status === "paid",
        payment_completed: payment?.status === "completed",
        order_created: !!order?.id,
        items_inserted: (items?.length || 0) > 0,
        webhook_seen: !!payment?.notes?.includes("Webhook confirmed"),
      };
      const passed = Object.values(checks).every(Boolean);

      return json({
        phase: "verify",
        passed,
        checks,
        session, payment, order, items,
      });
    }

    return json({ error: "unknown phase" }, 400);
  } catch (err) {
    console.error("paypal-e2e-test error:", err);
    return json({ error: err instanceof Error ? err.message : "Unknown" }, 500);
  }
});

function json(obj: unknown, status = 200) {
  return new Response(JSON.stringify(obj, null, 2), {
    status, headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
