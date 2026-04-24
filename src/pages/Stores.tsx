import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Star, CheckCircle, Store, Search, Filter } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { supabase } from "@/integrations/supabase/client";
import { useLanguage } from "@/i18n/LanguageContext";

type StoreRow = {
  id: string; name: string; category: string | null; description: string | null;
  logo_url: string | null; rating: number | null; verified: boolean | null;
  business_category_id: string | null;
  business_categories?: { name_ar: string; icon: string | null; parent_id: string | null } | null;
};
type BusinessCat = { id: string; name_ar: string; icon: string | null; parent_id: string | null };

const Stores = () => {
  const [storesList, setStoresList] = useState<StoreRow[]>([]);
  const [categories, setCategories] = useState<BusinessCat[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const { t, dir } = useLanguage();

  useEffect(() => {
    const fetchData = async () => {
      const [storesRes, catsRes] = await Promise.all([
        supabase.from("stores").select("*, business_categories(name_ar, icon, parent_id)") as any,
        supabase.from("business_categories").select("id, name_ar, icon, parent_id").eq("is_active", true).is("parent_id", null).order("sort_order", { ascending: true }),
      ]);
      setStoresList(storesRes.data || []);
      setCategories((catsRes.data as any as BusinessCat[]) || []);
      setLoading(false);
    };
    fetchData();
  }, []);

  const filtered = storesList.filter(s => {
    const matchSearch = !search || s.name.toLowerCase().includes(search.toLowerCase()) || (s.category || "").includes(search);
    const matchCat = selectedCategory === "all" || s.business_category_id === selectedCategory ||
      (s.business_categories && (s.business_categories as any).parent_id === selectedCategory);
    return matchSearch && matchCat;
  });

  return (
    <div className="flex min-h-screen flex-col bg-background" dir={dir}>
      <Navbar />
      <div className="container flex-1 py-8">
        <h1 className="mb-2 text-3xl font-bold font-display text-foreground flex items-center gap-2">
          <Store className="h-8 w-8 text-primary" /> {t.stores.title}
        </h1>
        <p className="text-muted-foreground mb-6">{t.stores.count.replace("{count}", String(storesList.length))}</p>

        <div className="flex flex-col sm:flex-row gap-3 mb-8">
          <div className="relative flex-1 max-w-md">
            <Search className={`absolute ${dir === "rtl" ? "right-3" : "left-3"} top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground`} />
            <Input placeholder={t.stores.searchPlaceholder} value={search} onChange={e => setSearch(e.target.value)} className={dir === "rtl" ? "pr-10" : "pl-10"} />
          </div>
          <Select value={selectedCategory} onValueChange={setSelectedCategory}>
            <SelectTrigger className="w-full sm:w-56"><Filter className={`h-4 w-4 ${dir === "rtl" ? "ml-2" : "mr-2"}`} /><SelectValue placeholder={t.stores.filterByActivity} /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t.stores.allActivities}</SelectItem>
              {categories.map(cat => <SelectItem key={cat.id} value={cat.id}>{cat.icon} {cat.name_ar}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        {loading ? (
          <p className="text-center text-muted-foreground py-12">{t.stores.loading}</p>
        ) : filtered.length === 0 ? (
          <p className="text-center text-muted-foreground py-12">{t.stores.noStores}</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filtered.map((store) => (
              <Link key={store.id} to={`/catalog?store=${store.id}`} className="group">
                <div className="rounded-xl border border-border bg-card p-4 transition-all hover:shadow-lg hover:border-primary/30">
                  <div className="flex items-center gap-3 mb-3">
                    {store.logo_url ? (
                      <img src={store.logo_url} alt={store.name} className="h-12 w-12 rounded-full object-cover ring-2 ring-border" />
                    ) : (
                      <div className="h-12 w-12 rounded-full bg-secondary flex items-center justify-center ring-2 ring-border"><Store className="h-6 w-6 text-muted-foreground" /></div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1">
                        <h3 className="text-sm font-bold font-display text-foreground truncate group-hover:text-primary transition-colors">{store.name}</h3>
                        {store.verified && <CheckCircle className="h-4 w-4 text-primary shrink-0" />}
                      </div>
                      <p className="text-xs text-muted-foreground">{(store.business_categories as any)?.icon} {(store.business_categories as any)?.name_ar || store.category || t.stores.uncategorized}</p>
                    </div>
                  </div>
                  {store.description && <p className="text-xs text-muted-foreground mb-3 line-clamp-2">{store.description}</p>}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1"><Star className="h-3.5 w-3.5 text-accent fill-accent" /><span className="text-sm font-semibold text-foreground">{store.rating || 0}</span></div>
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

export default Stores;
