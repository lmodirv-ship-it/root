// Creates a Stripe Embedded Checkout Session for the current cart.
// Returns { client_secret, session_id } so the frontend can mount the embedded form.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.0";
import { createStripeClient, corsHeaders } from "../_shared/stripe.ts";

interface CartItem {
  product_id: string;
  name: string;
  price: number; // unit price in major units
  quantity: number;
  image?: string;
  selected_color?: string | null;
  selected_size?: string | null;
}

interface RequestBody {
  items: CartItem[];
  currency?: string;
  shipping_fee?: number;
  tax?: number;
  shipping_info?: Record<string, unknown>;
  return_url?: string;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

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

    // Auth client to identify the user
    const authClient = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: authError } = await authClient.auth.getUser();
    if (authError || !user) {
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

    const currency = (body.currency || "usd").toLowerCase();
    const stripe = createStripeClient("sandbox");

    // SECURITY: NEVER trust client-supplied prices. Fetch from DB.
    const adminClient = createClient(supabaseUrl, serviceKey);
    const productIds = body.items.map((i) => i.product_id);
    const { data: dbProducts, error: prodErr } = await adminClient
      .from("products")
      .select("id, name, price, image_url, status")
      .in("id", productIds);

    if (prodErr || !dbProducts?.length) {
      return new Response(JSON.stringify({ error: "Invalid products" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const priceMap = new Map(dbProducts.map((p: any) => [p.id, p]));
    const validatedItems: Array<{ product_id: string; name: string; price: number; image?: string; quantity: number; selected_color?: string|null; selected_size?: string|null }> = [];

    for (const item of body.items) {
      const dbProd: any = priceMap.get(item.product_id);
      if (!dbProd || dbProd.status !== "active") {
        return new Response(JSON.stringify({ error: `Product unavailable: ${item.product_id}` }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const qty = Math.max(1, Math.min(999, Math.floor(item.quantity || 1)));
      validatedItems.push({
        product_id: dbProd.id,
        name: dbProd.name,
        price: Number(dbProd.price), // SERVER-SIDE PRICE
        image: dbProd.image_url || item.image,
        quantity: qty,
        selected_color: item.selected_color,
        selected_size: item.selected_size,
      });
    }

    // Build Stripe line_items using validated server-side prices
    const lineItems = validatedItems.map((item) => ({
      price_data: {
        currency,
        product_data: {
          name: item.name.slice(0, 250),
          images: item.image ? [item.image] : undefined,
          metadata: {
            product_id: item.product_id,
            color: item.selected_color || "",
            size: item.selected_size || "",
          },
        },
        unit_amount: Math.round(item.price * 100),
      },
      quantity: item.quantity,
    }));

    // Add shipping + tax as line items if provided
    if (body.shipping_fee && body.shipping_fee > 0) {
      lineItems.push({
        price_data: {
          currency,
          product_data: { name: "Shipping" },
          unit_amount: Math.round(body.shipping_fee * 100),
        },
        quantity: 1,
      });
    }
    if (body.tax && body.tax > 0) {
      lineItems.push({
        price_data: {
          currency,
          product_data: { name: "Tax" },
          unit_amount: Math.round(body.tax * 100),
        },
        quantity: 1,
      });
    }

    const origin = req.headers.get("origin") || "https://souk-hn.lovable.app";
    const returnUrl = body.return_url ||
      `${origin}/order-confirmation?session_id={CHECKOUT_SESSION_ID}`;

    const session = await stripe.checkout.sessions.create({
      ui_mode: "embedded",
      mode: "payment",
      line_items: lineItems,
      return_url: returnUrl,
      customer_email: user.email,
      metadata: {
        user_id: user.id,
        cart_count: String(body.items.length),
      },
      payment_intent_data: {
        metadata: {
          user_id: user.id,
        },
      },
    });

    // Calculate total from validated server-side prices
    const subtotal = validatedItems.reduce((s, i) => s + i.price * i.quantity, 0);
    const shippingFee = Math.max(0, Number(body.shipping_fee) || 0);
    const taxAmount = Math.max(0, Number(body.tax) || 0);
    const total = subtotal + shippingFee + taxAmount;

    await adminClient.from("payment_sessions").insert({
      user_id: user.id,
      stripe_session_id: session.id,
      stripe_client_secret: session.client_secret,
      amount: total,
      currency,
      status: "pending",
      cart_snapshot: validatedItems,
      shipping_info: body.shipping_info || {},
      environment: "sandbox",
    });

    return new Response(
      JSON.stringify({
        client_secret: session.client_secret,
        session_id: session.id,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (err) {
    console.error("create-checkout-session error:", err);
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "Unknown error" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  }
});
