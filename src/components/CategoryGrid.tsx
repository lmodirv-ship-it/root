import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageContext";

const categoryImages = [
  { labelEn: "Electronics", image: "https://images.unsplash.com/photo-1468495244123-6c6c332eeece?w=400&h=400&fit=crop", gradient: "from-blue-600/80 to-purple-600/80" },
  { labelEn: "Men's Fashion", image: "https://images.unsplash.com/photo-1490578474895-699cd4e2cf59?w=400&h=400&fit=crop", gradient: "from-amber-600/80 to-orange-600/80" },
  { labelEn: "Women's Fashion", image: "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=400&h=400&fit=crop", gradient: "from-pink-600/80 to-rose-600/80" },
  { labelEn: "Home & Kitchen", image: "https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=400&h=400&fit=crop", gradient: "from-emerald-600/80 to-teal-600/80" },
  { labelEn: "Beauty", image: "https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=400&h=400&fit=crop", gradient: "from-fuchsia-600/80 to-pink-600/80" },
  { labelEn: "Sports & Fitness", image: "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=400&h=400&fit=crop", gradient: "from-red-600/80 to-orange-600/80" },
  { labelEn: "Toys & Games", image: "https://images.unsplash.com/photo-1558060370-d644479cb6f7?w=400&h=400&fit=crop", gradient: "from-violet-600/80 to-indigo-600/80" },
  { labelEn: "Kitchen Gadgets", image: "https://images.unsplash.com/photo-1556909114-44e3e70034e2?w=400&h=400&fit=crop", gradient: "from-cyan-600/80 to-blue-600/80" },
];

const CategoryGrid = () => {
  const { t, dir } = useLanguage();

  return (
    <section dir={dir}>
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-lg md:text-xl font-bold text-foreground flex items-center gap-2">
          <div className="h-1 w-6 rounded-full gradient-accent" />
          {t.categoryGrid.title}
        </h2>
        <Link to="/categories" className="text-sm font-semibold text-primary hover:text-primary/80 flex items-center gap-1 transition-colors">
          {t.categoryGrid.viewAll} <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {categoryImages.map((cat, i) => (
          <Link key={cat.labelEn} to={`/catalog?category=${encodeURIComponent(cat.labelEn)}`}
            className="group relative overflow-hidden rounded-2xl aspect-[4/3] block shadow-card hover:shadow-premium transition-all duration-500 hover:-translate-y-1">
            <img src={cat.image} alt={t.categoryGrid.categories[i]?.label || cat.labelEn}
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-115" loading="lazy" />
            <div className={`absolute inset-0 bg-gradient-to-t ${cat.gradient} opacity-60 group-hover:opacity-70 transition-opacity duration-500`} />
            <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
            <div className={`absolute bottom-0 inset-x-0 p-3.5 flex items-end justify-between`}>
              <span className="text-sm md:text-base font-bold text-white drop-shadow-lg">
                {t.categoryGrid.categories[i]?.label || cat.labelEn}
              </span>
              <div className="h-7 w-7 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 transform translate-x-2 group-hover:translate-x-0">
                <ArrowRight className="h-3.5 w-3.5 text-white" />
              </div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
};

export default CategoryGrid;
