import { useEffect, useState } from "react";
import { CheckCircle, Package, ArrowRight, Loader2, Clock } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useLanguage } from "@/i18n/LanguageContext";
import { supabase } from "@/integrations/supabase/client";
import { useCart } from "@/contexts/CartContext";

const OrderConfirmation = () => {
  const [params] = useSearchParams();
  const sessionId = params.get("session_id");
  const { t, dir } = useLanguage();
  const { clearCart } = useCart();
  const [status, setStatus] = useState<"loading" | "paid" | "pending" | "failed" | "cod">(
    sessionId ? "loading" : "cod"
  );
  const [orderNumber, setOrderNumber] = useState<string | null>(null);
  const [orderTotal, setOrderTotal] = useState<number | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<string | null>(null);

  useEffect(() => {
    if (!sessionId) return;
    let attempts = 0;
    let timer: ReturnType<typeof setTimeout>;

    const poll = async () => {
      attempts++;
      const { data: session } = await supabase
        .from("payment_sessions")
        .select("status, order_id, shipping_info")
        .eq("stripe_session_id", sessionId)
        .maybeSingle();

      if (session?.status === "paid" && session.order_id) {
        const provider = (session.shipping_info as any)?.provider === "paypal" ? "PayPal" : "Stripe";
        setPaymentMethod(provider);
        const { data: order } = await supabase
          .from("orders")
          .select("order_number, total")
          .eq("id", session.order_id)
          .maybeSingle();
        setOrderNumber(order?.order_number || null);
        setOrderTotal(order?.total ? Number(order.total) : null);
        setStatus("paid");
        clearCart();
        return;
      }
      if (session?.status === "failed") {
        setStatus("failed");
        return;
      }
      if (attempts < 15) {
        timer = setTimeout(poll, 1500);
      } else {
        setStatus("pending");
      }
    };
    poll();
    return () => clearTimeout(timer);
  }, [sessionId, clearCart]);

  const renderContent = () => {
    if (status === "loading") {
      return (
        <>
          <Loader2 className="mx-auto mb-4 h-16 w-16 animate-spin text-primary" />
          <h1 className="mb-2 text-3xl font-bold text-foreground">جاري تأكيد الدفع…</h1>
          <p className="text-muted-foreground">يرجى الانتظار بينما نتحقق من معاملتك.</p>
        </>
      );
    }
    if (status === "failed") {
      return (
        <>
          <div className="mx-auto mb-4 h-16 w-16 rounded-full bg-destructive/20 flex items-center justify-center">
            <span className="text-3xl">✕</span>
          </div>
          <h1 className="mb-2 text-3xl font-bold text-destructive">فشلت عملية الدفع</h1>
          <p className="mb-6 text-muted-foreground">لم تكتمل المعاملة. لم يتم خصم أي مبلغ.</p>
          <Link to="/checkout">
            <Button>إعادة المحاولة</Button>
          </Link>
        </>
      );
    }
    if (status === "pending") {
      return (
        <>
          <Clock className="mx-auto mb-4 h-16 w-16 text-accent" />
          <h1 className="mb-2 text-3xl font-bold text-foreground">دفعتك قيد المعالجة</h1>
          <p className="mb-6 text-muted-foreground">
            ستصلك رسالة تأكيد بمجرد اكتمال المعاملة. يمكنك متابعة حالتها من لوحة التحكم.
          </p>
          <Link to="/dashboard">
            <Button>الذهاب للوحة التحكم</Button>
          </Link>
        </>
      );
    }
    // paid OR cod
    return (
      <>
        <CheckCircle className="mx-auto mb-4 h-16 w-16 text-primary animate-scale-in" />
        <h1 className="mb-2 text-3xl font-bold text-foreground">{t.orderConfirmation.title}</h1>
        <p className="mb-2 text-muted-foreground">
          {t.orderConfirmation.thankYou}{" "}
          {orderNumber && <span className="font-semibold text-foreground">{orderNumber}</span>}
        </p>
        {(paymentMethod || orderTotal) && (
          <div className="mb-6 flex justify-center gap-3 text-sm">
            {paymentMethod && (
              <span className="rounded-full bg-secondary/50 px-3 py-1 text-foreground">
                💳 {paymentMethod}
              </span>
            )}
            {orderTotal !== null && (
              <span className="rounded-full bg-primary/10 px-3 py-1 font-semibold text-primary">
                ${orderTotal.toFixed(2)}
              </span>
            )}
          </div>
        )}
        <div className="flex justify-center gap-3 flex-wrap">
          <Link to="/tracking">
            <Button>
              <Package className={`${dir === "rtl" ? "ml-1" : "mr-1"} h-4 w-4`} /> {t.orderConfirmation.trackOrder}
            </Button>
          </Link>
          <Link to="/catalog">
            <Button variant="outline">
              {t.orderConfirmation.continueShopping}{" "}
              <ArrowRight className={`${dir === "rtl" ? "mr-1" : "ml-1"} h-4 w-4`} />
            </Button>
          </Link>
        </div>
      </>
    );
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar />
      <div className="flex flex-1 items-center justify-center px-4 py-12" dir={dir}>
        <div className="w-full max-w-lg text-center animate-fade-in">{renderContent()}</div>
      </div>
      <Footer />
    </div>
  );
};

export default OrderConfirmation;
