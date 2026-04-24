import { useState } from "react";
import { Search, Package, CheckCircle, Truck, MapPin } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useLanguage } from "@/i18n/LanguageContext";

const stepIcons = [Package, CheckCircle, Truck, MapPin];

const Tracking = () => {
  const [orderId, setOrderId] = useState("");
  const [tracked, setTracked] = useState(false);
  const { t, dir } = useLanguage();
  const currentStep = 2;

  const handleTrack = (e: React.FormEvent) => {
    e.preventDefault();
    if (orderId.trim()) setTracked(true);
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar />
      <div className="container flex-1 py-12" dir={dir}>
        <div className="mx-auto max-w-xl">
          <h1 className="mb-2 text-3xl font-bold text-foreground">{t.tracking.title}</h1>
          <p className="mb-8 text-muted-foreground">{t.tracking.subtitle}</p>

          <form onSubmit={handleTrack} className="mb-8 flex gap-2">
            <div className="relative flex-1">
              <Search className={`absolute ${dir === "rtl" ? "right-3" : "left-3"} top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground`} />
              <Input placeholder={t.tracking.placeholder} value={orderId} onChange={(e) => setOrderId(e.target.value)} className={dir === "rtl" ? "pr-10" : "pl-10"} />
            </div>
            <Button type="submit">{t.tracking.track}</Button>
          </form>

          {tracked && (
            <div className="animate-fade-in rounded-lg border border-border bg-card p-6">
              <h2 className="mb-6 text-sm font-semibold text-card-foreground">
                {t.tracking.order}: <span className="text-primary">{orderId}</span>
              </h2>
              <div className="space-y-0">
                {t.tracking.steps.map((step, i) => {
                  const done = i <= currentStep;
                  const active = i === currentStep;
                  const Icon = stepIcons[i];
                  return (
                    <div key={i} className="flex gap-4">
                      <div className="flex flex-col items-center">
                        <div className={`flex h-8 w-8 items-center justify-center rounded-full ${done ? "bg-primary" : "bg-secondary"}`}>
                          <Icon className={`h-4 w-4 ${done ? "text-primary-foreground" : "text-muted-foreground"}`} />
                        </div>
                        {i < 3 && <div className={`h-8 w-0.5 ${done ? "bg-primary" : "bg-border"}`} />}
                      </div>
                      <div className="pb-6">
                        <p className={`text-sm font-medium ${active ? "text-primary" : done ? "text-card-foreground" : "text-muted-foreground"}`}>{step.label}</p>
                        <p className="text-xs text-muted-foreground">{i <= currentStep ? "Mar 13" : t.tracking.pending}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default Tracking;
