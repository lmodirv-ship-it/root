import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Zap, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import ProductCard from "@/components/ProductCard";
import { useProducts } from "@/hooks/useProducts";
import { useLanguage } from "@/i18n/LanguageContext";

const FlashDeals = () => {
  const { products: deals, loading } = useProducts({ onSaleOnly: true, limit: 6 });
  const { t, dir } = useLanguage();
  const [timeLeft, setTimeLeft] = useState({ hours: 0, minutes: 0, seconds: 0 });

  useEffect(() => {
    const tick = () => {
      const now = new Date();
      const end = new Date(now);
      end.setHours(23, 59, 59, 999);
      const diff = end.getTime() - now.getTime();
      setTimeLeft({
        hours: Math.floor(diff / 3600000),
        minutes: Math.floor((diff % 3600000) / 60000),
        seconds: Math.floor((diff % 60000) / 1000),
      });
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  const pad = (n: number) => String(n).padStart(2, "0");

  if (loading || deals.length === 0) return null;

  return (
    <section dir={dir}>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <div className="h-9 w-9 rounded-xl gradient-accent flex items-center justify-center shadow-sm animate-pulse-glow">
              <Zap className="h-4 w-4 text-accent-foreground" />
            </div>
            <h2 className="text-lg md:text-xl font-bold text-foreground">{t.flashDeals.title}</h2>
          </div>
          <div className="flex items-center gap-1.5 text-sm">
            <span className="text-muted-foreground text-xs hidden sm:inline">{t.flashDeals.endsIn}</span>
            {[pad(timeLeft.hours), pad(timeLeft.minutes), pad(timeLeft.seconds)].map((v, i) => (
              <span key={i} className="flex items-center gap-0.5">
                <span className="inline-flex h-8 w-9 items-center justify-center rounded-lg bg-foreground text-background font-mono font-bold text-sm shadow-sm animate-count-pulse">
                  {v}
                </span>
                {i < 2 && <span className="text-muted-foreground font-bold text-sm">:</span>}
              </span>
            ))}
          </div>
        </div>
        <Link to="/deals">
          <Button variant="ghost" className="text-primary font-semibold text-sm gap-1 hover:bg-primary/5">
            {t.flashDeals.viewAll} <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </Link>
      </div>
      <div className="grid gap-3 grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
        {deals.map((p) => <ProductCard key={p.id} product={p} />)}
      </div>
    </section>
  );
};

export default FlashDeals;
