import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Bot, Search, Loader2, Save, ArrowRight, Image as ImageIcon, X, ChevronRight } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

interface ExtractedProduct {
  name: string;
  description?: string;
  price: number;
  original_price?: number | null;
  images?: string[];
  colors?: string[];
  sizes?: string[];
  category_suggestion?: string;
}

const AIProductAgent = () => {
  const { user, isAdmin, isSuperAdmin, isStaff } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [product, setProduct] = useState<ExtractedProduct | null>(null);
  const [sourceUrl, setSourceUrl] = useState("");
  const [stores, setStores] = useState<{ id: string; name: string }[]>([]);
  const [categories, setCategories] = useState<{ id: string; name: string; name_ar: string | null }[]>([]);
  const [selectedStore, setSelectedStore] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");

  useEffect(() => {
    if (!user || (!isAdmin && !isSuperAdmin && !isStaff)) {
      navigate("/");
      return;
    }
    // Load stores and categories
    Promise.all([
      supabase.from("stores").select("id, name").order("name"),
      supabase.from("categories").select("id, name, name_ar").order("name"),
    ]).then(([storesRes, catsRes]) => {
      if (storesRes.data) setStores(storesRes.data);
      if (catsRes.data) setCategories(catsRes.data as any);
      if (storesRes.data?.[0]) setSelectedStore(storesRes.data[0].id);
    });
  }, [user, isAdmin, isSuperAdmin, isStaff, navigate]);

  const handleScrape = async () => {
    if (!url.trim()) return;
    setLoading(true);
    setProduct(null);

    try {
      const { data, error } = await supabase.functions.invoke("scrape-product", {
        body: { url: url.trim() },
      });

      if (error) throw error;

      if (data?.success && data?.product) {
        setProduct(data.product);
        setSourceUrl(data.source_url || url);
        toast({ title: "تم استخراج البيانات بنجاح ✅", description: `تم العثور على: ${data.product.name}` });
      } else {
        toast({ title: "خطأ", description: data?.error || "فشل في استخراج البيانات", variant: "destructive" });
      }
    } catch (e: any) {
      console.error(e);
      toast({ title: "خطأ", description: e.message || "فشل في الاتصال", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!product || !selectedStore) {
      toast({ title: "خطأ", description: "يرجى اختيار متجر", variant: "destructive" });
      return;
    }
    setSaving(true);

    try {
      const insertData: any = {
        name: product.name,
        description: product.description || null,
        price: product.price,
        original_price: product.original_price || null,
        on_sale: !!(product.original_price && product.original_price > product.price),
        store_id: selectedStore,
        category_id: selectedCategory || null,
        image_url: product.images?.[0] || null,
        images: product.images || [],
        colors: product.colors || [],
        sizes: product.sizes || [],
        status: "active",
        stock: 0,
      };

      const { error } = await supabase.from("products").insert(insertData);
      if (error) throw error;

      toast({ title: "تم حفظ المنتج بنجاح ✅", description: product.name });
      setProduct(null);
      setUrl("");
    } catch (e: any) {
      console.error(e);
      toast({ title: "خطأ في الحفظ", description: e.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const updateField = (field: keyof ExtractedProduct, value: any) => {
    if (!product) return;
    setProduct({ ...product, [field]: value });
  };

  const removeImage = (idx: number) => {
    if (!product?.images) return;
    setProduct({ ...product, images: product.images.filter((_, i) => i !== idx) });
  };

  return (
    <div className="min-h-screen bg-background" dir="rtl">
      <Navbar />
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Header */}
        <div className="flex items-center gap-3 mb-8">
          <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center">
            <Bot className="h-7 w-7 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-display font-bold text-foreground">وكيل استيراد المنتجات</h1>
            <p className="text-sm text-muted-foreground">أدخل رابط منتج من أي موقع وسيقوم الذكاء الاصطناعي باستخراج البيانات تلقائياً</p>
          </div>
        </div>

        {/* URL Input */}
        <Card className="p-6 mb-6 border-border">
          <div className="flex gap-3">
            <Input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://www.example.com/product/..."
              className="flex-1 text-left"
              dir="ltr"
              onKeyDown={(e) => e.key === "Enter" && handleScrape()}
            />
            <Button onClick={handleScrape} disabled={loading || !url.trim()} className="min-w-[140px]">
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  جاري التحليل...
                </>
              ) : (
                <>
                  <Search className="h-4 w-4" />
                  استخراج البيانات
                </>
              )}
            </Button>
          </div>
          {loading && (
            <div className="mt-4 p-4 rounded-lg bg-primary/5 border border-primary/20">
              <div className="flex items-center gap-3">
                <Loader2 className="h-5 w-5 animate-spin text-primary" />
                <div>
                  <p className="text-sm font-medium text-foreground">الوكيل الذكي يعمل...</p>
                  <p className="text-xs text-muted-foreground">كشط الموقع → تحليل المحتوى → استخراج البيانات</p>
                </div>
              </div>
            </div>
          )}
        </Card>

        {/* Extracted Product Preview */}
        {product && (
          <Card className="p-6 border-border">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                <ChevronRight className="h-5 w-5 text-primary" />
                بيانات المنتج المستخرجة
              </h2>
              <span className="text-xs text-muted-foreground bg-secondary px-3 py-1 rounded-full" dir="ltr">
                {sourceUrl}
              </span>
            </div>

            <div className="space-y-5">
              {/* Images */}
              {product.images && product.images.length > 0 && (
                <div>
                  <label className="text-sm font-medium text-foreground mb-2 block flex items-center gap-1">
                    <ImageIcon className="h-4 w-4" /> صور المنتج ({product.images.length})
                  </label>
                  <div className="flex gap-3 flex-wrap">
                    {product.images.map((img, i) => (
                      <div key={i} className="relative group">
                        <img
                          src={img}
                          alt={`صورة ${i + 1}`}
                          className="w-24 h-24 rounded-lg object-cover border border-border"
                          onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
                        />
                        <button
                          onClick={() => removeImage(i)}
                          className="absolute -top-2 -left-2 h-5 w-5 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Name */}
              <div>
                <label className="text-sm font-medium text-foreground mb-1 block">اسم المنتج</label>
                <Input value={product.name} onChange={(e) => updateField("name", e.target.value)} />
              </div>

              {/* Description */}
              <div>
                <label className="text-sm font-medium text-foreground mb-1 block">الوصف</label>
                <textarea
                  value={product.description || ""}
                  onChange={(e) => updateField("description", e.target.value)}
                  className="w-full min-h-[80px] rounded-md border border-input bg-background px-3 py-2 text-sm resize-y"
                />
              </div>

              {/* Price Row */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-foreground mb-1 block">السعر الحالي (درهم)</label>
                  <Input
                    type="number"
                    value={product.price}
                    onChange={(e) => updateField("price", parseFloat(e.target.value) || 0)}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground mb-1 block">السعر الأصلي (درهم)</label>
                  <Input
                    type="number"
                    value={product.original_price || ""}
                    onChange={(e) => updateField("original_price", parseFloat(e.target.value) || null)}
                    placeholder="اختياري"
                  />
                </div>
              </div>

              {/* Store & Category */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-foreground mb-1 block">المتجر *</label>
                  <select
                    value={selectedStore}
                    onChange={(e) => setSelectedStore(e.target.value)}
                    className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
                  >
                    <option value="">اختر متجر</option>
                    {stores.map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground mb-1 block">
                    الفئة {product.category_suggestion && <span className="text-xs text-muted-foreground">(اقتراح: {product.category_suggestion})</span>}
                  </label>
                  <select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
                  >
                    <option value="">اختر فئة</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name_ar || c.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Colors & Sizes */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-foreground mb-1 block">الألوان</label>
                  <Input
                    value={product.colors?.join(", ") || ""}
                    onChange={(e) => updateField("colors", e.target.value.split(",").map((s) => s.trim()).filter(Boolean))}
                    placeholder="أحمر, أزرق, أخضر"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground mb-1 block">المقاسات</label>
                  <Input
                    value={product.sizes?.join(", ") || ""}
                    onChange={(e) => updateField("sizes", e.target.value.split(",").map((s) => s.trim()).filter(Boolean))}
                    placeholder="S, M, L, XL"
                  />
                </div>
              </div>

              {/* Save Button */}
              <div className="flex justify-end pt-4 border-t border-border">
                <Button onClick={handleSave} disabled={saving} className="min-w-[180px]" size="lg">
                  {saving ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      جاري الحفظ...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4" />
                      حفظ المنتج في الموقع
                    </>
                  )}
                </Button>
              </div>
            </div>
          </Card>
        )}
      </div>
      <Footer />
    </div>
  );
};

export default AIProductAgent;
