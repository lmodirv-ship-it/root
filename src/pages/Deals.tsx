import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ProductCard from "@/components/ProductCard";
import { useProducts } from "@/hooks/useProducts";
import { Flame, Clock, Zap, Loader2 } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageContext";

const Deals = () => {
  const { products: onSale, loading: l1 } = useProducts({ onSaleOnly: true });
  const { products: cheap, loading: l2 } = useProducts({ sortBy: "price_asc", limit: 12 });
  const { products: topRated, loading: l3 } = useProducts({ sortBy: "rating", limit: 8 });
  const { t, dir } = useLanguage();
  const loading = l1 || l2 || l3;

  return (
    <div className="flex min-h-screen flex-col bg-background" dir={dir}>
      <Navbar />
      <div className="container flex-1 py-8">
        <div className="rounded-2xl gradient-special-offer p-8 mb-8 text-center relative overflow-hidden">
          <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(circle at 30% 50%, hsl(36 100% 50% / 0.5), transparent 50%)' }} />
          <div className="relative">
            <h1 className="text-4xl md:text-5xl font-display font-extrabold text-primary-foreground mb-2 flex items-center justify-center gap-3">
              <Flame className="h-10 w-10 text-accent" /> {t.deals.title}
            </h1>
            <p className="text-primary-foreground/70 text-lg">{t.deals.subtitle}</p>
            <div className="flex items-center justify-center gap-2 mt-4 text-accent">
              <Clock className="h-5 w-5" /><span className="font-semibold">{t.deals.dailyRenew}</span>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
        ) : (
          <>
            {onSale.length > 0 && (
              <section className="mb-10">
                <h2 className="text-2xl font-bold font-display text-foreground flex items-center gap-2 mb-4"><Zap className="h-6 w-6 text-accent" /> {t.deals.flashSales}</h2>
                <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">{onSale.map(p => <ProductCard key={p.id} product={p} />)}</div>
              </section>
            )}
            {cheap.length > 0 && (
              <section className="mb-10">
                <h2 className="text-2xl font-bold font-display text-foreground mb-4">{t.deals.lowestPrices}</h2>
                <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">{cheap.map(p => <ProductCard key={p.id} product={p} />)}</div>
              </section>
            )}
            {topRated.length > 0 && (
              <section>
                <h2 className="text-2xl font-bold font-display text-foreground mb-4">{t.deals.topRated}</h2>
                <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">{topRated.map(p => <ProductCard key={p.id} product={p} />)}</div>
              </section>
            )}
            {onSale.length === 0 && cheap.length === 0 && topRated.length === 0 && (
              <p className="text-center text-muted-foreground py-12">{t.deals.noDeals}</p>
            )}
          </>
        )}
      </div>
      <Footer />
    </div>
  );
};

export default Deals;
