import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, Loader2, SlidersHorizontal, Grid3X3, LayoutGrid, ArrowUpDown, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ProductCard from "@/components/ProductCard";
import SEO from "@/components/SEO";
import { useProducts, useCategories } from "@/hooks/useProducts";
import { useLanguage } from "@/i18n/LanguageContext";

type SortOption = "newest" | "price_asc" | "price_desc" | "rating";

const Catalog = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const initialCategory = searchParams.get("category");
  const storeId = searchParams.get("store");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(initialCategory);
  const [sortBy, setSortBy] = useState<SortOption>("newest");
  const [gridCols, setGridCols] = useState<3 | 4 | 5>(4);
  const [showFilters, setShowFilters] = useState(false);
  const { t, dir } = useLanguage();

  const { categories } = useCategories();
  const { products, loading } = useProducts({ 
    category: selectedCategory, 
    storeId, 
    search: search || undefined,
    sortBy 
  });

  const handleCategoryChange = (catId: string | null) => {
    setSelectedCategory(catId);
    const params: Record<string, string> = {};
    if (catId) params.category = catId;
    if (storeId) params.store = storeId;
    setSearchParams(params);
  };

  const sortLabels: Record<SortOption, string> = {
    newest: dir === "rtl" ? "الأحدث" : "Plus récent",
    price_asc: dir === "rtl" ? "الأرخص أولاً" : "Prix croissant",
    price_desc: dir === "rtl" ? "الأغلى أولاً" : "Prix décroissant",
    rating: dir === "rtl" ? "الأعلى تقييماً" : "Mieux noté",
  };

  const gridClass = gridCols === 3 
    ? "grid-cols-2 sm:grid-cols-2 lg:grid-cols-3" 
    : gridCols === 5 
    ? "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
    : "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4";

  const activeCat = categories.find(c => c.id === selectedCategory);

  const catName = activeCat ? (dir === "rtl" ? activeCat.name_ar || activeCat.name : activeCat.name) : null;
  const seoTitle = search
    ? (dir === "rtl" ? `بحث: ${search}` : `Recherche: ${search}`)
    : catName
      ? (dir === "rtl" ? `${catName} - تسوق المنتجات` : `${catName} - Acheter en ligne`)
      : (dir === "rtl" ? "كتالوج المنتجات" : "Catalogue de produits");
  const seoDesc = catName
    ? (dir === "rtl"
        ? `اكتشف أفضل منتجات ${catName} بأسعار منافسة على SOUK-HN. توصيل سريع وضمان الجودة.`
        : `Découvrez les meilleurs produits ${catName} à prix compétitifs sur SOUK-HN.`)
    : (dir === "rtl"
        ? "تصفح آلاف المنتجات من متاجر موثوقة على SOUK-HN. أزياء، إلكترونيات، منزل وأكثر."
        : "Parcourez des milliers de produits de boutiques vérifiées sur SOUK-HN.");
  const canonicalPath = "/catalog" + (selectedCategory ? `?category=${selectedCategory}` : storeId ? `?store=${storeId}` : "");

  return (
    <div className="flex min-h-screen flex-col bg-background" dir={dir}>
      <SEO title={seoTitle} description={seoDesc} canonical={canonicalPath} />
      <Navbar />
      <div className="container flex-1 py-6">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl md:text-3xl font-bold text-foreground font-display">
            {activeCat?.name_ar || activeCat?.name || t.catalog.allProducts}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {products.length} {t.catalog.product} {dir === "rtl" ? "متوفر" : "disponible(s)"}
          </p>
        </div>

        {/* Search + Controls Bar */}
        <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1 max-w-lg">
            <Search className={`absolute ${dir === "rtl" ? "right-3" : "left-3"} top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground`} />
            <Input 
              placeholder={t.catalog.searchPlaceholder} 
              value={search} 
              onChange={(e) => setSearch(e.target.value)} 
              className={`${dir === "rtl" ? "pr-10" : "pl-10"} h-11 rounded-xl bg-card border-border`} 
            />
            {search && (
              <button onClick={() => setSearch("")} className={`absolute ${dir === "rtl" ? "left-3" : "right-3"} top-1/2 -translate-y-1/2`}>
                <X className="h-4 w-4 text-muted-foreground hover:text-foreground" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* Sort */}
            <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortOption)}>
              <SelectTrigger className="w-[160px] h-10 rounded-xl bg-card text-sm">
                <ArrowUpDown className="h-3.5 w-3.5 mr-1.5 text-muted-foreground" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(sortLabels).map(([k, v]) => (
                  <SelectItem key={k} value={k}>{v}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Grid toggle - desktop only */}
            <div className="hidden md:flex items-center border border-border rounded-xl overflow-hidden">
              <button 
                onClick={() => setGridCols(3)} 
                className={`p-2.5 transition-colors ${gridCols === 3 ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-secondary'}`}
              >
                <Grid3X3 className="h-4 w-4" />
              </button>
              <button 
                onClick={() => setGridCols(4)} 
                className={`p-2.5 transition-colors ${gridCols === 4 ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-secondary'}`}
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
            </div>

            {/* Filter toggle */}
            <Button 
              variant={showFilters ? "default" : "outline"} 
              size="sm" 
              className="h-10 rounded-xl gap-1.5"
              onClick={() => setShowFilters(!showFilters)}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              {dir === "rtl" ? "فلتر" : "Filtres"}
              {selectedCategory && (
                <span className="bg-primary-foreground text-primary text-[10px] font-bold rounded-full h-4 w-4 flex items-center justify-center">1</span>
              )}
            </Button>
          </div>
        </div>

        {/* Category Filters */}
        {showFilters && (
          <div className="mb-5 p-4 bg-card rounded-2xl border border-border animate-slide-up">
            <p className="text-xs font-semibold text-muted-foreground mb-3 uppercase tracking-wider">
              {dir === "rtl" ? "الفئات" : "Catégories"}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button 
                size="sm" 
                variant={!selectedCategory ? "default" : "outline"} 
                onClick={() => handleCategoryChange(null)}
                className="rounded-xl text-xs h-8"
              >
                {t.catalog.all}
              </Button>
              {categories.map((cat) => (
                <Button 
                  key={cat.id} 
                  size="sm" 
                  variant={selectedCategory === cat.id ? "default" : "outline"} 
                  onClick={() => handleCategoryChange(cat.id)}
                  className="rounded-xl text-xs h-8"
                >
                  {cat.icon} {cat.name_ar || cat.name}
                </Button>
              ))}
            </div>
          </div>
        )}

        {/* Active filters */}
        {selectedCategory && (
          <div className="mb-4 flex items-center gap-2">
            <span className="text-xs text-muted-foreground">{dir === "rtl" ? "فلتر نشط:" : "Filtre actif:"}</span>
            <Badge 
              className="rounded-full bg-primary/10 text-primary border-primary/20 text-xs cursor-pointer hover:bg-primary/20 flex items-center gap-1"
              onClick={() => handleCategoryChange(null)}
            >
              {activeCat?.icon} {activeCat?.name_ar || activeCat?.name}
              <X className="h-3 w-3" />
            </Badge>
          </div>
        )}

        {/* Results */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-24 gap-3">
            <Loader2 className="h-10 w-10 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">{dir === "rtl" ? "جاري التحميل..." : "Chargement..."}</p>
          </div>
        ) : products.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 gap-4">
            <div className="h-20 w-20 rounded-2xl bg-secondary flex items-center justify-center">
              <Search className="h-8 w-8 text-muted-foreground/40" />
            </div>
            <p className="text-lg font-semibold text-foreground">{t.catalog.noProducts}</p>
            <p className="text-sm text-muted-foreground">{dir === "rtl" ? "جرب تغيير الفلتر أو البحث" : "Essayez un autre filtre"}</p>
            {selectedCategory && (
              <Button variant="outline" size="sm" className="rounded-xl" onClick={() => handleCategoryChange(null)}>
                {dir === "rtl" ? "إزالة الفلتر" : "Supprimer le filtre"}
              </Button>
            )}
          </div>
        ) : (
          <div className={`grid gap-4 ${gridClass}`}>
            {products.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        )}
      </div>
      <Footer />
    </div>
  );
};

export default Catalog;
