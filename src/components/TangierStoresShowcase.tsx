import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { Star, MapPin, BadgeCheck, ArrowRight, Flame, ShoppingBag, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useLanguage } from "@/i18n/LanguageContext";

interface StoreWithProducts {
  id: string;
  name: string;
  description: string | null;
  logo_url: string | null;
  rating: number | null;
  verified: boolean | null;
  products: {
    id: string;
    name: string;
    price: number;
    original_price: number | null;
    image_url: string | null;
    on_sale: boolean | null;
    rating: number | null;
  }[];
}

const TANGIER_STORE_NAMES = [
  "أفرشة طنجة الفاخرة",
  "صالون الأناقة - طنجة",
  "بتنعاس للمفروشات",
  "دار الديكور طنجة",
];

const TangierStoresShowcase = () => {
  const { dir } = useLanguage();
  const [stores, setStores] = useState<StoreWithProducts[]>([]);
  const [activeStore, setActiveStore] = useState(0);
  const [flashIndex, setFlashIndex] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchStores = async () => {
      const { data: storesData } = await supabase
        .from("stores")
        .select("id, name, description, logo_url, rating, verified")
        .in("name", TANGIER_STORE_NAMES);

      if (!storesData || storesData.length === 0) return;

      const storesWithProducts: StoreWithProducts[] = [];
      for (const store of storesData) {
        const { data: products } = await supabase
          .from("products")
          .select("id, name, price, original_price, image_url, on_sale, rating")
          .eq("store_id", store.id)
          .eq("status", "active")
          .limit(6);
        storesWithProducts.push({ ...store, products: products || [] });
      }
      setStores(storesWithProducts);
    };
    fetchStores();
  }, []);

  // Flash animation - cycle through products
  useEffect(() => {
    if (stores.length === 0) return;
    const current = stores[activeStore];
    if (!current?.products.length) return;
    const interval = setInterval(() => {
      setFlashIndex((prev) => (prev + 1) % current.products.length);
    }, 3000);
    return () => clearInterval(interval);
  }, [activeStore, stores]);

  if (stores.length === 0) return null;

  const currentStore = stores[activeStore];
  const discount = (orig: number, price: number) =>
    orig > price ? Math.round(((orig - price) / orig) * 100) : 0;

  return (
    <section dir={dir} className="relative">
      {/* Section Header */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-lg md:text-xl font-bold text-foreground flex items-center gap-2">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-amber-500/20 to-orange-500/20 flex items-center justify-center">
            <MapPin className="h-5 w-5 text-amber-400" />
          </div>
          <span>محلات طنجة المميزة</span>
          <span className="text-xs text-muted-foreground font-normal mr-2">🇲🇦 أفرشة • صالونات • مفروشات</span>
        </h2>
        <Link to="/stores">
          <Button variant="ghost" className="text-primary text-sm gap-1">
            كل المتاجر <ArrowRight className="h-3 w-3" />
          </Button>
        </Link>
      </div>

      {/* Store Tabs */}
      <div className="flex gap-2 mb-5 overflow-x-auto pb-2 scrollbar-hide">
        {stores.map((store, i) => (
          <button
            key={store.id}
            onClick={() => { setActiveStore(i); setFlashIndex(0); }}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all duration-300 border ${
              activeStore === i
                ? "bg-amber-500/10 border-amber-500/30 text-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.15)]"
                : "bg-card border-border text-muted-foreground hover:border-amber-500/20 hover:text-foreground"
            }`}
          >
            {store.verified && <BadgeCheck className="h-3.5 w-3.5 text-amber-400" />}
            {store.name}
            {store.rating && (
              <span className="flex items-center gap-0.5 text-[10px]">
                <Star className="h-3 w-3 text-amber-400 fill-amber-400" />
                {store.rating}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Store Info + Products */}
      {currentStore && (
        <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-4">
          {/* Store Card */}
          <div className="rounded-2xl border border-amber-500/10 bg-gradient-to-b from-card to-amber-950/5 p-5 flex flex-col items-center text-center relative overflow-hidden">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(245,158,11,0.08),transparent_70%)]" />
            <div className="relative">
              <img
                src={currentStore.logo_url || "/placeholder.svg"}
                alt={currentStore.name}
                className="h-20 w-20 rounded-2xl object-cover shadow-lg border-2 border-amber-500/20 mb-3"
              />
              {currentStore.verified && (
                <div className="absolute -top-1 -right-1 h-6 w-6 rounded-full bg-amber-500 flex items-center justify-center shadow-lg">
                  <BadgeCheck className="h-3.5 w-3.5 text-white" />
                </div>
              )}
            </div>
            <h3 className="font-bold text-foreground text-sm mb-1">{currentStore.name}</h3>
            <p className="text-[11px] text-muted-foreground mb-3 line-clamp-2">{currentStore.description}</p>
            <div className="flex items-center gap-2 mb-4">
              <MapPin className="h-3.5 w-3.5 text-amber-400" />
              <span className="text-[11px] text-amber-400 font-semibold">طنجة، المغرب</span>
            </div>
            <div className="flex items-center gap-1 bg-amber-500/10 rounded-full px-3 py-1 mb-4">
              <Star className="h-3.5 w-3.5 text-amber-400 fill-amber-400" />
              <span className="text-xs font-bold text-amber-400">{currentStore.rating}</span>
              <span className="text-[10px] text-muted-foreground">/ 5.0</span>
            </div>
            <Link to={`/catalog?store=${currentStore.id}`} className="w-full">
              <Button size="sm" className="w-full bg-amber-500/10 text-amber-400 hover:bg-amber-500/20 border border-amber-500/20 rounded-xl text-xs font-bold h-9">
                <ShoppingBag className="h-3.5 w-3.5 ml-1" /> تصفح المتجر
              </Button>
            </Link>
          </div>

          {/* Products Grid with Flash effect */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3" ref={scrollRef}>
            {currentStore.products.map((product, idx) => {
              const isFlash = idx === flashIndex;
              const disc = product.original_price ? discount(product.original_price, product.price) : 0;
              return (
                <Link
                  key={product.id}
                  to={`/product/${product.id}`}
                  className={`group relative rounded-2xl border overflow-hidden transition-all duration-500 ${
                    isFlash
                      ? "border-amber-500/40 shadow-[0_0_25px_rgba(245,158,11,0.15)] scale-[1.02]"
                      : "border-border bg-card hover:border-amber-500/20"
                  }`}
                >
                  {/* Flash indicator */}
                  {isFlash && (
                    <div className="absolute top-2 left-2 z-10 flex items-center gap-1 bg-amber-500 text-white text-[9px] font-bold px-2 py-0.5 rounded-full animate-pulse shadow-lg">
                      <Sparkles className="h-3 w-3" /> عرض مميز
                    </div>
                  )}

                  {/* Discount badge */}
                  {disc > 0 && (
                    <div className="absolute top-2 right-2 z-10 bg-red-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow">
                      -{disc}%
                    </div>
                  )}

                  {/* Image */}
                  <div className="aspect-square overflow-hidden bg-secondary/30">
                    <img
                      src={product.image_url || "/placeholder.svg"}
                      alt={product.name}
                      className={`w-full h-full object-cover transition-transform duration-700 ${
                        isFlash ? "scale-110" : "group-hover:scale-105"
                      }`}
                      loading="lazy"
                    />
                    {isFlash && (
                      <div className="absolute inset-0 bg-gradient-to-t from-amber-500/10 via-transparent to-transparent pointer-events-none" />
                    )}
                  </div>

                  {/* Info */}
                  <div className="p-3">
                    <h4 className="text-xs font-bold text-foreground line-clamp-2 mb-2 leading-relaxed">
                      {product.name}
                    </h4>
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-sm font-extrabold text-amber-400">
                          {product.price.toLocaleString()} <span className="text-[10px]">د.م</span>
                        </span>
                        {product.original_price && product.original_price > product.price && (
                          <span className="text-[10px] text-muted-foreground line-through mr-1">
                            {product.original_price.toLocaleString()}
                          </span>
                        )}
                      </div>
                      {product.rating && (
                        <div className="flex items-center gap-0.5">
                          <Star className="h-3 w-3 text-amber-400 fill-amber-400" />
                          <span className="text-[10px] text-muted-foreground">{product.rating}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};

export default TangierStoresShowcase;
