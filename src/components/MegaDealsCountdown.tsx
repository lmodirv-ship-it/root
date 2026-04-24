import { useEffect, useState } from "react";
import { Flame, Clock, TrendingUp, Eye } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useProducts } from "@/hooks/useProducts";
import { useLanguage } from "@/i18n/LanguageContext";

const MegaDealsCountdown = () => {
  const { dir } = useLanguage();
  const { products } = useProducts({ onSaleOnly: true, sortBy: "rating", limit: 6 });
  const [timeLeft, setTimeLeft] = useState({ h: 12, m: 34, s: 56 });

  useEffect(() => {
    const t = setInterval(() => {
      setTimeLeft((p) => {
        let { h, m, s } = p;
        s--;
        if (s < 0) { s = 59; m--; }
        if (m < 0) { m = 59; h--; }
        if (h < 0) { h = 23; }
        return { h, m, s };
      });
    }, 1000);
    return () => clearInterval(t);
  }, []);

  const pad = (n: number) => n.toString().padStart(2, "0");

  if (products.length === 0) return null;

  return (
    <section className="relative overflow-hidden rounded-3xl border border-amber-500/30 bg-gradient-to-br from-black via-zinc-900 to-black p-6 md:p-8 shadow-premium">
      <div className="absolute -top-20 -right-20 h-60 w-60 rounded-full bg-amber-500/10 blur-3xl" />
      <div className="absolute -bottom-20 -left-20 h-60 w-60 rounded-full bg-red-500/10 blur-3xl" />

      <div className="relative flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="absolute inset-0 bg-amber-500 blur-lg animate-pulse" />
            <div className="relative h-12 w-12 rounded-2xl bg-gradient-to-br from-amber-400 to-red-600 flex items-center justify-center">
              <Flame className="h-6 w-6 text-white" />
            </div>
          </div>
          <div>
            <h2 className="text-2xl md:text-3xl font-extrabold bg-gradient-to-r from-amber-300 via-amber-100 to-amber-300 bg-clip-text text-transparent">
              {dir === "rtl" ? "صفقات اليوم الكبرى" : "Mega Deals du Jour"}
            </h2>
            <p className="text-xs text-amber-200/60 font-medium">
              {dir === "rtl" ? "خصومات حصرية لفترة محدودة" : "Offres exclusives limitées"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-amber-400" />
          <span className="text-xs text-white/60 mr-2">{dir === "rtl" ? "ينتهي خلال:" : "Fin dans:"}</span>
          {[timeLeft.h, timeLeft.m, timeLeft.s].map((v, i) => (
            <div key={i} className="flex items-center gap-1">
              <div className="min-w-[44px] rounded-lg bg-gradient-to-b from-amber-500 to-amber-700 px-2 py-1.5 text-center font-mono font-bold text-white shadow-lg">
                {pad(v)}
              </div>
              {i < 2 && <span className="text-amber-400 font-bold">:</span>}
            </div>
          ))}
        </div>
      </div>

      <div className="relative grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {products.slice(0, 6).map((p, idx) => {
          const discount = p.original_price ? Math.round(((p.original_price - p.price) / p.original_price) * 100) : 50;
          const sold = 60 + ((idx * 7) % 35);
          return (
            <Link key={p.id} to={`/product/${p.id}`} className="group relative">
              <div className="relative overflow-hidden rounded-xl bg-zinc-900/80 border border-white/10 hover:border-amber-500/50 transition-all duration-300 hover:-translate-y-1">
                <div className="absolute top-2 left-2 z-10 rounded-md bg-gradient-to-r from-red-600 to-amber-600 px-1.5 py-0.5 text-[10px] font-extrabold text-white shadow-lg">
                  -{discount}%
                </div>
                <div className="absolute top-2 right-2 z-10 flex items-center gap-0.5 rounded-md bg-black/60 backdrop-blur px-1.5 py-0.5 text-[9px] text-white/80">
                  <Eye className="h-2.5 w-2.5" /> {100 + idx * 23}
                </div>
                <div className="aspect-square overflow-hidden bg-zinc-950">
                  <img
                    src={p.image_url || "/placeholder.svg"}
                    alt={p.name}
                    loading="lazy"
                    className="h-full w-full object-cover group-hover:scale-110 transition-transform duration-500"
                  />
                </div>
                <div className="p-2.5">
                  <p className="text-[11px] text-white/90 truncate font-medium">{p.name}</p>
                  <div className="mt-1 flex items-baseline gap-1">
                    <span className="text-sm font-extrabold text-amber-400">{p.price.toFixed(0)}</span>
                    {p.original_price && (
                      <span className="text-[10px] text-white/30 line-through">{p.original_price.toFixed(0)}</span>
                    )}
                  </div>
                  <div className="mt-1.5">
                    <div className="flex items-center justify-between text-[9px] text-white/50 mb-0.5">
                      <span className="flex items-center gap-0.5">
                        <TrendingUp className="h-2 w-2 text-emerald-400" />
                        {sold}% {dir === "rtl" ? "مباع" : "vendu"}
                      </span>
                    </div>
                    <div className="h-1 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-amber-500 to-red-500 transition-all duration-700"
                        style={{ width: `${sold}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      <div className="relative mt-6 flex justify-center">
        <Link to="/deals">
          <Button className="bg-gradient-to-r from-amber-500 to-amber-700 hover:from-amber-400 hover:to-amber-600 text-black font-bold rounded-xl px-8 shadow-lg">
            {dir === "rtl" ? "عرض جميع الصفقات ←" : "Voir toutes les offres →"}
          </Button>
        </Link>
      </div>
    </section>
  );
};

export default MegaDealsCountdown;
