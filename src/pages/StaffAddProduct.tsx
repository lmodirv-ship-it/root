import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Upload, X, Plus, Video, Image as ImageIcon, Save, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import DashboardAIAssistant from "@/components/DashboardAIAssistant";
import AutoImportProducts from "@/components/AutoImportProducts";
import { supabase } from "@/integrations/supabase/client";

const StaffAddProduct = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [originalPrice, setOriginalPrice] = useState("");
  const [stock, setStock] = useState("0");
  const [categoryId, setCategoryId] = useState("");
  const [storeId, setStoreId] = useState("");
  const [categories, setCategories] = useState<any[]>([]);
  const [stores, setStores] = useState<any[]>([]);
  const [images, setImages] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreview, setVideoPreview] = useState<string>("");
  const [saving, setSaving] = useState(false);
  const [sizes, setSizes] = useState("");
  const [colors, setColors] = useState("");

  useEffect(() => {
    const load = async () => {
      const [catRes, storeRes] = await Promise.all([
        supabase.from("categories").select("*").order("name"),
        supabase.from("stores").select("id, name").order("name"),
      ]);
      setCategories(catRes.data || []);
      setStores(storeRes.data || []);
      if (storeRes.data?.length === 1) setStoreId(storeRes.data[0].id);
    };
    load();
  }, []);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (images.length + files.length > 10) {
      toast({ title: "الحد الأقصى 10 صور", variant: "destructive" });
      return;
    }
    const newImages = [...images, ...files];
    setImages(newImages);
    const newPreviews = files.map(f => URL.createObjectURL(f));
    setImagePreviews(prev => [...prev, ...newPreviews]);
  };

  const removeImage = (idx: number) => {
    URL.revokeObjectURL(imagePreviews[idx]);
    setImages(prev => prev.filter((_, i) => i !== idx));
    setImagePreviews(prev => prev.filter((_, i) => i !== idx));
  };

  const handleVideoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 50 * 1024 * 1024) {
      toast({ title: "حجم الفيديو كبير جداً (الحد 50MB)", variant: "destructive" });
      return;
    }
    setVideoFile(file);
    setVideoPreview(URL.createObjectURL(file));
  };

  const getCategorySlug = (catId: string) => {
    const cat = categories.find(c => c.id === catId);
    if (!cat) return "uncategorized";
    const name = (cat.name || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
    return name || catId.slice(0, 8);
  };

  const uploadFile = async (file: File, folder: string) => {
    const categoryFolder = getCategorySlug(categoryId);
    const ext = file.name.split(".").pop();
    const path = `${categoryFolder}/${folder}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
    const { error } = await supabase.storage.from("product-media").upload(path, file);
    if (error) throw error;
    const { data } = supabase.storage.from("product-media").getPublicUrl(path);
    return data.publicUrl;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast({ title: "اسم المنتج مطلوب", variant: "destructive" });
      return;
    }
    if (!price) {
      toast({ title: "سعر المنتج مطلوب", variant: "destructive" });
      return;
    }
    if (images.length === 0) {
      toast({ title: "أضف صورة واحدة على الأقل", variant: "destructive" });
      return;
    }
    if (!categoryId) {
      toast({ title: "اختر القسم / الفئة", variant: "destructive" });
      return;
    }
    const finalStoreId = storeId || stores[0]?.id;
    if (!finalStoreId) {
      toast({ title: "اختر المتجر", variant: "destructive" });
      return;
    }

    setSaving(true);
    try {
      // Upload images
      const imageUrls: string[] = [];
      for (const img of images) {
        const url = await uploadFile(img, "images");
        imageUrls.push(url);
      }

      // Upload video if exists
      let videoUrl: string | null = null;
      if (videoFile) {
        videoUrl = await uploadFile(videoFile, "videos");
      }

      const sizesArr = sizes.trim() ? sizes.split(",").map(s => s.trim()).filter(Boolean) : [];
      const colorsArr = colors.trim() ? colors.split(",").map(s => s.trim()).filter(Boolean) : [];

      const { error } = await supabase.from("products").insert({
        name: name.trim() || "منتج بدون اسم",
        description: description.trim() || null,
        price: price ? parseFloat(price) : 0,
        original_price: originalPrice ? parseFloat(originalPrice) : null,
        stock: parseInt(stock) || 0,
        category_id: categoryId || null,
        store_id: finalStoreId,
        image_url: imageUrls.length > 0 ? imageUrls[0] : null,
        images: imageUrls.length > 0 ? imageUrls : null,
        sizes: sizesArr.length > 0 ? sizesArr : null,
        colors: colorsArr.length > 0 ? colorsArr : null,
        status: "active",
      });

      if (error) throw error;

      toast({ title: "تمت إضافة المنتج بنجاح! ✅" });
      navigate("/staff");
    } catch (err: any) {
      toast({ title: "خطأ في الإضافة", description: err.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div dir="rtl" className="min-h-screen bg-background">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-card border-b border-border px-4 py-3 flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate("/staff")}>
          <ArrowRight className="h-5 w-5" />
        </Button>
        <h1 className="text-lg font-bold text-foreground">إضافة منتج جديد</h1>
      </div>

      <form onSubmit={handleSubmit} className="max-w-2xl mx-auto p-4 sm:p-6 space-y-6">
        {/* Images Section */}
        <div className="space-y-3">
          <Label className="text-base font-semibold flex items-center gap-2">
            <ImageIcon className="h-4 w-4 text-primary" />
            صور المنتج <span className="text-xs text-muted-foreground">(حتى 10 صور)</span>
          </Label>
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
            {imagePreviews.map((src, idx) => (
              <div key={idx} className="relative aspect-square rounded-xl overflow-hidden border-2 border-border group">
                <img src={src} alt="" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => removeImage(idx)}
                  className="absolute top-1 left-1 h-6 w-6 bg-destructive text-destructive-foreground rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <X className="h-3 w-3" />
                </button>
                {idx === 0 && (
                  <span className="absolute bottom-1 right-1 text-[10px] bg-primary text-primary-foreground px-1.5 py-0.5 rounded-full">رئيسية</span>
                )}
              </div>
            ))}
            {images.length < 10 && (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="aspect-square rounded-xl border-2 border-dashed border-primary/30 flex flex-col items-center justify-center gap-1 text-primary hover:border-primary hover:bg-primary/5 transition-colors"
              >
                <Plus className="h-6 w-6" />
                <span className="text-xs">إضافة</span>
              </button>
            )}
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={handleImageSelect}
          />
        </div>

        {/* Video Section */}
        <div className="space-y-3">
          <Label className="text-base font-semibold flex items-center gap-2">
            <Video className="h-4 w-4 text-primary" />
            فيديو المنتج <span className="text-xs text-muted-foreground">(اختياري)</span>
          </Label>
          {videoPreview ? (
            <div className="relative rounded-xl overflow-hidden border-2 border-border">
              <video src={videoPreview} controls className="w-full max-h-48 object-contain bg-black" />
              <button
                type="button"
                onClick={() => { setVideoFile(null); setVideoPreview(""); }}
                className="absolute top-2 left-2 h-7 w-7 bg-destructive text-destructive-foreground rounded-full flex items-center justify-center"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => videoInputRef.current?.click()}
              className="w-full py-8 rounded-xl border-2 border-dashed border-primary/30 flex flex-col items-center gap-2 text-primary hover:border-primary hover:bg-primary/5 transition-colors"
            >
              <Upload className="h-8 w-8" />
              <span className="text-sm">اضغط لتحميل فيديو</span>
              <span className="text-xs text-muted-foreground">حد أقصى 50MB</span>
            </button>
          )}
          <input
            ref={videoInputRef}
            type="file"
            accept="video/*"
            className="hidden"
            onChange={handleVideoSelect}
          />
        </div>

        {/* Product Info */}
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">اسم المنتج *</Label>
            <Input id="name" value={name} onChange={e => setName(e.target.value)} placeholder="مثال: هاتف Samsung Galaxy S24" />
          </div>

          {/* Category & Store - Prominent position */}
          <div className="grid grid-cols-2 gap-4 p-4 rounded-xl border-2 border-primary/20 bg-primary/5">
            <div className="space-y-2">
              <Label htmlFor="category" className="font-semibold text-primary">القسم / الفئة *</Label>
              <Select value={categoryId} onValueChange={setCategoryId}>
                <SelectTrigger className="border-primary/30">
                  <SelectValue placeholder="اختر القسم" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map(c => (
                    <SelectItem key={c.id} value={c.id}>{c.name_ar || c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="store" className="font-semibold text-primary">المتجر *</Label>
              <Select value={storeId} onValueChange={setStoreId}>
                <SelectTrigger className="border-primary/30">
                  <SelectValue placeholder="اختر المتجر" />
                </SelectTrigger>
                <SelectContent>
                  {stores.map(s => (
                    <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">وصف المنتج</Label>
            <Textarea id="description" value={description} onChange={e => setDescription(e.target.value)} placeholder="اكتب وصفاً تفصيلياً للمنتج..." rows={4} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="price">السعر *</Label>
              <Input id="price" type="number" step="0.01" min="0" value={price} onChange={e => setPrice(e.target.value)} placeholder="0.00" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="originalPrice">السعر الأصلي (اختياري)</Label>
              <Input id="originalPrice" type="number" step="0.01" min="0" value={originalPrice} onChange={e => setOriginalPrice(e.target.value)} placeholder="0.00" />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="stock">الكمية المتوفرة</Label>
            <Input id="stock" type="number" min="0" value={stock} onChange={e => setStock(e.target.value)} placeholder="0" />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="sizes">المقاسات <span className="text-xs text-muted-foreground">(مفصولة بفاصلة)</span></Label>
              <Input id="sizes" value={sizes} onChange={e => setSizes(e.target.value)} placeholder="S, M, L, XL" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="colors">الألوان <span className="text-xs text-muted-foreground">(مفصولة بفاصلة)</span></Label>
              <Input id="colors" value={colors} onChange={e => setColors(e.target.value)} placeholder="أحمر, أزرق, أسود" />
            </div>
          </div>
        </div>

        {/* Submit */}
        <Button type="submit" className="w-full h-12 text-base font-bold" disabled={saving}>
          {saving ? (
            <span className="flex items-center gap-2"><Loader2 className="h-5 w-5 animate-spin" /> جاري الحفظ...</span>
          ) : (
            <span className="flex items-center gap-2"><Save className="h-5 w-5" /> حفظ المنتج</span>
          )}
        </Button>
      </form>

      {/* Auto Import Section */}
      <div className="max-w-2xl mx-auto p-4 sm:p-6">
        <AutoImportProducts storeId={storeId} categoryId={categoryId} />
      </div>

      <DashboardAIAssistant context="staff" />
    </div>
  );
};

export default StaffAddProduct;
