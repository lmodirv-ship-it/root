// Shared Stripe client routed through Lovable's Connector Gateway.
// Uses the secrets injected by enable_stripe_payments — never call api.stripe.com directly.
import Stripe from "https://esm.sh/stripe@17.5.0?target=denonext";

export type StripeEnv = "sandbox" | "live";

export function createStripeClient(env: StripeEnv = "sandbox"): Stripe {
  const key =
    env === "live"
      ? Deno.env.get("STRIPE_LIVE_API_KEY")
      : Deno.env.get("STRIPE_SANDBOX_API_KEY");

  if (!key) {
    throw new Error(
      `Missing Stripe ${env} API key. Make sure payments are enabled and the project is connected to the Lovable gateway.`,
    );
  }

  return new Stripe(key, {
    apiVersion: "2024-12-18.acacia",
    httpClient: Stripe.createFetchHttpClient(),
  });
}

export function getWebhookSecret(env: StripeEnv = "sandbox"): string {
  const secret =
    env === "live"
      ? Deno.env.get("PAYMENTS_LIVE_WEBHOOK_SECRET")
      : Deno.env.get("PAYMENTS_SANDBOX_WEBHOOK_SECRET");
  if (!secret) {
    throw new Error(`Missing webhook secret for ${env}`);
  }
  return secret;
}

export const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, stripe-signature",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
