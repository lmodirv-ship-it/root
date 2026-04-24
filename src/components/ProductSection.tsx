import { Link } from "react-router-dom";
import { ArrowRight, LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import ProductCard from "@/components/ProductCard";
import { Product } from "@/components/ProductCard";
import { useLanguage } from "@/i18n/LanguageContext";

interface ProductSectionProps {
  title: string;
  icon: LucideIcon;
  products: Product[];
  link?: string;
  linkLabel?: string;
  columns?: number;
}

const ProductSection = ({ title, icon: Icon, products, link = "/catalog", linkLabel, columns = 4 }: ProductSectionProps) => {
  const { t, dir } = useLanguage();
  const label = linkLabel || t.productSection.viewAll;

  return (
    <section dir={dir}>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg md:text-xl font-bold text-foreground flex items-center gap-2">
          <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
            <Icon className="h-4 w-4 text-primary" />
          </div>
          {title}
        </h2>
        <Link to={link}>
          <Button variant="ghost" className="text-primary font-semibold text-sm gap-1 hover:bg-primary/5">
            {label} <ArrowRight className="h-3 w-3" />
          </Button>
        </Link>
      </div>
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        {products.map((p) => <ProductCard key={p.id} product={p} />)}
      </div>
    </section>
  );
};

export default ProductSection;
