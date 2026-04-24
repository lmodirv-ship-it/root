import { useState } from "react";
import { Star, Sparkles, TrendingUp, ShoppingCart, Gift, Truck, Shield, RotateCcw, Headphones, ArrowRight, Zap, Crown, Flame, ChevronDown } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import HeroBanner from "@/components/HeroBanner";
import CategoryGrid from "@/components/CategoryGrid";
import FlashDeals from "@/components/FlashDeals";
import ProductSection from "@/components/ProductSection";
import ProductCard from "@/components/ProductCard";
import { useProducts } from "@/hooks/useProducts";
import { useCart } from "@/contexts/CartContext";
import { useVisitorTracker } from "@/hooks/useVisitorCounter";
import { useLanguage } from "@/i18n/LanguageContext";
import TangierStoresShowcase from "@/components/TangierStoresShowcase";
import TopAnnouncementBar from "@/components/TopAnnouncementBar";
import MegaDealsCountdown from "@/components/MegaDealsCountdown";
import TrustStats from "@/components/TrustStats";
import GlobalBrands from "@/components/GlobalBrands";
import AIRecommendations from "@/components/AIRecommendations";

const TrustBar = () => {
  const { t } = useLanguage();
  const features = [
    { icon: Truck, ...t.promo.features[0], color: "text-primary bg-primary/10" },
    { icon: Shield, ...t.promo.features[1], color: "text-success bg-success/10" },
    { icon: RotateCcw, ...t.promo.features[2], color: "text-accent bg-accent/10" },
    { icon: Headphones, ...t.promo.features[3], color: "text-warning bg-warning/10" },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      {features.map((f, i) => (
        <div key={i} className="flex items-center gap-3 bg-card rounded-xl p-3.5 border border-border shadow-card hover:shadow-card-hover hover:-translate-y-0.5 transition-all duration-300 cursor-default" style={{ animationDelay: `${i * 100}ms` }}>
          <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${f.color}`}>
            <f.icon className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-xs font-bold text-foreground">{f.title}</h3>
            <p className="text-[10px] text-muted-foreground">{f.desc}</p>
          </div>
        </div>
      ))}
    </div>
  );
};

const Index = () => {
  const { items, totalPrice, totalItems } = useCart();
  const { t, dir } = useLanguage();
  useVisitorTracker();

  const { products: allProducts, loading: loadingAll } = useProducts({ limit: 2000 });
  const { products: bestSellers } = useProducts({ sortBy: "rating", limit: 8 });
  const { products: newArrivals } = useProducts({ sortBy: "newest", limit: 8 });
  const { products: cheapPicks } = useProducts({ sortBy: "price_asc", limit: 4 });
  
  const INITIAL_SHOW = 40;
  const LOAD_MORE = 40;
  const [visibleCount, setVisibleCount] = useState(INITIAL_SHOW);

  return (
    <div className="flex min-h-screen flex-col bg-background" dir={dir}>
      <TopAnnouncementBar />
      <Navbar />

      {/* Trust bar */}
      <div className="container py-4">
        <TrustBar />
      </div>

      <div className="container pb-10">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-6">
          <div className="space-y-10">
            <HeroBanner />
            <TrustStats />
            <CategoryGrid />
            <MegaDealsCountdown />
            <FlashDeals />
            {bestSellers.length > 0 && (
              <ProductSection title={t.productSection.bestSellers} icon={TrendingUp} products={bestSellers} link="/catalog" columns={4} />
            )}
            <GlobalBrands />
            <AIRecommendations />
            
            {/* Promo Banner */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Link to="/seller/register" className="group block relative overflow-hidden rounded-2xl gradient-premium p-6 md:p-8 shadow-premium hover:shadow-card-hover transition-all duration-500 hover:-translate-y-1">
                <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGNpcmNsZSBjeD0iMzAiIGN5PSIzMCIgcj0iMS41IiBmaWxsPSJyZ2JhKDI1NSwyNTUsMjU1LDAuMDgpIi8+PC9zdmc+')] opacity-60" />
                <div className="relative">
                  <Crown className="h-8 w-8 text-white/80 mb-3" />
                  <h3 className="text-xl font-bold text-white mb-1">{t.promo.banners[0].title}</h3>
                  <p className="text-sm text-white/70">{t.promo.banners[0].desc}</p>
                  <div className="mt-4 inline-flex items-center gap-1 text-white/90 text-xs font-semibold group-hover:gap-2 transition-all">
                    {dir === "rtl" ? "ابدأ الآن" : "Commencer"} <ArrowRight className="h-3.5 w-3.5" />
                  </div>
                </div>
              </Link>
              <Link to="/tracking" className="group block relative overflow-hidden rounded-2xl bg-card border border-border p-6 md:p-8 shadow-card hover:shadow-premium transition-all duration-500 hover:-translate-y-1">
                <div className="absolute top-4 right-4 h-20 w-20 rounded-full bg-primary/5 blur-2xl" />
                <Truck className="h-8 w-8 text-primary mb-3" />
                <h3 className="text-xl font-bold text-foreground mb-1">{t.promo.banners[1].title}</h3>
                <p className="text-sm text-muted-foreground">{t.promo.banners[1].desc}</p>
                <div className="mt-4 inline-flex items-center gap-1 text-primary text-xs font-semibold group-hover:gap-2 transition-all">
                  {dir === "rtl" ? "تتبع الآن" : "Suivre"} <ArrowRight className="h-3.5 w-3.5" />
                </div>
              </Link>
            </div>

            {newArrivals.length > 0 && (
              <ProductSection title={t.productSection.newArrivals} icon={Sparkles} products={newArrivals} link="/catalog" columns={4} />
            )}

            {/* Tangier Stores Showcase */}
            <TangierStoresShowcase />

            {cheapPicks.length > 0 && (
              <ProductSection title={t.productSection.bestPrices} icon={Star} products={cheapPicks} link="/deals" columns={4} />
            )}

            {/* All Products Grid - up to 2000 */}
            <section>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg md:text-xl font-bold text-foreground flex items-center gap-2">
                  <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Zap className="h-4 w-4 text-primary" />
                  </div>
                  {dir === "rtl" ? "جميع المنتجات" : "Tous les produits"} ({allProducts.length})
                </h2>
              </div>
              {loadingAll ? (
                <div className="text-center py-12 text-muted-foreground">
                  {dir === "rtl" ? "جاري تحميل المنتجات..." : "Chargement..."}
                </div>
              ) : (
                <>
                  <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                    {allProducts.slice(0, visibleCount).map((p) => (
                      <ProductCard key={p.id} product={p} />
                    ))}
                  </div>
                  {visibleCount < allProducts.length && (
                    <div className="flex justify-center mt-8">
                      <Button
                        variant="outline"
                        size="lg"
                        className="rounded-xl gap-2 px-8"
                        onClick={() => setVisibleCount((prev) => Math.min(prev + LOAD_MORE, allProducts.length))}
                      >
                        <ChevronDown className="h-4 w-4" />
                        {dir === "rtl" ? `عرض المزيد (${Math.min(LOAD_MORE, allProducts.length - visibleCount)} منتج)` : `Voir plus (${Math.min(LOAD_MORE, allProducts.length - visibleCount)})`}
                      </Button>
                    </div>
                  )}
                </>
              )}
            </section>
          </div>

          {/* Sidebar */}
          <div className="hidden lg:flex flex-col gap-5 sticky top-36 self-start">
            {/* Cart Widget */}
            <div className="rounded-2xl border border-border bg-card p-5 shadow-card">
              <h3 className="font-bold text-foreground flex items-center gap-2 mb-4 text-sm">
                <div className="h-8 w-8 rounded-xl gradient-accent flex items-center justify-center shadow-sm">
                  <ShoppingCart className="h-4 w-4 text-accent-foreground" />
                </div>
                {t.index.shoppingCart} ({totalItems})
              </h3>
              {items.length === 0 ? (
                <div className="text-center py-8">
                  <div className="h-16 w-16 mx-auto rounded-2xl bg-secondary flex items-center justify-center mb-3">
                    <ShoppingCart className="h-7 w-7 text-muted-foreground/40" />
                  </div>
                  <p className="text-sm text-muted-foreground">{t.index.cartEmpty}</p>
                  <Link to="/catalog">
                    <Button variant="ghost" size="sm" className="mt-2 text-primary text-xs">
                      {dir === "rtl" ? "تصفح المنتجات" : "Parcourir"} <ArrowRight className="h-3 w-3 ml-1" />
                    </Button>
                  </Link>
                </div>
              ) : (
                <>
                  <div className="space-y-2 max-h-52 overflow-y-auto">
                    {items.slice(0, 4).map((item) => (
                      <div key={item.product.id} className="flex items-center gap-2.5 rounded-xl bg-secondary/40 p-2.5 hover:bg-secondary/60 transition-colors">
                        <img src={item.product.image_url || "/placeholder.svg"} alt={item.product.name} className="h-11 w-11 rounded-lg object-cover shadow-sm" />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-foreground truncate">{item.product.name}</p>
                          <p className="text-xs text-accent font-bold">{item.product.price.toFixed(2)} {t.product.currency}</p>
                        </div>
                        <span className="text-[10px] text-muted-foreground bg-secondary rounded-full px-2 py-0.5 font-medium">{item.quantity}×</span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 pt-4 border-t border-border">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs text-muted-foreground">{t.index.total}:</span>
                      <span className="text-xl font-bold text-foreground">{totalPrice.toFixed(2)} <span className="text-xs text-muted-foreground font-normal">{t.product.currency}</span></span>
                    </div>
                    <Link to="/cart">
                      <Button className="w-full gradient-accent text-accent-foreground font-bold hover:opacity-90 h-11 shadow-sm glow-accent rounded-xl text-sm">
                        {t.index.checkout} <ArrowRight className="h-4 w-4 ml-1" />
                      </Button>
                    </Link>
                  </div>
                </>
              )}
            </div>

            {/* Special Offer */}
            <div className="rounded-2xl gradient-special-offer p-6 text-center relative overflow-hidden shadow-premium">
              <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGNpcmNsZSBjeD0iMjAiIGN5PSIyMCIgcj0iMSIgZmlsbD0icmdiYSgyNTUsMjU1LDI1NSwwLjA1KSIvPjwvc3ZnPg==')] opacity-50" />
              <div className="relative">
                <div className="inline-flex items-center gap-1 bg-white/20 rounded-full px-3 py-1 text-[10px] font-bold text-white mb-3 backdrop-blur-sm">
                  <Flame className="h-3 w-3" />
                  {t.index.specialOffer}
                </div>
                <h3 className="text-5xl font-extrabold text-white mb-1 animate-float">
                  50%
                </h3>
                <p className="text-xl font-bold text-accent mb-1">OFF</p>
                <Gift className="h-10 w-10 mx-auto text-white/50 my-2" />
                <p className="text-white/70 text-xs font-semibold mb-4">{t.index.limitedTime}</p>
                <Link to="/deals">
                  <Button size="sm" className="bg-white text-foreground font-bold text-xs w-full shadow-lg hover:bg-white/90 rounded-xl h-10">
                    {t.index.shopDeals} <ArrowRight className="h-3.5 w-3.5 ml-1" />
                  </Button>
                </Link>
              </div>
            </div>

            {/* Featured Stores */}
            <div className="rounded-2xl border border-border bg-card p-5 shadow-card">
              <h3 className="font-bold text-foreground text-sm mb-4 flex items-center gap-2">
                <Star className="h-4 w-4 text-warning fill-warning" />
                {t.index.featuredStores}
              </h3>
              <div className="space-y-2.5">
                {["TechZone Official", "FashionHub", "BeautyGlow"].map((name, i) => (
                  <Link key={name} to="/stores" className="flex items-center gap-3 rounded-xl bg-secondary/30 p-3 hover:bg-secondary/60 hover:-translate-y-0.5 transition-all duration-300">
                    <div className={`h-10 w-10 rounded-xl flex items-center justify-center text-sm font-bold text-white shadow-sm ${
                      i === 0 ? 'gradient-blue' : i === 1 ? 'gradient-accent' : 'gradient-trust'
                    }`}>
                      {name[0]}
                    </div>
                    <div className="flex-1">
                      <span className="text-xs font-semibold text-foreground block">{name}</span>
                      <div className="flex items-center gap-1 mt-0.5">
                        <Star className="h-3 w-3 text-warning fill-warning" />
                        <span className="text-[10px] text-muted-foreground font-medium">{(4.5 + i * 0.2).toFixed(1)}</span>
                      </div>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default Index;
