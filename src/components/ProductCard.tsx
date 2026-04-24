import { ShoppingCart, Star, Heart, Eye, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Link } from "react-router-dom";
import { useCart } from "@/contexts/CartContext";
import { useLanguage } from "@/i18n/LanguageContext";
import { useState } from "react";

export interface Product {
  id: string;
  name: string;
  price: number;
  original_price?: number | null;
  image_url?: string | null;
  images?: string[] | null;
  category_name?: string | null;
  category_name_ar?: string | null;
  store_name?: string | null;
  on_sale?: boolean | null;
  rating?: number | null;
  colors?: string[] | null;
  sizes?: string[] | null;
  description?: string | null;
  stock?: number | null;
}

const ProductCard = ({ product }: { product: Product }) => {
  const rating = product.rating || 0;
  const { addToCart } = useCart();
  const { t, dir } = useLanguage();
  const [isHovered, setIsHovered] = useState(false);
  const [isWished, setIsWished] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const image = product.image_url || product.images?.[0] || "/placeholder.svg";
  const discount = product.original_price
    ? Math.round(((product.original_price - product.price) / product.original_price) * 100)
    : null;

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    addToCart(product);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1500);
  };

  return (
    <div
      className="group relative overflow-hidden rounded-2xl bg-card border border-border transition-all duration-500 hover:shadow-premium hover:border-primary/20 hover:-translate-y-1.5"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <Link to={`/product/${product.id}`}>
        <div className="relative aspect-[4/5] overflow-hidden bg-secondary/20">
          <img src={image} alt={product.name} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110" loading="lazy" />
          
          {/* Top badges row */}
          <div className={`absolute top-2.5 ${dir === "rtl" ? "left-2.5" : "right-2.5"} flex flex-col gap-1.5`}>
            {product.on_sale && discount && discount > 0 && (
              <Badge className="gradient-accent text-accent-foreground border-0 text-[11px] font-bold shadow-lg px-2.5 py-1 rounded-lg">
                -{discount}%
              </Badge>
            )}
            {product.stock !== null && product.stock !== undefined && product.stock > 0 && product.stock <= 5 && (
              <Badge className="bg-destructive/90 text-destructive-foreground border-0 text-[10px] font-semibold px-2 py-0.5 rounded-lg">
                {dir === "rtl" ? `آخر ${product.stock}` : `${product.stock} left`}
              </Badge>
            )}
          </div>

          {/* Wishlist button - always visible on mobile, hover on desktop */}
          <button
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); setIsWished(!isWished); }}
            className={`absolute ${dir === "rtl" ? "right-2.5" : "left-2.5"} top-2.5 h-8 w-8 rounded-full flex items-center justify-center transition-all duration-300 ${
              isWished 
                ? 'bg-destructive text-white scale-110' 
                : 'bg-white/80 text-muted-foreground hover:bg-white hover:text-destructive md:opacity-0 md:group-hover:opacity-100'
            } backdrop-blur-sm shadow-sm`}
          >
            <Heart className={`h-3.5 w-3.5 ${isWished ? 'fill-current' : ''}`} />
          </button>

          {/* Hover overlay with actions */}
          <div className={`absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent transition-all duration-400 ${isHovered ? 'opacity-100' : 'opacity-0'}`}>
            <div className="absolute bottom-3 inset-x-3 flex gap-2">
              <Button
                size="sm"
                className={`flex-1 font-bold text-xs h-9 shadow-lg rounded-xl transition-all duration-300 ${
                  justAdded 
                    ? 'bg-success text-white hover:bg-success' 
                    : 'bg-white text-foreground hover:bg-white/90'
                }`}
                onClick={handleAddToCart}
              >
                {justAdded ? (
                  <><Check className="h-3.5 w-3.5 mr-1" /> {dir === "rtl" ? "تمت الإضافة" : "Ajouté"}</>
                ) : (
                  <><ShoppingCart className="h-3.5 w-3.5 mr-1" /> {t.product.addToCart}</>
                )}
              </Button>
              <Link to={`/product/${product.id}`} onClick={(e) => e.stopPropagation()}>
                <Button size="sm" variant="ghost" className="h-9 w-9 bg-white/20 backdrop-blur-sm hover:bg-white/40 rounded-xl p-0">
                  <Eye className="h-4 w-4 text-white" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </Link>
      
      <div className="p-3.5">
        {product.store_name && (
          <p className="text-[10px] text-primary font-semibold mb-1 tracking-wide uppercase truncate">
            {product.store_name}
          </p>
        )}
        <Link to={`/product/${product.id}`}>
          <h3 className="mb-1.5 text-sm font-semibold text-card-foreground line-clamp-2 hover:text-primary transition-colors leading-snug min-h-[2.5rem]">
            {product.name}
          </h3>
        </Link>
        <p className="text-[11px] text-muted-foreground mb-2 line-clamp-1">
          {product.category_name_ar || product.category_name || ""}
        </p>
        {rating > 0 && (
          <div className="flex items-center gap-1.5 mb-2">
            <div className="flex items-center gap-px">
              {[1, 2, 3, 4, 5].map((i) => (
                <Star key={i} className={`h-3 w-3 ${i <= rating ? "text-warning fill-warning" : "text-border"}`} />
              ))}
            </div>
            <span className="text-[10px] text-muted-foreground font-medium">({rating.toFixed(1)})</span>
          </div>
        )}
        <div className="flex items-end justify-between">
          <div className="flex items-end gap-1.5">
            <span className="text-lg font-extrabold text-foreground">{product.price.toFixed(2)}</span>
            <span className="text-[10px] text-muted-foreground mb-1">{t.product.currency}</span>
          </div>
          {product.original_price && (
            <span className="text-[11px] text-muted-foreground line-through mb-0.5">{product.original_price.toFixed(2)}</span>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProductCard;
