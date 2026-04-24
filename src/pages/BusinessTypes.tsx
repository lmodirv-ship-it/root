import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Search, ChevronLeft } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useLanguage } from "@/i18n/LanguageContext";

type BusinessCategory = {
  id: string; name_ar: string; name_en: string; slug: string; parent_id: string | null;
  icon: string | null; type_mode: string; is_active: boolean; sort_order: number;
};

const BusinessTypes = () => {
  const [categories, setCategories] = useState<BusinessCategory[]>([]);
  const [search, setSearch] = useState("");
  const [selectedGroup, setSelectedGroup] = useState<string | null>(null);
  const { t, dir } = useLanguage();

  useEffect(() => {
    supabase.from("business_categories").select("*").eq("is_active", true).order("sort_order", { ascending: true })
      .then(({ data }) => setCategories((data as any as BusinessCategory[]) || []));
  }, []);

  const parents = categories.filter(c => !c.parent_id);
  const getChildren = (pid: string) => categories.filter(c => c.parent_id === pid);
  const searchResults = search ? categories.filter(c => c.name_ar.includes(search) || c.name_en.toLowerCase().includes(search.toLowerCase())) : [];
  const selectedParent = selectedGroup ? parents.find(p => p.id === selectedGroup) : null;
  const typeModeLabel = (mode: string) => (t.businessTypesPage.typeMode as any)[mode] || mode;

  return (
    <div className="flex min-h-screen flex-col bg-background" dir={dir}>
      <Navbar />
      <div className="container flex-1 py-8">
        <h1 className="mb-2 text-3xl font-bold font-display text-foreground">{t.businessTypesPage.title}</h1>
        <p className="text-muted-foreground mb-6">{t.businessTypesPage.subtitle.replace("{count}", String(categories.length))}</p>

        <div className="relative max-w-md mb-8">
          <Search className={`absolute ${dir === "rtl" ? "right-3" : "left-3"} top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground`} />
          <Input placeholder={t.businessTypesPage.searchPlaceholder} value={search} onChange={e => setSearch(e.target.value)} className={dir === "rtl" ? "pr-10" : "pl-10"} />
        </div>

        {search ? (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">{searchResults.length} {t.businessTypesPage.results}</p>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {searchResults.map(cat => (
                <div key={cat.id} className="rounded-xl border border-border bg-card p-4 hover:shadow-md transition-shadow">
                  <p className="font-bold text-foreground">{cat.icon} {cat.name_ar}</p>
                  <p className="text-xs text-muted-foreground">{cat.name_en}</p>
                  <Badge variant="outline" className="mt-2 text-xs">{typeModeLabel(cat.type_mode)}</Badge>
                </div>
              ))}
            </div>
          </div>
        ) : selectedGroup && selectedParent ? (
          <div className="space-y-4">
            <button onClick={() => setSelectedGroup(null)} className="flex items-center gap-1 text-sm text-primary hover:underline mb-4">
              <ChevronLeft className="h-4 w-4" />{t.businessTypesPage.backToAll}
            </button>
            <div className="flex items-center gap-3 mb-6">
              <span className="text-4xl">{selectedParent.icon}</span>
              <div>
                <h2 className="text-2xl font-display font-bold text-foreground">{selectedParent.name_ar}</h2>
                <p className="text-sm text-muted-foreground">{selectedParent.name_en} • {getChildren(selectedParent.id).length} {t.businessTypesPage.subdivision}</p>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {getChildren(selectedParent.id).map(child => (
                <div key={child.id} className="rounded-xl border border-border bg-card p-4 hover:shadow-md hover:border-primary/30 transition-all">
                  <p className="font-semibold text-foreground">{child.name_ar}</p>
                  <p className="text-xs text-muted-foreground">{child.name_en}</p>
                  <Badge variant="outline" className="mt-2 text-xs">{typeModeLabel(child.type_mode)}</Badge>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {parents.map(parent => {
              const children = getChildren(parent.id);
              return (
                <button key={parent.id} onClick={() => setSelectedGroup(parent.id)}
                  className={`rounded-xl border border-border bg-card p-6 ${dir === "rtl" ? "text-right" : "text-left"} hover:shadow-lg hover:border-primary/30 transition-all group`}>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-3xl">{parent.icon}</span>
                    <ChevronLeft className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
                  </div>
                  <h3 className="text-lg font-display font-bold text-foreground group-hover:text-primary transition-colors">{parent.name_ar}</h3>
                  <p className="text-xs text-muted-foreground mt-1">{parent.name_en}</p>
                  <p className="text-sm text-accent font-semibold mt-2">{children.length} {t.businessTypesPage.subCategories}</p>
                  <div className="flex flex-wrap gap-1 mt-3">
                    {children.slice(0, 4).map(c => <span key={c.id} className="text-xs bg-secondary text-muted-foreground px-2 py-1 rounded-full">{c.name_ar}</span>)}
                    {children.length > 4 && <span className="text-xs text-muted-foreground px-2 py-1">+{children.length - 4}</span>}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
      <Footer />
    </div>
  );
};

export default BusinessTypes;
