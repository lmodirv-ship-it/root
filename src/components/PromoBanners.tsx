import { Link } from "react-router-dom";
import { Truck, Shield, RotateCcw, Headphones } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageContext";

const icons = [Truck, Shield, RotateCcw, Headphones];

const bannerLinks = ["/seller/register", "/tracking"];
const bannerGradients = ["gradient-special-offer", "gradient-hero"];

const PromoBanners = () => {
  const { t, dir } = useLanguage();

  return (
    <div className="space-y-4" dir={dir}>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {t.promo.features.map((f, i) => {
          const Icon = icons[i];
          return (
            <div key={i} className="flex items-center gap-3 rounded-xl border border-border bg-card p-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg gradient-blue shadow-blue">
                <Icon className="h-5 w-5 text-primary-foreground" />
              </div>
              <div>
                <h3 className="text-xs font-bold font-display text-foreground">{f.title}</h3>
                <p className="text-[10px] text-muted-foreground">{f.desc}</p>
              </div>
            </div>
          );
        })}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {t.promo.banners.map((b, i) => (
          <Link key={i} to={bannerLinks[i]} className={`block rounded-xl ${bannerGradients[i]} p-6 border border-border hover:opacity-90 transition-opacity`}>
            <h3 className="text-lg font-display font-bold text-foreground mb-1">{b.title}</h3>
            <p className="text-sm text-foreground/70">{b.desc}</p>
          </Link>
        ))}
      </div>
    </div>
  );
};

export default PromoBanners;
