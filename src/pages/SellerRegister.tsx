import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Store, Mail, Lock, User, Phone } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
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
};

const SellerRegister = () => {
  const [form, setForm] = useState({ fullName: "", email: "", password: "", phone: "", storeName: "", businessCategoryId: "" });
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState<BusinessCategory[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    supabase
      .from("business_categories")
      .select("id, name_ar, name_en, parent_id, icon")
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .then(({ data }) => setCategories((data as any as BusinessCategory[]) || []));
  }, []);

  const parents = categories.filter(c => !c.parent_id);
  const getChildren = (pid: string) => categories.filter(c => c.parent_id === pid);

  const update = (field: string) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [field]: e.target.value });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.password.length < 6) {
      toast({ title: "كلمة المرور يجب أن تكون 6 أحرف على الأقل", variant: "destructive" });
      return;
    }
    if (!form.businessCategoryId) {
      toast({ title: "يرجى اختيار نوع النشاط", variant: "destructive" });
      return;
    }
    setLoading(true);

    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: form.email,
      password: form.password,
      options: { data: { full_name: form.fullName } },
    });

    if (authError || !authData.user) {
      toast({ title: "خطأ في التسجيل", description: authError?.message, variant: "destructive" });
      setLoading(false);
      return;
    }

    await supabase.from("user_roles").insert({ user_id: authData.user.id, role: "seller" as any });

    const selectedCat = categories.find(c => c.id === form.businessCategoryId);
    await supabase.from("stores").insert({
      owner_id: authData.user.id,
      name: form.storeName,
      category: selectedCat?.name_ar || "",
      business_category_id: form.businessCategoryId,
    } as any);

    setLoading(false);
    toast({ title: "تم إنشاء حساب البائع بنجاح!", description: "يمكنك الآن إدارة متجرك" });
    navigate("/login");
  };

  return (
    <div className="flex min-h-screen flex-col bg-background" dir="rtl">
      <Navbar />
      <div className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-md animate-fade-in">
          <div className="rounded-xl border border-border bg-card p-8 shadow-lg">
            <div className="mb-6 text-center">
              <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full gradient-gold">
                <Store className="h-7 w-7 text-accent-foreground" />
              </div>
              <h1 className="text-2xl font-display font-bold text-foreground">سجّل كبائع</h1>
              <p className="text-sm text-muted-foreground">أنشئ متجرك وابدأ البيع على Souk-HN</p>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label>الاسم الكامل</Label>
                <div className="relative"><User className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input placeholder="اسمك الكامل" value={form.fullName} onChange={update("fullName")} className="pr-10" required /></div>
              </div>
              <div>
                <Label>البريد الإلكتروني</Label>
                <div className="relative"><Mail className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input type="email" placeholder="you@example.com" value={form.email} onChange={update("email")} className="pr-10" required /></div>
              </div>
              <div>
                <Label>رقم الهاتف</Label>
                <div className="relative"><Phone className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input placeholder="+212 600000000" value={form.phone} onChange={update("phone")} className="pr-10" /></div>
              </div>
              <div>
                <Label>اسم المتجر</Label>
                <div className="relative"><Store className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input placeholder="اسم متجرك" value={form.storeName} onChange={update("storeName")} className="pr-10" required /></div>
              </div>
              <div>
                <Label>نوع النشاط</Label>
                <Select value={form.businessCategoryId} onValueChange={(v) => setForm({ ...form, businessCategoryId: v })}>
                  <SelectTrigger>
                    <SelectValue placeholder="اختر نوع النشاط" />
                  </SelectTrigger>
                  <SelectContent className="max-h-64">
                    {parents.map(parent => {
                      const children = getChildren(parent.id);
                      return (
                        <div key={parent.id}>
                          <div className="px-2 py-1.5 text-xs font-bold text-muted-foreground">{parent.icon} {parent.name_ar}</div>
                          {children.length > 0 ? children.map(child => (
                            <SelectItem key={child.id} value={child.id}>{child.name_ar}</SelectItem>
                          )) : (
                            <SelectItem value={parent.id}>{parent.name_ar}</SelectItem>
                          )}
                        </div>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>كلمة المرور</Label>
                <div className="relative"><Lock className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input type="password" placeholder="6 أحرف على الأقل" value={form.password} onChange={update("password")} className="pr-10" required /></div>
              </div>
              <Button type="submit" className="w-full gradient-gold text-accent-foreground font-semibold" disabled={loading}>
                {loading ? "جاري إنشاء المتجر..." : "إنشاء حساب بائع"}
              </Button>
            </form>
            <p className="mt-4 text-center text-sm text-muted-foreground">
              لديك حساب؟{" "}<Link to="/login" className="font-medium text-primary hover:underline">تسجيل الدخول</Link>
            </p>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default SellerRegister;
