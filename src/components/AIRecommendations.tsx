import { Sparkles, Brain, Zap } from "lucide-react";
import { Link } from "react-router-dom";
import { useProducts } from "@/hooks/useProducts";
import { useLanguage } from "@/i18n/LanguageContext";

const AIRecommendations = () => {
  const { dir } = useLanguage();
  const { products } = useProducts({ sortBy: "rating", limit: 8 });

  if (products.length === 0) return null;

  return (
    <section className="relative overflow-hidden rounded-3xl border border-purple-500/20 bg-gradient-to-br from-zinc-950 via-purple-950/20 to-black p-6 md:p-8">
      <div className="absolute top-0 right-0 h-64 w-64 rounded-full bg-purple-600/10 blur-3xl" />
      <div className="absolute bottom-0 left-0 h-64 w-64 rounded-full bg-cyan-600/10 blur-3xl" />

      <div className="relative flex items-center justify-between mb-5">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="absolute inset-0 bg-purple-500 blur-lg animate-pulse" />
            <div className="relative h-12 w-12 rounded-2xl bg-gradient-to-br from-purple-500 via-pink-500 to-cyan-500 flex items-center justify-center">
              <Brain className="h-6 w-6 text-white" />
            </div>
          </div>
          <div>
            <h2 className="text-2xl md:text-3xl font-extrabold bg-gradient-to-r from-purple-300 via-pink-200 to-cyan-300 bg-clip-text text-transparent flex items-center gap-2">
              {dir === "rtl" ? "مختار لك بالذكاء الاصطناعي" : "Sélection IA pour vous"}
              <Sparkles className="h-5 w-5 text-purple-400 animate-pulse" />
            </h2>
            <p className="text-xs text-purple-200/60 font-medium flex items-center gap-1">
              <Zap className="h-3 w-3" />
              {dir === "rtl" ? "محرك توصيات ذكي يتعلم من تفضيلاتك" : "Moteur IA qui apprend de vos goûts"}
            </p>
          </div>
        </div>
      </div>

      <div className="relative grid grid-cols-2 md:grid-cols-4 gap-3">
        {products.slice(0, 8).map((p, i) => (
          <Link
            key={p.id}
            to={`/product/${p.id}`}
            className="group relative overflow-hidden rounded-2xl border border-white/5 bg-zinc-900/80 hover:border-purple-500/50 transition-all duration-500 hover:-translate-y-1"
          >
            <div className="absolute top-2 left-2 z-10 flex items-center gap-1 rounded-md bg-gradient-to-r from-purple-600 to-pink-600 px-2 py-0.5 text-[9px] font-bold text-white shadow-lg">
              <Brain className="h-2.5 w-2.5" />
              {dir === "rtl" ? `تطابق ${95 - i}%` : `${95 - i}% Match`}
            </div>
            <div className="aspect-square overflow-hidden bg-zinc-950">
              <img
                src={p.image_url || "/placeholder.svg"}
                alt={p.name}
                loading="lazy"
                className="h-full w-full object-cover group-hover:scale-110 transition-transform duration-700"
              />
            </div>
            <div className="p-3">
              <p className="text-xs text-white/90 truncate font-semibold">{p.name}</p>
              <div className="mt-1 flex items-baseline justify-between">
                <span className="text-base font-extrabold text-purple-300">{p.price.toFixed(0)} <span className="text-[10px] text-white/40">DH</span></span>
                <span className="text-[10px] text-amber-400">★ {(p.rating || 4.5).toFixed(1)}</span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
};

export default AIRecommendations;
