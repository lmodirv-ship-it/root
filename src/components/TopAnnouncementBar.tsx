import { useEffect, useState } from "react";
import { Truck, Zap, Globe, Shield, Gift, Sparkles } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageContext";

const TopAnnouncementBar = () => {
  const { dir } = useLanguage();
  const [index, setIndex] = useState(0);

  const announcements = dir === "rtl" ? [
    { icon: Truck, text: "🚚 شحن مجاني لجميع الطلبات فوق 200 درهم", color: "text-emerald-400" },
    { icon: Zap, text: "⚡ توصيل في نفس اليوم داخل المدن الكبرى", color: "text-amber-400" },
    { icon: Gift, text: "🎁 استرداد كامل خلال 30 يوم بدون أسئلة", color: "text-pink-400" },
    { icon: Shield, text: "🛡️ دفع آمن 100% - حماية المشتري المضمونة", color: "text-blue-400" },
    { icon: Sparkles, text: "✨ خصومات حصرية للأعضاء الجدد - حتى 70%", color: "text-purple-400" },
    { icon: Globe, text: "🌍 شحن عالمي إلى أكثر من 200 دولة", color: "text-cyan-400" },
  ] : [
    { icon: Truck, text: "🚚 Livraison gratuite dès 200 DH d'achat", color: "text-emerald-400" },
    { icon: Zap, text: "⚡ Livraison le jour même dans les grandes villes", color: "text-amber-400" },
    { icon: Gift, text: "🎁 Retour gratuit sous 30 jours", color: "text-pink-400" },
    { icon: Shield, text: "🛡️ Paiement 100% sécurisé", color: "text-blue-400" },
    { icon: Sparkles, text: "✨ Jusqu'à -70% pour les nouveaux membres", color: "text-purple-400" },
    { icon: Globe, text: "🌍 Expédition vers plus de 200 pays", color: "text-cyan-400" },
  ];

  useEffect(() => {
    const t = setInterval(() => setIndex((i) => (i + 1) % announcements.length), 3500);
    return () => clearInterval(t);
  }, [announcements.length]);

  const current = announcements[index];
  const Icon = current.icon;

  return (
    <div className="relative overflow-hidden bg-gradient-to-r from-black via-zinc-900 to-black border-b border-amber-500/20">
      <div className="absolute inset-0 bg-[linear-gradient(90deg,transparent,rgba(251,191,36,0.08),transparent)] animate-shimmer" />
      <div className="container relative flex items-center justify-center gap-6 py-2 text-xs md:text-sm">
        <div key={index} className="flex items-center gap-2 animate-fade-in">
          <Icon className={`h-3.5 w-3.5 ${current.color}`} />
          <span className="font-semibold text-white/90 tracking-wide">{current.text}</span>
        </div>
        <div className="hidden md:flex items-center gap-1">
          {announcements.map((_, i) => (
            <div
              key={i}
              className={`h-1 rounded-full transition-all duration-500 ${
                i === index ? "w-6 bg-amber-400" : "w-1 bg-white/20"
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export default TopAnnouncementBar;
