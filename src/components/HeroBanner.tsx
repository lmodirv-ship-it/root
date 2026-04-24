import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ChevronLeft, ChevronRight, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/i18n/LanguageContext";

const slideData = [
  { link: "/deals", image: "https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=1200&h=600&fit=crop" },
  { link: "/catalog?category=Electronics", image: "https://images.unsplash.com/photo-1695048133142-1a20484d2569?w=1200&h=600&fit=crop" },
  { link: "/catalog?category=Men's Fashion", image: "https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1200&h=600&fit=crop" },
];

const HeroBanner = () => {
  const [current, setCurrent] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const { t, dir } = useLanguage();

  useEffect(() => {
    const timer = setInterval(() => {
      setIsTransitioning(true);
      setTimeout(() => {
        setCurrent((c) => (c + 1) % slideData.length);
        setIsTransitioning(false);
      }, 300);
    }, 6000);
    return () => clearInterval(timer);
  }, []);

  const data = slideData[current];
  const slideText = t.hero.slides[current];

  const goTo = (idx: number) => {
    setIsTransitioning(true);
    setTimeout(() => {
      setCurrent(idx);
      setIsTransitioning(false);
    }, 300);
  };

  return (
    <section className="relative overflow-hidden rounded-2xl shadow-premium" dir={dir}>
      <div className="absolute inset-0">
        <img 
          src={data.image} 
          alt={slideText.title} 
          className={`h-full w-full object-cover transition-all duration-700 scale-105 ${isTransitioning ? 'opacity-0 scale-110' : 'opacity-100 scale-105'}`} 
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/60 to-black/20" />
      </div>
      
      <div className={`relative flex min-h-[280px] md:min-h-[420px] items-center p-6 md:p-14 transition-all duration-500 ${isTransitioning ? 'opacity-0 translate-y-4' : 'opacity-100 translate-y-0'}`}>
        <div className="max-w-lg">
          <div className="inline-flex items-center gap-1.5 bg-accent/90 text-accent-foreground rounded-full px-4 py-1.5 text-xs font-bold mb-4 shadow-lg animate-pulse-glow">
            <Zap className="h-3 w-3" />
            {slideText.subtitle}
          </div>
          <h2 className="text-3xl md:text-[3.2rem] font-extrabold text-white mb-3 leading-[1.1] tracking-tight">
            {slideText.title}
          </h2>
          <p className="text-sm md:text-lg text-white/70 mb-8 max-w-md leading-relaxed">{slideText.description}</p>
          <div className="flex items-center gap-3">
            <Link to={data.link}>
              <Button size="lg" className="gradient-accent text-accent-foreground font-bold shadow-lg glow-accent hover:opacity-90 px-10 h-13 text-base rounded-xl">
                {slideText.cta} <ArrowRight className={`${dir === "rtl" ? "mr-2" : "ml-2"} h-5 w-5`} />
              </Button>
            </Link>
          </div>
        </div>
      </div>

      <button onClick={() => goTo((current - 1 + slideData.length) % slideData.length)}
        className={`absolute ${dir === "rtl" ? "right-4" : "left-4"} top-1/2 -translate-y-1/2 h-11 w-11 rounded-full glass flex items-center justify-center hover:bg-white/90 transition-all shadow-lg`}>
        {dir === "rtl" ? <ChevronRight className="h-5 w-5 text-foreground" /> : <ChevronLeft className="h-5 w-5 text-foreground" />}
      </button>
      <button onClick={() => goTo((current + 1) % slideData.length)}
        className={`absolute ${dir === "rtl" ? "left-4" : "right-4"} top-1/2 -translate-y-1/2 h-11 w-11 rounded-full glass flex items-center justify-center hover:bg-white/90 transition-all shadow-lg`}>
        {dir === "rtl" ? <ChevronLeft className="h-5 w-5 text-foreground" /> : <ChevronRight className="h-5 w-5 text-foreground" />}
      </button>

      <div className="absolute bottom-5 left-1/2 -translate-x-1/2 flex gap-2.5">
        {slideData.map((_, i) => (
          <button key={i} onClick={() => goTo(i)} className={`rounded-full transition-all duration-500 ${i === current ? "w-10 h-2.5 bg-accent shadow-lg" : "w-2.5 h-2.5 bg-white/40 hover:bg-white/60"}`} />
        ))}
      </div>
    </section>
  );
};

export default HeroBanner;
