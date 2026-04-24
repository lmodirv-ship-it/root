import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Search, Wrench, MapPin, Star, Filter } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { supabase } from "@/integrations/supabase/client";
import { useLanguage } from "@/i18n/LanguageContext";

const Services = () => {
  const [services, setServices] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [cityFilter, setCityFilter] = useState("all");
  const { t, dir } = useLanguage();

  useEffect(() => {
    const fetchData = async () => {
      const [servicesRes, catsRes] = await Promise.all([
        supabase.from("services" as any).select("*, business_categories(name_ar, icon)").eq("status", "active"),
        supabase.from("business_categories").select("*").eq("is_active", true).in("type_mode", ["services", "both"]).order("sort_order")
      ]);
      setServices((servicesRes.data as any[]) || []);
      setCategories(catsRes.data || []);
    };
    fetchData();
  }, []);

  const cities = [...new Set(services.map(s => s.city).filter(Boolean))];
  const filtered = services.filter(s => {
    const matchSearch = !search || s.title?.includes(search) || s.description?.includes(search);
    const matchCat = categoryFilter === "all" || s.category_id === categoryFilter;
    const matchCity = cityFilter === "all" || s.city === cityFilter;
    return matchSearch && matchCat && matchCity;
  });

  const priceTypeLabel = (type: string) => (t.servicesPage.priceTypes as any)[type] || type;

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar />
      <div className="container py-8" dir={dir}>
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-display font-bold text-foreground mb-2">
            <Wrench className={`inline h-8 w-8 text-accent ${dir === "rtl" ? "ml-2" : "mr-2"}`} />
            {t.servicesPage.title}
          </h1>
          <p className="text-muted-foreground">{t.servicesPage.subtitle}</p>
        </div>

        <div className="mb-6 flex flex-wrap gap-3 items-center">
          <div className="relative flex-1 min-w-[200px]">
            <Search className={`absolute ${dir === "rtl" ? "right-3" : "left-3"} top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground`} />
            <Input placeholder={t.servicesPage.searchPlaceholder} value={search} onChange={e => setSearch(e.target.value)} className={dir === "rtl" ? "pr-10" : "pl-10"} />
          </div>
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="w-[180px]"><Filter className={`h-4 w-4 ${dir === "rtl" ? "ml-2" : "mr-2"}`} /><SelectValue placeholder={t.servicesPage.category} /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t.servicesPage.allCategories}</SelectItem>
              {categories.filter(c => !c.parent_id).map(c => <SelectItem key={c.id} value={c.id}>{c.icon} {c.name_ar}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={cityFilter} onValueChange={setCityFilter}>
            <SelectTrigger className="w-[150px]"><MapPin className={`h-4 w-4 ${dir === "rtl" ? "ml-2" : "mr-2"}`} /><SelectValue placeholder={t.servicesPage.city} /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t.servicesPage.allCities}</SelectItem>
              {cities.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        {filtered.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">
            <Wrench className="h-16 w-16 mx-auto mb-4 opacity-30" />
            <p className="text-lg">{t.servicesPage.noServices}</p>
            <Link to="/service-provider/register"><Button variant="outline" className="mt-4">{t.servicesPage.registerAsProvider}</Button></Link>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map(service => (
              <Link key={service.id} to={`/service/${service.id}`} className="group">
                <div className="rounded-xl border border-border bg-card p-5 shadow-sm hover:shadow-md transition-all hover:border-accent/40">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <span className="text-2xl">{(service as any).business_categories?.icon || "🔧"}</span>
                      <div>
                        <h3 className="font-semibold text-foreground group-hover:text-accent transition-colors">{service.title}</h3>
                        <p className="text-xs text-muted-foreground">{(service as any).business_categories?.name_ar}</p>
                      </div>
                    </div>
                    {service.rating > 0 && (
                      <div className="flex items-center gap-1 text-amber-500"><Star className="h-4 w-4 fill-current" /><span className="text-sm">{service.rating}</span></div>
                    )}
                  </div>
                  {service.description && <p className="text-sm text-muted-foreground mb-3 line-clamp-2">{service.description}</p>}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      {service.city && <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{service.city}</span>}
                    </div>
                    <Badge variant="secondary" className="text-xs">
                      {service.price > 0 ? `${t.product.currency} ${service.price}` : ""} {priceTypeLabel(service.price_type)}
                    </Badge>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
      <Footer />
    </div>
  );
};

export default Services;
