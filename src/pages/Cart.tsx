import { Link } from "react-router-dom";
import { Trash2, Minus, Plus, ShoppingBag, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useCart } from "@/contexts/CartContext";
import { useLanguage } from "@/i18n/LanguageContext";

const Cart = () => {
  const { items, removeFromCart, updateQuantity, clearCart, totalItems, totalPrice } = useCart();
  const { t, dir } = useLanguage();

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar />
      <div className="container flex-1 py-8" dir={dir}>
        <h1 className="mb-6 text-2xl font-bold font-display text-foreground">
          {t.cart.title} ({totalItems} {t.cart.items})
        </h1>

        {items.length === 0 ? (
          <div className="py-16 text-center">
            <ShoppingBag className="mx-auto mb-4 h-16 w-16 text-muted-foreground" />
            <p className="text-lg text-muted-foreground mb-4">{t.cart.empty}</p>
            <Link to="/catalog">
              <Button className="gradient-blue text-primary-foreground shadow-blue">
                {t.cart.startShopping} <ArrowRight className={`${dir === "rtl" ? "mr-2" : "ml-2"} h-4 w-4`} />
              </Button>
            </Link>
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-[1fr_350px]">
            <div className="space-y-3">
              {items.map((item) => (
                <div key={item.product.id} className="flex gap-4 rounded-xl border border-border bg-card p-4">
                  <Link to={`/product/${item.product.id}`}>
                    <img src={item.product.image_url || item.product.images?.[0] || "/placeholder.svg"} alt={item.product.name} className="h-24 w-24 rounded-lg object-cover" />
                  </Link>
                  <div className="flex-1 min-w-0">
                    <Link to={`/product/${item.product.id}`}>
                      <h3 className="font-semibold text-card-foreground hover:text-primary transition-colors line-clamp-1">{item.product.name}</h3>
                    </Link>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {item.selectedColor && <span>{item.selectedColor}</span>}
                      {item.selectedColor && item.selectedSize && <span> · </span>}
                      {item.selectedSize && <span>{item.selectedSize}</span>}
                    </p>
                    <p className="text-lg font-bold text-accent mt-1">{t.product.currency} {item.product.price.toFixed(2)}</p>
                    <div className="mt-2 flex items-center justify-between">
                      <div className="flex items-center gap-1 rounded-lg border border-border">
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => updateQuantity(item.product.id, item.quantity - 1)}><Minus className="h-3 w-3" /></Button>
                        <span className="w-6 text-center text-sm font-semibold">{item.quantity}</span>
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => updateQuantity(item.product.id, item.quantity + 1)}><Plus className="h-3 w-3" /></Button>
                      </div>
                      <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive" onClick={() => removeFromCart(item.product.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
              <Button variant="outline" size="sm" onClick={clearCart} className="text-destructive border-destructive/30 hover:bg-destructive/10">
                {t.cart.clearCart}
              </Button>
            </div>

            <div className="rounded-xl border border-border bg-card p-6 h-fit lg:sticky lg:top-36">
              <h2 className="font-display font-bold text-card-foreground mb-4">{t.cart.orderSummary}</h2>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between text-muted-foreground">
                  <span>{t.cart.subtotal} ({totalItems} {t.cart.items})</span>
                  <span>{t.product.currency} {totalPrice.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>{t.cart.shipping}</span>
                  <span className="text-green-500 font-medium">{t.cart.free}</span>
                </div>
                <div className="border-t border-border pt-2 flex justify-between font-bold text-foreground text-lg">
                  <span>{t.cart.total}</span>
                  <span className="text-accent">{t.product.currency} {totalPrice.toFixed(2)}</span>
                </div>
              </div>
              <Link to="/order-confirmation">
                <Button className="w-full mt-4 gradient-gold text-primary-foreground shadow-gold hover:opacity-90 font-bold">{t.cart.proceedToCheckout}</Button>
              </Link>
              <Link to="/catalog">
                <Button variant="outline" className="w-full mt-2 border-border text-foreground">{t.cart.continueShopping}</Button>
              </Link>
            </div>
          </div>
        )}
      </div>
      <Footer />
    </div>
  );
};

export default Cart;
