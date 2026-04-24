import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Wrench, Mail, Lock, User, Phone, MapPin } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, SelectGroup, SelectLabel } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";

type BusinessCategory = {
  id: string;
  name_ar: string;
  name_en: string;
  parent_id: string | null;
  icon: string | null;
  type_mode: string;
};

const ServiceProviderRegister = () => {
  const [form, setForm] = useState({
    fullName: "", email: "", password: "", phone: "", city: "",
    serviceTitle: "", serviceDescription: "", categoryId: "", priceType: "negotiable", price: ""
  });
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState<BusinessCategory[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    supabase.from("business_categories").select("*")
      .eq("is_active", true).in("type_mode", ["services", "both"])
      .order("sort_order", { ascending: true })
      .then(({ data }) => setCategories(data || []));
  }, []);

  const parents = categories.filter(c => !c.parent_id);
  const getChildren = (pid: string) => categories.filter(c => c.parent_id === pid);
  const update = (field: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm(prev => ({ ...prev, [field]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.password.length < 6) {
      toast({ title: "كلمة المرور يجب أن تكون 6 أحرف على الأقل", variant: "destructive" });
      return;
    }
    if (!form.categoryId) {
      toast({ title: "يرجى اختيار تصنيف الخدمة", variant: "destructive" });
      return;
    }

    setLoading(true);
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: form.email,
      password: form.password,
      options: { data: { full_name: form.fullName } }
    });

    if (authError) {
      toast({ title: "خطأ في التسجيل", description: authError.message, variant: "destructive" });
      setLoading(false);
      return;
    }

    if (authData.user) {
      // Add service_provider role
      await supabase.from("user_roles").insert({ user_id: authData.user.id, role: "service_provider" as any });

      // Update profile
      await supabase.from("profiles").update({ phone: form.phone, city: form.city }).eq("user_id", authData.user.id);

      // Create first service
      await supabase.from("services" as any).insert({
        provider_id: authData.user.id,
        title: form.serviceTitle,
        description: form.serviceDescription,
        category_id: form.categoryId,
        price_type: form.priceType,
        price: form.price ? parseFloat(form.price) : 0,
        city: form.city,
        phone: form.phone,
      });
    }

    setLoading(false);
    toast({ title: "تم التسجيل بنجاح! تحقق من بريدك الإلكتروني لتأكيد الحساب." });
    navigate("/login");
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar />
      <div className="flex flex-1 items-center justify-center px-4 py-12" dir="rtl">
        <div className="w-full max-w-lg animate-fade-in">
          <div className="rounded-xl border border-border bg-card p-8 shadow-lg">
            <div className="mb-6 text-center">
              <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-accent/20">
                <Wrench className="h-7 w-7 text-accent" />
              </div>
              <h1 className="text-2xl font-display font-bold text-foreground">سجّل كمقدم خدمة</h1>
              <p className="text-sm text-muted-foreground">اعرض خدماتك واستقبل طلبات العملاء</p>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>الاسم الكامل</Label>
                  <div className="relative">
                    <User className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input placeholder="الاسم" value={form.fullName} onChange={update("fullName")} className="pr-10" required />
                  </div>
                </div>
                <div>
                  <Label>الهاتف</Label>
                  <div className="relative">
                    <Phone className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input placeholder="+504..." value={form.phone} onChange={update("phone")} className="pr-10" required />
                  </div>
                </div>
              </div>
              <div>
                <Label>البريد الإلكتروني</Label>
                <div className="relative">
                  <Mail className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input type="email" placeholder="you@example.com" value={form.email} onChange={update("email")} className="pr-10" required />
                </div>
              </div>
              <div>
                <Label>كلمة المرور</Label>
                <div className="relative">
                  <Lock className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input type="password" placeholder="••••••••" value={form.password} onChange={update("password")} className="pr-10" required />
                </div>
              </div>
              <div>
                <Label>المدينة</Label>
                <div className="relative">
                  <MapPin className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input placeholder="مدينتك" value={form.city} onChange={update("city")} className="pr-10" required />
                </div>
              </div>

              <div className="border-t border-border pt-4">
                <h3 className="text-sm font-semibold text-foreground mb-3">بيانات الخدمة الأولى</h3>
                <div className="space-y-3">
                  <div>
                    <Label>عنوان الخدمة</Label>
                    <Input placeholder="مثال: خدمات سباكة منزلية" value={form.serviceTitle} onChange={update("serviceTitle")} required />
                  </div>
                  <div>
                    <Label>وصف الخدمة</Label>
                    <Textarea placeholder="اوصف خدماتك بالتفصيل..." value={form.serviceDescription} onChange={update("serviceDescription")} rows={3} />
                  </div>
                  <div>
                    <Label>تصنيف الخدمة</Label>
                    <Select value={form.categoryId} onValueChange={v => setForm(p => ({ ...p, categoryId: v }))}>
                      <SelectTrigger><SelectValue placeholder="اختر التصنيف" /></SelectTrigger>
                      <SelectContent>
                        {parents.map(p => {
                          const children = getChildren(p.id);
                          return (
                            <SelectGroup key={p.id}>
                              <SelectLabel>{p.icon} {p.name_ar}</SelectLabel>
                              {children.length > 0
                                ? children.map(c => <SelectItem key={c.id} value={c.id}>{c.icon} {c.name_ar}</SelectItem>)
                                : <SelectItem value={p.id}>{p.icon} {p.name_ar}</SelectItem>
                              }
                            </SelectGroup>
                          );
                        })}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label>نوع التسعير</Label>
                      <Select value={form.priceType} onValueChange={v => setForm(p => ({ ...p, priceType: v }))}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="fixed">سعر ثابت</SelectItem>
                          <SelectItem value="hourly">بالساعة</SelectItem>
                          <SelectItem value="negotiable">قابل للتفاوض</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>السعر (اختياري)</Label>
                      <Input type="number" placeholder="0.00" value={form.price} onChange={update("price")} />
                    </div>
                  </div>
                </div>
              </div>

              <Button type="submit" className="w-full bg-accent text-accent-foreground" disabled={loading}>
                {loading ? "جاري التسجيل..." : "تسجيل كمقدم خدمة"}
              </Button>
            </form>
            <p className="mt-4 text-center text-sm text-muted-foreground">
              لديك حساب؟ <Link to="/login" className="font-medium text-primary hover:underline">تسجيل الدخول</Link>
            </p>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default ServiceProviderRegister;
