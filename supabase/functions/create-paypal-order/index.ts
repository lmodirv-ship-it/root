// Creates a PayPal order from validated server-side prices.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.0";
import { corsHeaders, getPayPalAccessToken, PAYPAL_BASE } from "../_shared/paypal.ts";

interface CartItem {
  product_id: string;
  quantity: number;
  selected_color?: string | null;
  selected_size?: string | null;
}

interface RequestBody {
  items: CartItem[];
  currency?: string;
  shipping_fee?: number;
  tax?: number;
  shipping_info?: Record<string, unknown>;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Missing authorization" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const authClient = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user } } = await authClient.auth.getUser();
    if (!user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = (await req.json()) as RequestBody;
    if (!body.items?.length) {
      return new Response(JSON.stringify({ error: "Cart is empty" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const adminClient = createClient(supabaseUrl, serviceKey);
    const productIds = body.items.map((i) => i.product_id);
    const { data: dbProducts } = await adminClient
      .from("products")
      .select("id, name, price, status")
      .in("id", productIds);
    if (!dbProducts?.length) {
      return new Response(JSON.stringify({ error: "Invalid products" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const map = new Map(dbProducts.map((p: any) => [p.id, p]));
    let subtotal = 0;
    const items = body.items.map((it) => {
      const p: any = map.get(it.product_id);
      if (!p || p.status !== "active") throw new Error(`Product unavailable: ${it.product_id}`);
      const qty = Math.max(1, Math.min(999, Math.floor(it.quantity || 1)));
      const price = Number(p.price);
      subtotal += price * qty;
      return { name: p.name.slice(0, 127), unit_amount: { currency_code: (body.currency || "USD").toUpperCase(), value: price.toFixed(2) }, quantity: String(qty) };
    });

    const shipping = Math.max(0, Number(body.shipping_fee) || 0);
    const tax = Math.max(0, Number(body.tax) || 0);
    const total = subtotal + shipping + tax;
    const currency = (body.currency || "USD").toUpperCase();

    const accessToken = await getPayPalAccessToken();
    const orderRes = await fetch(`${PAYPAL_BASE}/v2/checkout/orders`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        intent: "CAPTURE",
        purchase_units: [{
          amount: {
            currency_code: currency,
            value: total.toFixed(2),
            breakdown: {
              item_total: { currency_code: currency, value: subtotal.toFixed(2) },
              shipping: { currency_code: currency, value: shipping.toFixed(2) },
              tax_total: { currency_code: currency, value: tax.toFixed(2) },
            },
          },
          items,
        }],
      }),
    });
    const orderData = await orderRes.json();
    if (!orderRes.ok) {
      console.error("PayPal create order error:", orderData);
      return new Response(JSON.stringify({ error: "PayPal order creation failed", details: orderData }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Persist as a payment_session (stripe_session_id stores PayPal order id)
    await adminClient.from("payment_sessions").insert({
      user_id: user.id,
      stripe_session_id: `pp_${orderData.id}`,
      amount: total,
      currency: currency.toLowerCase(),
      status: "pending",
      cart_snapshot: body.items,
      shipping_info: { ...(body.shipping_info || {}), provider: "paypal" },
      environment: "sandbox",
    });

    return new Response(JSON.stringify({ order_id: orderData.id }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("create-paypal-order error:", err);
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
