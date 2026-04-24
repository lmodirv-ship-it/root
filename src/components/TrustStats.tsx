import { useEffect, useState } from "react";
import { Users, ShoppingBag, Star, Globe2, TrendingUp, Award } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageContext";

const useCounter = (target: number, duration = 2000) => {
  const [v, setV] = useState(0);
  useEffect(() => {
    const start = Date.now();
    const tick = () => {
      const p = Math.min((Date.now() - start) / duration, 1);
      setV(Math.floor(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) requestAnimationFrame(tick);
    };
    tick();
  }, [target, duration]);
  return v;
};

const StatCard = ({ icon: Icon, value, label, suffix = "+", color }: any) => {
  const v = useCounter(value);
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-white/5 bg-gradient-to-br from-zinc-900/80 to-black p-5 hover:border-amber-500/30 transition-all duration-500 hover:-translate-y-1">
      <div className={`absolute -top-10 -right-10 h-32 w-32 rounded-full ${color} opacity-10 blur-2xl group-hover:opacity-20 transition-opacity`} />
      <div className="relative">
        <div className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${color} mb-3`}>
          <Icon className="h-5 w-5 text-white" />
        </div>
        <div className="text-2xl md:text-3xl font-extrabold text-white tabular-nums">
          {v.toLocaleString()}<span className="text-amber-400">{suffix}</span>
        </div>
        <p className="text-xs text-white/50 font-medium mt-1">{label}</p>
      </div>
    </div>
  );
};

const TrustStats = () => {
  const { dir } = useLanguage();
  const stats = dir === "rtl" ? [
    { icon: Users, value: 2500000, label: "عميل سعيد حول العالم", color: "bg-blue-600" },
    { icon: ShoppingBag, value: 850000, label: "طلب يومي", color: "bg-emerald-600" },
    { icon: Star, value: 98, suffix: "%", label: "نسبة رضا العملاء", color: "bg-amber-600" },
    { icon: Globe2, value: 200, label: "دولة نخدمها", color: "bg-purple-600" },
    { icon: TrendingUp, value: 50000, label: "متجر معتمد", color: "bg-pink-600" },
    { icon: Award, value: 15, label: "جائزة عالمية", color: "bg-red-600" },
  ] : [
    { icon: Users, value: 2500000, label: "Clients dans le monde", color: "bg-blue-600" },
    { icon: ShoppingBag, value: 850000, label: "Commandes par jour", color: "bg-emerald-600" },
    { icon: Star, value: 98, suffix: "%", label: "Taux de satisfaction", color: "bg-amber-600" },
    { icon: Globe2, value: 200, label: "Pays desservis", color: "bg-purple-600" },
    { icon: TrendingUp, value: 50000, label: "Marchands certifiés", color: "bg-pink-600" },
    { icon: Award, value: 15, label: "Prix internationaux", color: "bg-red-600" },
  ];

  return (
    <section className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
      {stats.map((s, i) => <StatCard key={i} {...s} />)}
    </section>
  );
};

export default TrustStats;
