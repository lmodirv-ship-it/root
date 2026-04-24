// Stripe webhook handler — receives payment events from the connector gateway.
// On checkout.session.completed: marks payment session paid + creates the actual order.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.0";
import { createStripeClient, getWebhookSecret, corsHeaders } from "../_shared/stripe.ts";
import type Stripe from "https://esm.sh/stripe@17.5.0?target=denonext";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const url = new URL(req.url);
  const env = (url.searchParams.get("env") === "live" ? "live" : "sandbox") as
    | "sandbox"
    | "live";

  const signature = req.headers.get("stripe-signature");
  if (!signature) {
    return new Response("Missing signature", { status: 400 });
  }

  const rawBody = await req.text();
  const stripe = createStripeClient(env);

  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(
      rawBody,
      signature,
      getWebhookSecret(env),
    );
  } catch (err) {
    console.error("Webhook signature failed:", err);
    return new Response("Invalid signature", { status: 400 });
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  console.log(`[webhook] ${event.type} (${env})`);

  try {
    switch (event.type) {
      case "checkout.session.completed":
      case "transaction.completed": {
        const session = event.data.object as Stripe.Checkout.Session;

        // Load our session record
        const { data: paymentSession } = await supabase
          .from("payment_sessions")
          .select("*")
          .eq("stripe_session_id", session.id)
          .maybeSingle();

        if (!paymentSession) {
          console.warn("No payment_session for", session.id);
          break;
        }
        if (paymentSession.status === "paid") {
          console.log("Already processed:", session.id);
          break;
        }

        const cart = (paymentSession.cart_snapshot as Array<{
          product_id: string;
          quantity: number;
          price: number;
          selected_color?: string | null;
          selected_size?: string | null;
        }>) || [];
        const shipping = (paymentSession.shipping_info as Record<string, string>) || {};
        const subtotal = cart.reduce((s, i) => s + i.price * i.quantity, 0);

        // Create the order
        const { data: order, error: orderErr } = await supabase
          .from("orders")
          .insert({
            customer_id: paymentSession.user_id,
            total: paymentSession.amount,
            subtotal,
            shipping_fee: shipping.shipping_fee
              ? Number(shipping.shipping_fee)
              : 0,
            tax: shipping.tax ? Number(shipping.tax) : 0,
            payment_method: "stripe",
            status: "paid",
            shipping_address: shipping.address || null,
            shipping_city: shipping.city || null,
            shipping_phone: shipping.phone || null,
          })
          .select()
          .single();

        if (orderErr || !order) {
          console.error("Order creation failed:", orderErr);
          break;
        }

        // Create order items
        if (cart.length > 0) {
          await supabase.from("order_items").insert(
            cart.map((item) => ({
              order_id: order.id,
              product_id: item.product_id,
              quantity: item.quantity,
              price: item.price,
              selected_color: item.selected_color || null,
              selected_size: item.selected_size || null,
            })),
          );
        }

        // Create payment record
        await supabase.from("payments").insert({
          order_id: order.id,
          user_id: paymentSession.user_id,
          amount: paymentSession.amount,
          currency: paymentSession.currency,
          payment_method: "stripe",
          status: "completed",
          stripe_session_id: session.id,
          stripe_payment_intent_id:
            typeof session.payment_intent === "string"
              ? session.payment_intent
              : session.payment_intent?.id || null,
          paid_at: new Date().toISOString(),
          environment: env,
        });

        // Mark session paid + link to order
        await supabase
          .from("payment_sessions")
          .update({
            status: "paid",
            order_id: order.id,
            completed_at: new Date().toISOString(),
          })
          .eq("id", paymentSession.id);

        // Notify the buyer
        await supabase.from("notifications").insert({
          user_id: paymentSession.user_id,
          title: "✅ تم الدفع بنجاح",
          message: `تم استلام دفعتك للطلب #${order.order_number}`,
          type: "payment_success",
          link: "/dashboard",
        });
        break;
      }

      case "checkout.session.expired":
      case "transaction.payment_failed": {
        const session = event.data.object as Stripe.Checkout.Session;
        await supabase
          .from("payment_sessions")
          .update({ status: "failed" })
          .eq("stripe_session_id", session.id);
        break;
      }

      default:
        console.log("Unhandled event:", event.type);
    }

    return new Response(JSON.stringify({ received: true }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("Webhook handler error:", err);
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "Error" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  }
});
