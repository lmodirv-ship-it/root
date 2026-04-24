import { useEffect, useState, useCallback } from "react";
import { loadStripe } from "@stripe/stripe-js";
import {
  EmbeddedCheckoutProvider,
  EmbeddedCheckout,
} from "@stripe/react-stripe-js";
import { supabase } from "@/integrations/supabase/client";
import { Loader2 } from "lucide-react";

// Publishable client token injected at build time by Lovable Payments.
const STRIPE_PUBLISHABLE_KEY =
  (import.meta.env.VITE_PAYMENTS_CLIENT_TOKEN as string | undefined) ||
  (import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY as string | undefined);

const stripePromise = STRIPE_PUBLISHABLE_KEY
  ? loadStripe(STRIPE_PUBLISHABLE_KEY)
  : null;

interface CartItem {
  product_id: string;
  name: string;
  price: number;
  quantity: number;
  image?: string;
  selected_color?: string | null;
  selected_size?: string | null;
}

interface Props {
  items: CartItem[];
  currency?: string;
  shippingFee?: number;
  tax?: number;
  shippingInfo?: Record<string, unknown>;
  returnUrl?: string;
  onError?: (msg: string) => void;
}

const StripeEmbeddedCheckout = ({
  items,
  currency = "usd",
  shippingFee = 0,
  tax = 0,
  shippingInfo,
  returnUrl,
  onError,
}: Props) => {
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchClientSecret = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: fnError } = await supabase.functions.invoke(
        "create-checkout-session",
        {
          body: {
            items,
            currency,
            shipping_fee: shippingFee,
            tax,
            shipping_info: shippingInfo,
            return_url: returnUrl,
          },
        },
      );
      if (fnError) throw fnError;
      if (!data?.client_secret) throw new Error("No client secret returned");
      setClientSecret(data.client_secret);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "تعذر بدء الدفع";
      setError(msg);
      onError?.(msg);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    fetchClientSecret();
  }, [fetchClientSecret]);

  if (!stripePromise) {
    return (
      <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-6 text-center">
        <p className="text-destructive font-semibold">
          نظام الدفع غير مهيأ. يرجى التحقق من إعدادات Lovable Payments.
        </p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-3 text-muted-foreground">جاري تجهيز الدفع الآمن…</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-6 text-center">
        <p className="text-destructive font-semibold mb-2">{error}</p>
        <button
          onClick={fetchClientSecret}
          className="text-sm text-primary underline"
        >
          إعادة المحاولة
        </button>
      </div>
    );
  }

  if (!clientSecret) return null;

  return (
    <div id="stripe-checkout" className="rounded-xl overflow-hidden border border-border bg-card">
      <EmbeddedCheckoutProvider stripe={stripePromise} options={{ clientSecret }}>
        <EmbeddedCheckout />
      </EmbeddedCheckoutProvider>
    </div>
  );
};

export default StripeEmbeddedCheckout;
