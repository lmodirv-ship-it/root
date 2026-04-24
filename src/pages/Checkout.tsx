import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { CreditCard, Truck, Shield, ChevronLeft, Banknote, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import StripeEmbeddedCheckout from "@/components/StripeEmbeddedCheckout";
import PayPalCheckoutButton from "@/components/PayPalCheckoutButton";
import { useCart } from "@/contexts/CartContext";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { useLanguage } from "@/i18n/LanguageContext";
import { trackBeginCheckout, trackPurchase } from "@/lib/analytics";

const Checkout = () => {
  const { items, totalPrice, clearCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { t, dir } = useLanguage();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"stripe" | "paypal" | "cod">("stripe");
  const [showStripe, setShowStripe] = useState(false);
  const [showPaypal, setShowPaypal] = useState(false);
  const [form, setForm] = useState({
    firstName: "", lastName: "", email: "", phone: "",
    address: "", city: "", state: "", zip: "", country: "MA",
  });

  const update = (field: string) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(prev => ({ ...prev, [field]: e.target.value }));

  const shipping = totalPrice > 100 ? 0 : 9.99;
  const tax = totalPrice * 0.08;
  const total = totalPrice + shipping + tax;

  const handleCODOrder = async () => {
    if (!user) {
      toast({ title: "يرجى تسجيل الدخول أولاً", variant: "destructive" });
      navigate("/login");
      return;
    }
    setLoading(true);
    trackBeginCheckout(
      items.map((i) => ({ id: i.product.id, name: i.product.name, price: i.product.price, quantity: i.quantity })),
      total
    );
    const { data: order, error } = await supabase.from("orders").insert({
      customer_id: user.id, total, subtotal: totalPrice, shipping_fee: shipping, tax,
      payment_method: "cod",
      shipping_address: `${form.address}, ${form.state} ${form.zip}`,
      shipping_city: form.city, shipping_phone: form.phone, status: "pending",
    }).select().single();

    if (error || !order) {
      toast({ title: "خطأ في إنشاء الطلب", description: error?.message, variant: "destructive" });
      setLoading(false); return;
    }

    const orderItems = items.map(item => ({
      order_id: order.id, product_id: item.product.id.toString(), quantity: item.quantity, price: item.product.price,
      selected_color: item.selectedColor || null, selected_size: item.selectedSize || null,
    }));
    await supabase.from("order_items").insert(orderItems);
    trackPurchase({
      transaction_id: order.order_number || order.id,
      value: total, shipping, tax,
      items: items.map((i) => ({ id: i.product.id, name: i.product.name, price: i.product.price, quantity: i.quantity })),
    });
    clearCart(); setLoading(false);
    toast({ title: "تم تأكيد الطلب بنجاح! 🎉", description: `رقم الطلب: ${order.order_number}` });
    navigate("/order-confirmation");
  };

  const handlePay = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast({ title: "يرجى تسجيل الدخول أولاً", variant: "destructive" });
      navigate("/login");
      return;
    }
    if (paymentMethod === "cod") {
      handleCODOrder();
    } else if (paymentMethod === "stripe") {
      setShowStripe(true);
      trackBeginCheckout(
        items.map((i) => ({ id: i.product.id, name: i.product.name, price: i.product.price, quantity: i.quantity })),
        total
      );
    } else if (paymentMethod === "paypal") {
      setShowPaypal(true);
      trackBeginCheckout(
        items.map((i) => ({ id: i.product.id, name: i.product.name, price: i.product.price, quantity: i.quantity })),
        total
      );
    }
  };

  if (items.length === 0) {
    return (
      <div className="flex min-h-screen flex-col bg-background">
        <Navbar />
        <div className="container flex-1 py-20 text-center" dir={dir}>
          <h1 className="text-2xl font-display font-bold text-foreground mb-4">{t.checkout.cartEmpty}</h1>
          <Button onClick={() => navigate("/catalog")} className="gradient-blue text-primary-foreground">{t.checkout.continueShopping}</Button>
        </div>
        <Footer />
      </div>
    );
  }

  // PayPal embedded view
  if (showPaypal) {
    const paypalItems = items.map((i) => ({
      product_id: i.product.id.toString(),
      quantity: i.quantity,
      selected_color: i.selectedColor || null,
      selected_size: i.selectedSize || null,
    }));
    return (
      <div className="flex min-h-screen flex-col bg-background">
        <Navbar />
        <div className="container flex-1 py-8" dir={dir}>
          <Button variant="ghost" onClick={() => setShowPaypal(false)} className="mb-4 text-muted-foreground">
            <ChevronLeft className="h-4 w-4 mr-1" /> العودة
          </Button>
          <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
            <div>
              <div className="mb-4 flex items-center gap-2 rounded-lg bg-primary/10 px-4 py-3">
                <Lock className="h-4 w-4 text-primary" />
                <p className="text-sm text-foreground">الدفع الآمن عبر PayPal — حسابك محمي 100%</p>
              </div>
              <PayPalCheckoutButton
                items={paypalItems}
                currency="USD"
                shippingFee={shipping}
                tax={tax}
                shippingInfo={{
                  address: `${form.address}, ${form.state} ${form.zip}`,
                  city: form.city,
                  phone: form.phone,
                }}
                onSuccess={(orderId, orderNumber) => {
                  clearCart();
                  toast({ title: "تم الدفع بنجاح! 🎉", description: `رقم الطلب: ${orderNumber || orderId}` });
                  navigate("/order-confirmation");
                }}
                onError={(msg) => toast({ title: "خطأ في الدفع", description: msg, variant: "destructive" })}
              />
            </div>
            <OrderSummary items={items} totalPrice={totalPrice} shipping={shipping} tax={tax} total={total} t={t} />
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  // Stripe embedded checkout view
  if (showStripe) {
    const stripeItems = items.map((i) => ({
      product_id: i.product.id.toString(),
      name: i.product.name,
      price: i.product.price,
      quantity: i.quantity,
      image: i.product.image_url || i.product.images?.[0],
      selected_color: i.selectedColor || null,
      selected_size: i.selectedSize || null,
    }));
    return (
      <div className="flex min-h-screen flex-col bg-background">
        <Navbar />
        <div className="container flex-1 py-8" dir={dir}>
          <Button variant="ghost" onClick={() => setShowStripe(false)} className="mb-4 text-muted-foreground">
            <ChevronLeft className="h-4 w-4 mr-1" /> العودة
          </Button>
          <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
            <div>
              <div className="mb-4 flex items-center gap-2 rounded-lg bg-primary/10 px-4 py-3">
                <Lock className="h-4 w-4 text-primary" />
                <p className="text-sm text-foreground">
                  دفع آمن مشفر — يدعم Visa, Mastercard, Apple Pay و Google Pay
                </p>
              </div>
              <StripeEmbeddedCheckout
                items={stripeItems}
                currency="usd"
                shippingFee={shipping}
                tax={tax}
                shippingInfo={{
                  address: `${form.address}, ${form.state} ${form.zip}`,
                  city: form.city,
                  phone: form.phone,
                  shipping_fee: shipping,
                  tax,
                }}
                onError={(msg) => toast({ title: "خطأ في الدفع", description: msg, variant: "destructive" })}
              />
            </div>
            <OrderSummary items={items} totalPrice={totalPrice} shipping={shipping} tax={tax} total={total} t={t} />
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar />
      <div className="container flex-1 py-8" dir={dir}>
        <Button variant="ghost" onClick={() => navigate("/cart")} className="mb-4 text-muted-foreground">
          <ChevronLeft className="h-4 w-4 mr-1" /> {t.checkout.backToCart}
        </Button>

        <div className="flex items-center gap-2 mb-8">
          {t.checkout.steps.map((s, i) => (
            <div key={s} className="flex items-center gap-2">
              <div className={`h-8 w-8 rounded-full flex items-center justify-center text-sm font-bold ${
                step > i + 1 ? "bg-primary text-primary-foreground" :
                step === i + 1 ? "gradient-blue text-primary-foreground" :
                "bg-secondary text-muted-foreground"
              }`}>{i + 1}</div>
              <span className={`text-sm font-medium ${step >= i + 1 ? "text-foreground" : "text-muted-foreground"}`}>{s}</span>
              {i < 2 && <div className={`h-0.5 w-8 ${step > i + 1 ? "bg-primary" : "bg-border"}`} />}
            </div>
          ))}
        </div>

        <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
          <form onSubmit={handlePay}>
            {step === 1 && (
              <div className="rounded-xl border border-border bg-card p-6">
                <h2 className="text-xl font-display font-bold text-foreground mb-4 flex items-center gap-2">
                  <Truck className="h-5 w-5 text-primary" /> {t.checkout.shippingAddress}
                </h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div><Label>{t.checkout.firstName}</Label><Input value={form.firstName} onChange={update("firstName")} required /></div>
                  <div><Label>{t.checkout.lastName}</Label><Input value={form.lastName} onChange={update("lastName")} required /></div>
                  <div><Label>{t.checkout.email}</Label><Input type="email" value={form.email} onChange={update("email")} required /></div>
                  <div><Label>{t.checkout.phone}</Label><Input value={form.phone} onChange={update("phone")} required /></div>
                  <div className="sm:col-span-2"><Label>{t.checkout.address}</Label><Input value={form.address} onChange={update("address")} required /></div>
                  <div><Label>{t.checkout.city}</Label><Input value={form.city} onChange={update("city")} required /></div>
                  <div><Label>{t.checkout.state}</Label><Input value={form.state} onChange={update("state")} required /></div>
                  <div><Label>{t.checkout.zip}</Label><Input value={form.zip} onChange={update("zip")} required /></div>
                  <div><Label>{t.checkout.country}</Label><Input value={form.country} onChange={update("country")} required /></div>
                </div>
                <Button type="button" onClick={() => setStep(2)} className="mt-6 gradient-blue text-primary-foreground">{t.checkout.continueToPayment}</Button>
              </div>
            )}

            {step === 2 && (
              <div className="rounded-xl border border-border bg-card p-6">
                <h2 className="text-xl font-display font-bold text-foreground mb-4 flex items-center gap-2">
                  <CreditCard className="h-5 w-5 text-primary" /> اختر طريقة الدفع
                </h2>
                <RadioGroup value={paymentMethod} onValueChange={(v) => setPaymentMethod(v as "stripe" | "paypal" | "cod")} className="space-y-3">
                  <label
                    htmlFor="pm-stripe"
                    className={`flex items-start gap-3 rounded-lg border p-4 cursor-pointer transition ${
                      paymentMethod === "stripe" ? "border-primary bg-primary/5" : "border-border"
                    }`}
                  >
                    <RadioGroupItem id="pm-stripe" value="stripe" className="mt-1" />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <CreditCard className="h-5 w-5 text-primary" />
                        <span className="font-bold text-foreground">بطاقة ائتمان / Apple Pay / Google Pay</span>
                        <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary">موصى به</span>
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">
                        دفع آمن فوري عبر Stripe — Visa, Mastercard, Apple Pay, Google Pay (135+ عملة)
                      </p>
                    </div>
                  </label>

                  <label
                    htmlFor="pm-paypal"
                    className={`flex items-start gap-3 rounded-lg border p-4 cursor-pointer transition ${
                      paymentMethod === "paypal" ? "border-primary bg-primary/5" : "border-border"
                    }`}
                  >
                    <RadioGroupItem id="pm-paypal" value="paypal" className="mt-1" />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <svg className="h-5 w-5" viewBox="0 0 24 24" fill="#003087"><path d="M7.076 21.337H2.47a.641.641 0 01-.633-.74L4.944.901C5.026.382 5.474 0 5.998 0h7.46c2.57 0 4.578.543 5.69 1.81 1.01 1.15 1.304 2.42 1.012 4.287-.023.143-.047.288-.077.437-.983 5.05-4.349 6.797-8.647 6.797h-2.19c-.524 0-.968.382-1.05.9l-1.12 7.106zm14.146-14.42a3.35 3.35 0 00-.607-.541c-.013.076-.026.175-.041.254-.59 3.025-2.566 4.077-5.196 4.077h-1.726a.483.483 0 00-.477.41l-1.12 7.106-.32 2.026a.512.512 0 00.504.589h2.19c.45 0 .832-.327.904-.77.014-.05.014-.1.027-.16l.41-2.61.026-.143a.91.91 0 01.904-.769h.57c3.715 0 6.624-1.51 7.476-5.872.355-1.823.173-3.343-.71-4.41z"/></svg>
                        <span className="font-bold text-foreground">PayPal</span>
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">
                        ادفع بحسابك في PayPal أو ببطاقتك مباشرة — حماية المشتري الكاملة
                      </p>
                    </div>
                  </label>

                  <label
                    htmlFor="pm-cod"
                    className={`flex items-start gap-3 rounded-lg border p-4 cursor-pointer transition ${
                      paymentMethod === "cod" ? "border-primary bg-primary/5" : "border-border"
                    }`}
                  >
                    <RadioGroupItem id="pm-cod" value="cod" className="mt-1" />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <Banknote className="h-5 w-5 text-accent" />
                        <span className="font-bold text-foreground">الدفع عند التسليم (COD)</span>
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">
                        ادفع نقداً عند استلام الطلب — متاح داخل المغرب
                      </p>
                    </div>
                  </label>
                </RadioGroup>

                <div className="flex gap-3 mt-6">
                  <Button type="button" variant="outline" onClick={() => setStep(1)}>{t.checkout.back}</Button>
                  <Button type="button" onClick={() => setStep(3)} className="gradient-blue text-primary-foreground">
                    {t.checkout.reviewOrder}
                  </Button>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="rounded-xl border border-border bg-card p-6">
                <h2 className="text-xl font-display font-bold text-foreground mb-4 flex items-center gap-2">
                  <Shield className="h-5 w-5 text-primary" /> {t.checkout.reviewOrder}
                </h2>
                <div className="space-y-3 mb-6">
                  {items.map(item => (
                    <div key={item.product.id} className="flex items-center gap-3 rounded-lg bg-secondary/50 p-3">
                      <img src={item.product.image_url || item.product.images?.[0] || "/placeholder.svg"} alt={item.product.name} className="h-14 w-14 rounded-lg object-cover" />
                      <div className="flex-1">
                        <p className="text-sm font-semibold text-foreground">{item.product.name}</p>
                        <p className="text-xs text-muted-foreground">{t.checkout.qty}: {item.quantity}</p>
                      </div>
                      <span className="text-sm font-bold text-accent">{t.product.currency} {(item.product.price * item.quantity).toFixed(2)}</span>
                    </div>
                  ))}
                </div>
                <div className="rounded-lg bg-secondary/30 p-3 mb-4 text-sm text-muted-foreground">
                  طريقة الدفع: <span className="font-bold text-foreground">
                    {paymentMethod === "stripe" ? "بطاقة ائتمان (Stripe)" : "الدفع عند التسليم"}
                  </span>
                </div>
                <div className="flex gap-3">
                  <Button type="button" variant="outline" onClick={() => setStep(2)}>{t.checkout.back}</Button>
                  <Button
                    type="submit"
                    disabled={loading}
                    className="flex-1 bg-destructive text-destructive-foreground font-bold hover:bg-destructive/90"
                  >
                    {loading ? "جاري…" : `${paymentMethod === "stripe" ? "ادفع الآن" : t.checkout.placeOrder} — ${t.product.currency} ${total.toFixed(2)}`}
                  </Button>
                </div>
              </div>
            )}
          </form>

          <OrderSummary items={items} totalPrice={totalPrice} shipping={shipping} tax={tax} total={total} t={t} />
        </div>
      </div>
      <Footer />
    </div>
  );
};

const OrderSummary = ({ items, totalPrice, shipping, tax, total, t }: any) => (
  <div className="rounded-xl border border-border bg-card p-6 h-fit sticky top-24">
    <h3 className="font-display font-bold text-foreground mb-4">{t.checkout.orderSummary}</h3>
    <div className="space-y-2 text-sm">
      <div className="flex justify-between text-muted-foreground">
        <span>{t.checkout.subtotal} ({items.length} {t.cart.items})</span>
        <span>{t.product.currency} {totalPrice.toFixed(2)}</span>
      </div>
      <div className="flex justify-between text-muted-foreground">
        <span>{t.checkout.shipping}</span>
        <span className={shipping === 0 ? "text-primary font-semibold" : ""}>{shipping === 0 ? t.checkout.freeShipping : `${t.product.currency} ${shipping.toFixed(2)}`}</span>
      </div>
      <div className="flex justify-between text-muted-foreground">
        <span>{t.checkout.tax} (8%)</span>
        <span>{t.product.currency} {tax.toFixed(2)}</span>
      </div>
      <div className="border-t border-border pt-2 flex justify-between text-foreground font-bold text-lg">
        <span>{t.checkout.total}</span>
        <span className="text-accent">{t.product.currency} {total.toFixed(2)}</span>
      </div>
    </div>
    {totalPrice < 100 && (
      <p className="text-xs text-primary mt-3">🚚 {t.checkout.addMoreForFree.replace("{amount}", `${t.product.currency} ${(100 - totalPrice).toFixed(2)}`)}</p>
    )}
    <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
      <Lock className="h-3 w-3" />
      <span>دفع آمن مشفر SSL</span>
    </div>
  </div>
);

export default Checkout;
