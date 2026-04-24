// PayPal webhook handler — verifies signature via PayPal API and updates payment status.
// Public endpoint (no JWT). Configure verify_jwt=false in supabase/config.toml.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.0";
import { getPayPalAccessToken, PAYPAL_BASE } from "../_shared/paypal.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type, paypal-transmission-id, paypal-transmission-time, paypal-transmission-sig, paypal-cert-url, paypal-auth-algo",
};

async function verifyPayPalSignature(req: Request, body: string): Promise<boolean> {
  const webhookId = Deno.env.get("PAYPAL_WEBHOOK_ID");
  if (!webhookId) {
    console.warn("PAYPAL_WEBHOOK_ID not set — skipping verification (UNSAFE for prod)");
    return true; // allow in sandbox if not configured
  }
  const accessToken = await getPayPalAccessToken();
  const verifyRes = await fetch(`${PAYPAL_BASE}/v1/notifications/verify-webhook-signature`, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      auth_algo: req.headers.get("paypal-auth-algo"),
      cert_url: req.headers.get("paypal-cert-url"),
      transmission_id: req.headers.get("paypal-transmission-id"),
      transmission_sig: req.headers.get("paypal-transmission-sig"),
      transmission_time: req.headers.get("paypal-transmission-time"),
      webhook_id: webhookId,
      webhook_event: JSON.parse(body),
    }),
  });
  const result = await verifyRes.json();
  return result.verification_status === "SUCCESS";
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });

  const body = await req.text();
  try {
    const verified = await verifyPayPalSignature(req, body);
    if (!verified) {
      console.error("PayPal webhook signature invalid");
      return new Response("Invalid signature", { status: 401 });
    }

    const event = JSON.parse(body);
    console.log("PayPal event:", event.event_type, event.id);

    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    switch (event.event_type) {
      case "PAYMENT.CAPTURE.COMPLETED": {
        const captureId = event.resource?.id;
        const orderId = event.resource?.supplementary_data?.related_ids?.order_id;
        const amount = Number(event.resource?.amount?.value || 0);
        if (!captureId) break;

        // Update existing payment by capture or paypal_order_id
        const { data: existing } = await admin
          .from("payments")
          .select("id, status")
          .or(`paypal_capture_id.eq.${captureId},paypal_order_id.eq.${orderId}`)
          .maybeSingle();

        if (existing) {
          await admin.from("payments").update({
            status: "completed",
            paypal_capture_id: captureId,
            paid_at: new Date().toISOString(),
            notes: `Webhook confirmed: ${event.id}`,
          }).eq("id", existing.id);
          console.log("Payment confirmed via webhook:", existing.id);
        } else {
          console.warn("No payment row matched capture:", captureId, "order:", orderId);
        }

        // Mark session as paid (idempotent)
        if (orderId) {
          await admin.from("payment_sessions").update({
            status: "paid",
            completed_at: new Date().toISOString(),
          }).eq("stripe_session_id", `pp_${orderId}`).eq("status", "pending");
        }
        break;
      }
      case "PAYMENT.CAPTURE.DENIED":
      case "PAYMENT.CAPTURE.DECLINED": {
        const orderId = event.resource?.supplementary_data?.related_ids?.order_id;
        if (orderId) {
          await admin.from("payment_sessions").update({ status: "failed" })
            .eq("stripe_session_id", `pp_${orderId}`);
        }
        break;
      }
      case "PAYMENT.CAPTURE.REFUNDED": {
        const captureId = event.resource?.links?.find((l: any) => l.rel === "up")?.href?.split("/").pop();
        if (captureId) {
          await admin.from("payments").update({
            status: "refunded",
            notes: `Refunded via webhook: ${event.id}`,
          }).eq("paypal_capture_id", captureId);
        }
        break;
      }
      default:
        console.log("Unhandled PayPal event:", event.event_type);
    }

    return new Response(JSON.stringify({ received: true }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("paypal-webhook error:", err);
    return new Response(JSON.stringify({ error: err instanceof Error ? err.message : "Unknown" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
