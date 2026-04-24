import { Award, BadgeCheck } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageContext";

const brands = [
  { name: "Apple", color: "from-zinc-400 to-zinc-600" },
  { name: "Samsung", color: "from-blue-400 to-blue-700" },
  { name: "Nike", color: "from-orange-400 to-red-600" },
  { name: "Adidas", color: "from-zinc-200 to-zinc-500" },
  { name: "Sony", color: "from-zinc-700 to-black" },
  { name: "LG", color: "from-pink-400 to-red-500" },
  { name: "Xiaomi", color: "from-orange-500 to-amber-600" },
  { name: "Huawei", color: "from-red-500 to-red-700" },
  { name: "Dell", color: "from-blue-600 to-indigo-700" },
  { name: "HP", color: "from-blue-500 to-cyan-600" },
  { name: "Canon", color: "from-red-600 to-rose-700" },
  { name: "Bosch", color: "from-red-500 to-red-800" },
];

const GlobalBrands = () => {
  const { dir } = useLanguage();
  return (
    <section className="relative">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg md:text-xl font-bold text-white flex items-center gap-2">
          <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-amber-500 to-amber-700 flex items-center justify-center">
            <Award className="h-4 w-4 text-black" />
          </div>
          {dir === "rtl" ? "علامات تجارية عالمية موثوقة" : "Marques mondiales de confiance"}
        </h2>
        <span className="text-xs text-amber-400/70 font-semibold flex items-center gap-1">
          <BadgeCheck className="h-3.5 w-3.5" />
          {dir === "rtl" ? "أصلية 100%" : "100% Authentique"}
        </span>
      </div>

      <div className="relative overflow-hidden rounded-2xl border border-white/5 bg-gradient-to-br from-zinc-900/60 to-black/60 p-4">
        <div className="grid grid-cols-4 md:grid-cols-6 lg:grid-cols-12 gap-3">
          {brands.map((b, i) => (
            <div
              key={b.name}
              className="group relative aspect-square cursor-pointer"
              style={{ animationDelay: `${i * 50}ms` }}
            >
              <div className={`absolute inset-0 rounded-xl bg-gradient-to-br ${b.color} opacity-0 group-hover:opacity-100 blur-md transition-opacity duration-500`} />
              <div className={`relative h-full w-full rounded-xl bg-gradient-to-br ${b.color} flex items-center justify-center font-extrabold text-white text-xs md:text-sm shadow-lg group-hover:scale-110 transition-transform duration-300`}>
                {b.name}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default GlobalBrands;
