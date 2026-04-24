import { Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useCategories } from "@/hooks/useProducts";
import { ChevronRight, Loader2 } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageContext";

const Categories = () => {
  const { categories, loading } = useCategories();
  const { t, dir } = useLanguage();

  return (
    <div className="flex min-h-screen flex-col bg-background" dir={dir}>
      <Navbar />
      <div className="container flex-1 py-8">
        <h1 className="mb-2 text-3xl font-bold font-display text-foreground">{t.categoriesPage.title}</h1>
        <p className="text-muted-foreground mb-8">{t.categoriesPage.browse.replace("{count}", String(categories.length))}</p>

        {loading ? (
          <div className="flex items-center justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
        ) : categories.length === 0 ? (
          <p className="text-center text-muted-foreground py-12">{t.categoriesPage.noCategories}</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((cat) => (
              <Link key={cat.id} to={`/catalog?category=${cat.id}`} className="group rounded-xl border border-border bg-card p-5 transition-all hover:shadow-lg hover:border-primary/30">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-lg font-bold font-display text-foreground group-hover:text-primary transition-colors">{cat.icon} {cat.name_ar || cat.name}</h3>
                  <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
                </div>
                {cat.image_url && <img src={cat.image_url} alt={cat.name_ar || cat.name} className="h-20 w-full rounded-lg object-cover" loading="lazy" />}
              </Link>
            ))}
          </div>
        )}
      </div>
      <Footer />
    </div>
  );
};

export default Categories;
