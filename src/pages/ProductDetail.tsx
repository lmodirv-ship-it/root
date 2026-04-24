import { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { ShoppingCart, Star, Truck, Shield, RotateCcw, Minus, Plus, Loader2, Heart, Share2, Check, ChevronLeft, ChevronRight, Package, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ProductCard from "@/components/ProductCard";
import SEO from "@/components/SEO";
import { useProductById, useProducts } from "@/hooks/useProducts";
import { useCart } from "@/contexts/CartContext";
import { useLanguage } from "@/i18n/LanguageContext";

const ProductDetail = () => {
  const { id } = useParams();
  const { product, loading } = useProductById(id);
  const { addToCart } = useCart();
  const { t, dir } = useLanguage();
  const [selectedColor, setSelectedColor] = useState<string | undefined>();
  const [selectedSize, setSelectedSize] = useState<string | undefined>();
  const [quantity, setQuantity] = useState(1);
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [isWished, setIsWished] = useState(false);
  const [justAdded, setJustAdded] = useState(false);

  const { products: related } = useProducts({ category: product?.category_id || undefined, limit: 8 });
  const filteredRelated = related.filter((p) => p.id !== product?.id).slice(0, 6);

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col bg-background"><Navbar />
        <div className="flex-1 flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
        <Footer />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="flex min-h-screen flex-col bg-background" dir={dir}><Navbar />
        <div className="container flex-1 py-16 text-center">
          <h1 className="text-2xl font-bold text-foreground mb-4">{t.productDetail.notFound}</h1>
          <Link to="/catalog"><Button className="rounded-xl">{t.productDetail.backToCatalog}</Button></Link>
        </div>
        <Footer />
      </div>
    );
  }

  const rating = product.rating || 0;
  const allImages = [product.image_url, ...(product.images || [])].filter(Boolean) as string[];
  if (allImages.length === 0) allImages.push("/placeholder.svg");
  const currentImage = allImages[selectedImageIdx] || allImages[0];
  const discount = product.original_price ? Math.round(((product.original_price - product.price) / product.original_price) * 100) : null;

  const handleAdd = () => {
    addToCart(product, quantity, selectedColor, selectedSize);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 2000);
  };

  const prevImage = () => setSelectedImageIdx(i => i > 0 ? i - 1 : allImages.length - 1);
  const nextImage = () => setSelectedImageIdx(i => i < allImages.length - 1 ? i + 1 : 0);

  const productJsonLd = {
    "@context": "https://schema.org/",
    "@type": "Product",
    name: product.name,
    description: product.description || product.name,
    image: allImages,
    sku: product.id,
    brand: product.store_name ? { "@type": "Brand", name: product.store_name } : undefined,
    aggregateRating: rating > 0 ? {
      "@type": "AggregateRating",
      ratingValue: rating,
      reviewCount: Math.max(1, Math.round(rating * 10)),
    } : undefined,
    offers: {
      "@type": "Offer",
      url: typeof window !== "undefined" ? window.location.href : undefined,
      priceCurrency: "USD",
      price: product.price,
      availability: (product.stock ?? 1) > 0
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
    },
  };

  const seoDesc = product.description
    ? product.description.replace(/\s+/g, " ").trim()
    : `${product.name}${product.store_name ? " - " + product.store_name : ""} - ${product.price} USD`;

  return (
    <div className="flex min-h-screen flex-col bg-background" dir={dir}>
      <SEO
        title={product.name}
        description={seoDesc}
        image={allImages[0]}
        type="product"
        canonical={`/product/${product.id}`}
        jsonLd={productJsonLd}
      />
      <Navbar />
      <div className="container flex-1 py-6">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-sm text-muted-foreground mb-6">
          <Link to="/" className="hover:text-primary transition-colors">{t.productDetail.home}</Link>
          <span className="text-border">/</span>
          <Link to="/catalog" className="hover:text-primary transition-colors">{t.productDetail.catalog}</Link>
          {product.category_name_ar && (
            <>
              <span className="text-border">/</span>
              <Link to={`/catalog?category=${product.category_id}`} className="hover:text-primary transition-colors">{product.category_name_ar}</Link>
            </>
          )}
          <span className="text-border">/</span>
          <span className="text-foreground font-medium truncate max-w-[200px]">{product.name}</span>
        </div>

        <div className="grid gap-8 lg:grid-cols-[1fr_1fr] xl:gap-12">
          {/* Image Gallery */}
          <div className="space-y-3">
            <div className="relative rounded-2xl overflow-hidden border border-border bg-card aspect-square group">
              <img src={currentImage} alt={product.name} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
              
              {discount && (
                <Badge className={`absolute ${dir === "rtl" ? "left-4" : "right-4"} top-4 gradient-accent text-accent-foreground border-0 text-sm font-bold px-3 py-1.5 rounded-xl shadow-lg`}>
                  -{discount}%
                </Badge>
              )}

              {allImages.length > 1 && (
                <>
                  <button onClick={prevImage} className={`absolute ${dir === "rtl" ? "right-3" : "left-3"} top-1/2 -translate-y-1/2 h-10 w-10 rounded-full bg-white/80 backdrop-blur-sm shadow-md flex items-center justify-center hover:bg-white transition-all opacity-0 group-hover:opacity-100`}>
                    <ChevronLeft className="h-5 w-5 text-foreground" />
                  </button>
                  <button onClick={nextImage} className={`absolute ${dir === "rtl" ? "left-3" : "right-3"} top-1/2 -translate-y-1/2 h-10 w-10 rounded-full bg-white/80 backdrop-blur-sm shadow-md flex items-center justify-center hover:bg-white transition-all opacity-0 group-hover:opacity-100`}>
                    <ChevronRight className="h-5 w-5 text-foreground" />
                  </button>
                </>
              )}

              {/* Image counter */}
              {allImages.length > 1 && (
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 bg-black/50 backdrop-blur-sm text-white text-xs px-3 py-1 rounded-full">
                  {selectedImageIdx + 1} / {allImages.length}
                </div>
              )}
            </div>

            {/* Thumbnails */}
            {allImages.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {allImages.map((img, i) => (
                  <button
                    key={i}
                    onClick={() => setSelectedImageIdx(i)}
                    className={`shrink-0 h-16 w-16 rounded-xl overflow-hidden border-2 transition-all ${
                      i === selectedImageIdx ? 'border-primary shadow-blue' : 'border-border hover:border-primary/40 opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img src={img} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Info */}
          <div className="space-y-5">
            {/* Store name */}
            {product.store_name && (
              <p className="text-xs text-primary font-semibold uppercase tracking-wider">{product.store_name}</p>
            )}

            <h1 className="text-2xl lg:text-3xl font-bold font-display text-foreground leading-tight">{product.name}</h1>

            {/* Rating + reviews */}
            {rating > 0 && (
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1 bg-warning/10 px-3 py-1.5 rounded-xl">
                  <Star className="h-4 w-4 text-warning fill-warning" />
                  <span className="text-sm font-bold text-foreground">{rating.toFixed(1)}</span>
                </div>
                <span className="text-sm text-muted-foreground">{dir === "rtl" ? "تقييم العملاء" : "Avis clients"}</span>
              </div>
            )}

            {/* Price */}
            <div className="bg-card border border-border rounded-2xl p-4">
              <div className="flex items-center gap-3 flex-wrap">
                <span className="text-3xl lg:text-4xl font-extrabold text-foreground">{product.price.toFixed(2)}</span>
                <span className="text-lg text-muted-foreground font-medium">{t.product.currency}</span>
                {product.original_price && (
                  <>
                    <span className="text-lg text-muted-foreground line-through">{product.original_price.toFixed(2)} {t.product.currency}</span>
                    <Badge className="bg-destructive/10 text-destructive border-destructive/20 text-sm font-bold px-3 rounded-lg">
                      {dir === "rtl" ? `وفر ${discount}%` : `-${discount}%`}
                    </Badge>
                  </>
                )}
              </div>
              <p className="text-xs text-success font-medium mt-2 flex items-center gap-1">
                <Truck className="h-3.5 w-3.5" />
                {dir === "rtl" ? "شحن مجاني للطلبات فوق 200 د.م" : "Livraison gratuite dès 200 DH"}
              </p>
            </div>

            {/* Description */}
            {product.description && (
              <p className="text-sm text-muted-foreground leading-relaxed">{product.description}</p>
            )}

            {/* Colors */}
            {product.colors && product.colors.length > 0 && (
              <div>
                <p className="text-sm font-semibold text-foreground mb-2.5">{t.productDetail.color}: <span className="text-primary">{selectedColor || t.productDetail.choose}</span></p>
                <div className="flex flex-wrap gap-2">
                  {product.colors.map((c) => (
                    <button key={c} onClick={() => setSelectedColor(c)}
                      className={`rounded-xl border-2 px-4 py-2 text-xs font-semibold transition-all ${
                        selectedColor === c 
                          ? "border-primary bg-primary/10 text-primary shadow-sm" 
                          : "border-border text-muted-foreground hover:border-primary/50 hover:bg-secondary/50"
                      }`}>{c}</button>
                  ))}
                </div>
              </div>
            )}

            {/* Sizes */}
            {product.sizes && product.sizes.length > 0 && (
              <div>
                <p className="text-sm font-semibold text-foreground mb-2.5">{t.productDetail.size}: <span className="text-primary">{selectedSize || t.productDetail.choose}</span></p>
                <div className="flex flex-wrap gap-2">
                  {product.sizes.map((s) => (
                    <button key={s} onClick={() => setSelectedSize(s)}
                      className={`rounded-xl border-2 min-w-[44px] h-11 px-4 text-xs font-semibold transition-all ${
                        selectedSize === s 
                          ? "border-primary bg-primary/10 text-primary shadow-sm" 
                          : "border-border text-muted-foreground hover:border-primary/50 hover:bg-secondary/50"
                      }`}>{s}</button>
                  ))}
                </div>
              </div>
            )}

            {/* Quantity + Add to cart */}
            <div className="flex items-center gap-3 pt-2">
              <div className="flex items-center border-2 border-border rounded-xl overflow-hidden">
                <Button variant="ghost" size="icon" className="h-11 w-11 rounded-none hover:bg-secondary" onClick={() => setQuantity(Math.max(1, quantity - 1))}><Minus className="h-4 w-4" /></Button>
                <span className="w-12 text-center text-sm font-bold text-foreground border-x-2 border-border h-11 flex items-center justify-center">{quantity}</span>
                <Button variant="ghost" size="icon" className="h-11 w-11 rounded-none hover:bg-secondary" onClick={() => setQuantity(quantity + 1)}><Plus className="h-4 w-4" /></Button>
              </div>
              <Button 
                className={`flex-1 h-12 font-bold text-sm rounded-xl shadow-lg transition-all duration-300 ${
                  justAdded 
                    ? 'bg-success hover:bg-success text-white' 
                    : 'gradient-blue text-primary-foreground hover:opacity-90 shadow-blue'
                }`}
                onClick={handleAdd}
              >
                {justAdded ? (
                  <><Check className="h-5 w-5 mr-2" /> {dir === "rtl" ? "تمت الإضافة!" : "Ajouté !"}</>
                ) : (
                  <><ShoppingCart className="h-5 w-5 mr-2" /> {t.productDetail.addToCart}</>
                )}
              </Button>
            </div>

            {/* Wishlist + Share */}
            <div className="flex gap-2">
              <Button 
                variant="outline" 
                className={`flex-1 h-10 rounded-xl gap-2 text-sm ${isWished ? 'border-destructive text-destructive' : ''}`}
                onClick={() => setIsWished(!isWished)}
              >
                <Heart className={`h-4 w-4 ${isWished ? 'fill-current' : ''}`} />
                {dir === "rtl" ? (isWished ? "في المفضلة" : "أضف للمفضلة") : (isWished ? "Favori" : "Ajouter aux favoris")}
              </Button>
              <Button variant="outline" className="h-10 rounded-xl gap-2 text-sm" onClick={() => navigator.share?.({ url: window.location.href, title: product.name })}>
                <Share2 className="h-4 w-4" />
                {dir === "rtl" ? "مشاركة" : "Partager"}
              </Button>
            </div>

            {/* Trust badges */}
            <div className="grid grid-cols-3 gap-3 pt-4 border-t border-border">
              {[
                { icon: Truck, text: t.productDetail.freeShipping, color: "text-primary bg-primary/10" },
                { icon: Shield, text: t.productDetail.warranty, color: "text-success bg-success/10" },
                { icon: RotateCcw, text: t.productDetail.returns, color: "text-accent bg-accent/10" },
              ].map((f) => (
                <div key={f.text} className="flex flex-col items-center gap-2 text-center bg-card border border-border rounded-xl p-3">
                  <div className={`h-9 w-9 rounded-lg ${f.color} flex items-center justify-center`}>
                    <f.icon className="h-4 w-4" />
                  </div>
                  <span className="text-[10px] text-muted-foreground font-medium leading-tight">{f.text}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Product Tabs */}
        <div className="mt-12">
          <Tabs defaultValue="description" className="w-full">
            <TabsList className="w-full max-w-md bg-card border border-border rounded-xl h-11">
              <TabsTrigger value="description" className="flex-1 rounded-lg text-sm font-semibold">
                {dir === "rtl" ? "الوصف" : "Description"}
              </TabsTrigger>
              <TabsTrigger value="specs" className="flex-1 rounded-lg text-sm font-semibold">
                {dir === "rtl" ? "المواصفات" : "Spécifications"}
              </TabsTrigger>
              <TabsTrigger value="shipping" className="flex-1 rounded-lg text-sm font-semibold">
                {dir === "rtl" ? "الشحن" : "Livraison"}
              </TabsTrigger>
            </TabsList>
            <TabsContent value="description" className="mt-4 bg-card border border-border rounded-2xl p-6">
              <p className="text-sm text-muted-foreground leading-relaxed">
                {product.description || (dir === "rtl" ? "لا يوجد وصف متاح لهذا المنتج." : "Aucune description disponible.")}
              </p>
            </TabsContent>
            <TabsContent value="specs" className="mt-4 bg-card border border-border rounded-2xl p-6">
              <div className="space-y-3">
                {product.category_name_ar && (
                  <div className="flex justify-between py-2 border-b border-border">
                    <span className="text-sm font-medium text-muted-foreground">{dir === "rtl" ? "الفئة" : "Catégorie"}</span>
                    <span className="text-sm font-semibold text-foreground">{product.category_name_ar}</span>
                  </div>
                )}
                {product.store_name && (
                  <div className="flex justify-between py-2 border-b border-border">
                    <span className="text-sm font-medium text-muted-foreground">{dir === "rtl" ? "المتجر" : "Boutique"}</span>
                    <span className="text-sm font-semibold text-foreground">{product.store_name}</span>
                  </div>
                )}
                {product.colors && product.colors.length > 0 && (
                  <div className="flex justify-between py-2 border-b border-border">
                    <span className="text-sm font-medium text-muted-foreground">{dir === "rtl" ? "الألوان" : "Couleurs"}</span>
                    <span className="text-sm font-semibold text-foreground">{product.colors.join(", ")}</span>
                  </div>
                )}
                {product.sizes && product.sizes.length > 0 && (
                  <div className="flex justify-between py-2">
                    <span className="text-sm font-medium text-muted-foreground">{dir === "rtl" ? "المقاسات" : "Tailles"}</span>
                    <span className="text-sm font-semibold text-foreground">{product.sizes.join(", ")}</span>
                  </div>
                )}
              </div>
            </TabsContent>
            <TabsContent value="shipping" className="mt-4 bg-card border border-border rounded-2xl p-6">
              <div className="space-y-4">
                {[
                  { icon: Truck, title: dir === "rtl" ? "توصيل سريع" : "Livraison rapide", desc: dir === "rtl" ? "التوصيل خلال 2-5 أيام عمل" : "Livraison sous 2-5 jours ouvrables" },
                  { icon: Package, title: dir === "rtl" ? "شحن مجاني" : "Livraison gratuite", desc: dir === "rtl" ? "للطلبات فوق 200 د.م" : "Pour les commandes de plus de 200 DH" },
                  { icon: RotateCcw, title: dir === "rtl" ? "إرجاع مجاني" : "Retour gratuit", desc: dir === "rtl" ? "خلال 30 يوم من الاستلام" : "Sous 30 jours après réception" },
                ].map((item) => (
                  <div key={item.title} className="flex items-start gap-3">
                    <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                      <item.icon className="h-4 w-4 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-foreground">{item.title}</p>
                      <p className="text-xs text-muted-foreground">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </TabsContent>
          </Tabs>
        </div>

        {/* Related Products */}
        {filteredRelated.length > 0 && (
          <section className="mt-12">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-xl font-bold font-display text-foreground flex items-center gap-2">
                <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Zap className="h-4 w-4 text-primary" />
                </div>
                {t.productDetail.relatedProducts}
              </h2>
              <Link to={`/catalog?category=${product.category_id}`}>
                <Button variant="ghost" className="text-primary text-sm font-semibold hover:bg-primary/5 rounded-xl">
                  {dir === "rtl" ? "عرض الكل" : "Voir tout"}
                </Button>
              </Link>
            </div>
            <div className="grid gap-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
              {filteredRelated.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          </section>
        )}
      </div>
      <Footer />
    </div>
  );
};

export default ProductDetail;
