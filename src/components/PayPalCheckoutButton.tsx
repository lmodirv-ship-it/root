import { PayPalScriptProvider, PayPalButtons } from "@paypal/react-paypal-js";
import { supabase } from "@/integrations/supabase/client";
import { Loader2 } from "lucide-react";
import { useState } from "react";

interface CartItem {
  product_id: string;
  quantity: number;
  selected_color?: string | null;
  selected_size?: string | null;
}

interface Props {
  items: CartItem[];
  currency?: string;
  shippingFee?: number;
  tax?: number;
  shippingInfo?: Record<string, unknown>;
  onSuccess: (orderId: string, orderNumber?: string) => void;
  onError?: (msg: string) => void;
}

const PAYPAL_CLIENT_ID =
  (import.meta.env.VITE_PAYPAL_CLIENT_ID as string | undefined) || "sb";

const PayPalCheckoutButton = ({
  items, currency = "USD", shippingFee = 0, tax = 0, shippingInfo, onSuccess, onError,
}: Props) => {
  const [busy, setBusy] = useState(false);

  return (
    <PayPalScriptProvider options={{ clientId: PAYPAL_CLIENT_ID, currency: currency.toUpperCase(), intent: "capture" }}>
      <div className="rounded-xl border border-border bg-card p-4">
        {busy && (
          <div className="flex items-center justify-center py-4 gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> جاري المعالجة…
          </div>
        )}
        <PayPalButtons
          style={{ layout: "vertical", color: "gold", shape: "rect", label: "paypal" }}
          createOrder={async () => {
            setBusy(true);
            try {
              const { data, error } = await supabase.functions.invoke("create-paypal-order", {
                body: { items, currency, shipping_fee: shippingFee, tax, shipping_info: shippingInfo },
              });
              if (error) throw error;
              if (!data?.order_id) throw new Error("لم يتم إنشاء الطلب");
              return data.order_id as string;
            } catch (e) {
              onError?.(e instanceof Error ? e.message : "خطأ في إنشاء طلب PayPal");
              setBusy(false);
              throw e;
            }
          }}
          onApprove={async (data) => {
            try {
              const { data: cap, error } = await supabase.functions.invoke("capture-paypal-order", {
                body: { order_id: data.orderID },
              });
              if (error) throw error;
              if (!cap?.success) throw new Error(cap?.error || "فشل الدفع");
              onSuccess(cap.order_id, cap.order_number);
            } catch (e) {
              onError?.(e instanceof Error ? e.message : "خطأ في تأكيد الدفع");
            } finally {
              setBusy(false);
            }
          }}
          onCancel={() => setBusy(false)}
          onError={(err) => {
            console.error("PayPal error:", err);
            onError?.("خطأ في PayPal");
            setBusy(false);
          }}
        />
      </div>
    </PayPalScriptProvider>
  );
};

export default PayPalCheckoutButton;
