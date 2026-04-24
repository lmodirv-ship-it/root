import { useState, useEffect } from "react";
import { Heart, Trash2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ProductCard from "@/components/ProductCard";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useLanguage } from "@/i18n/LanguageContext";
import type { Product } from "@/components/ProductCard";

const Wishlist = () => {
  const { user } = useAuth();
  const { t, dir } = useLanguage();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) { setLoading(false); return; }
    supabase.from("wishlists").select("product_id, products(*, categories(name, name_ar), stores(name))").eq("user_id", user.id)
      .then(({ data }) => {
        const items: Product[] = (data || []).map((w: any) => w.products).filter(Boolean)
          .map((p: any) => ({ ...p, category_name: p.categories?.name || null, category_name_ar: p.categories?.name_ar || null, store_name: p.stores?.name || null }));
        setProducts(items); setLoading(false);
      });
  }, [user]);

  const clearWishlist = async () => {
    if (!user) return;
    await supabase.from("wishlists").delete().eq("user_id", user.id);
    setProducts([]);
  };

  return (
    <div className="flex min-h-screen flex-col bg-background" dir={dir}>
      <Navbar />
      <div className="container flex-1 py-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-bold font-display text-foreground flex items-center gap-2">
            <Heart className="h-8 w-8 text-destructive" /> {t.wishlistPage.title}
          </h1>
          {products.length > 0 && (
            <Button variant="outline" size="sm" onClick={clearWishlist} className="text-destructive">
              <Trash2 className={`h-4 w-4 ${dir === "rtl" ? "ml-1" : "mr-1"}`} /> {t.wishlistPage.clearAll}
            </Button>
          )}
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
        ) : products.length === 0 ? (
          <div className="text-center py-20">
            <Heart className="h-16 w-16 mx-auto text-muted-foreground/30 mb-4" />
            <h2 className="text-xl font-display font-semibold text-foreground mb-2">{t.wishlistPage.empty}</h2>
            <p className="text-muted-foreground">{t.wishlistPage.emptyDesc}</p>
          </div>
        ) : (
          <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {products.map(p => <ProductCard key={p.id} product={p} />)}
          </div>
        )}
      </div>
      <Footer />
    </div>
  );
};

export default Wishlist;
