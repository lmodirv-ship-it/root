import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { UserPlus, Mail, Lock, Phone, User, MapPin, Home } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { trackSignUp } from "@/lib/analytics";

const Register = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    phone: "",
    city: "",
    address: "",
    password: "",
    confirmPassword: "",
  });

  const update = (field: string) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [field]: e.target.value }));

  const getErrorMessage = (error: any): string => {
    const msg = error?.message?.toLowerCase() || "";
    if (msg.includes("already registered") || msg.includes("already been registered"))
      return "هذا البريد الإلكتروني مسجّل مسبقاً. جرّب تسجيل الدخول.";
    if (msg.includes("password") && (msg.includes("weak") || msg.includes("short") || msg.includes("at least")))
      return "كلمة المرور ضعيفة. يجب أن تكون 6 أحرف على الأقل.";
    if (msg.includes("invalid email"))
      return "صيغة البريد الإلكتروني غير صحيحة.";
    if (msg.includes("rate limit") || msg.includes("too many"))
      return "محاولات كثيرة. حاول مرة أخرى لاحقاً.";
    return error?.message || "حدث خطأ أثناء التسجيل. حاول مرة أخرى.";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.password.length < 6) {
      toast({ title: "خطأ", description: "كلمة المرور يجب أن تكون 6 أحرف على الأقل", variant: "destructive" });
      return;
    }
    if (form.password !== form.confirmPassword) {
      toast({ title: "خطأ", description: "كلمة المرور غير متطابقة", variant: "destructive" });
      return;
    }
    if (!form.full_name.trim()) {
      toast({ title: "خطأ", description: "الاسم الكامل مطلوب", variant: "destructive" });
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: form.email,
        password: form.password,
        options: {
          emailRedirectTo: window.location.origin,
          data: {
            full_name: form.full_name,
            phone: form.phone,
            city: form.city,
            address: form.address,
          },
        },
      });

      if (error) throw error;

      // Check if user was created but needs email confirmation
      // Supabase returns a user with identities=[] if email already exists (fake signup)
      if (data?.user && data.user.identities && data.user.identities.length === 0) {
        toast({
          title: "خطأ",
          description: "هذا البريد الإلكتروني مسجّل مسبقاً. جرّب تسجيل الدخول.",
          variant: "destructive",
        });
        setLoading(false);
        return;
      }

      // Navigate to email verification page
      trackSignUp("email");
      navigate("/verify-email", { state: { email: form.email } });
    } catch (error: any) {
      toast({ title: "خطأ في التسجيل", description: getErrorMessage(error), variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div dir="rtl" className="flex min-h-screen flex-col bg-background">
      <Navbar />
      <div className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-md animate-fade-in">
          <div className="rounded-xl border border-border bg-card p-8 shadow-sm">
            <div className="mb-6 text-center">
              <UserPlus className="mx-auto mb-2 h-10 w-10 text-primary" />
              <h1 className="text-2xl font-display font-bold text-card-foreground">إنشاء حساب جديد</h1>
              <p className="text-sm text-muted-foreground">انضم إلى سوق HN اليوم</p>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="full_name">الاسم الكامل *</Label>
                <div className="relative">
                  <User className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input id="full_name" placeholder="أدخل اسمك الكامل" value={form.full_name} onChange={update("full_name")} className="pr-10" required />
                </div>
              </div>
              <div>
                <Label htmlFor="email">البريد الإلكتروني *</Label>
                <div className="relative">
                  <Mail className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input id="email" type="email" placeholder="example@email.com" value={form.email} onChange={update("email")} className="pr-10" required />
                </div>
              </div>
              <div>
                <Label htmlFor="phone">رقم الهاتف</Label>
                <div className="relative">
                  <Phone className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input id="phone" type="tel" placeholder="+212 612345678" value={form.phone} onChange={update("phone")} className="pr-10" />
                </div>
              </div>
              <div>
                <Label htmlFor="city">المدينة</Label>
                <div className="relative">
                  <MapPin className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input id="city" placeholder="مثال: الدار البيضاء" value={form.city} onChange={update("city")} className="pr-10" />
                </div>
              </div>
              <div>
                <Label htmlFor="address">العنوان</Label>
                <div className="relative">
                  <Home className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input id="address" placeholder="عنوان التوصيل" value={form.address} onChange={update("address")} className="pr-10" />
                </div>
              </div>
              <div>
                <Label htmlFor="password">كلمة المرور *</Label>
                <div className="relative">
                  <Lock className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input id="password" type="password" placeholder="••••••••" value={form.password} onChange={update("password")} className="pr-10" required />
                </div>
              </div>
              <div>
                <Label htmlFor="confirmPassword">تأكيد كلمة المرور *</Label>
                <div className="relative">
                  <Lock className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input id="confirmPassword" type="password" placeholder="••••••••" value={form.confirmPassword} onChange={update("confirmPassword")} className="pr-10" required />
                </div>
              </div>
              <Button type="submit" className="w-full gradient-blue text-primary-foreground" disabled={loading}>
                {loading ? "جاري التسجيل..." : "إنشاء حساب"}
              </Button>
            </form>
            <div className="mt-4 text-center space-y-2">
              <p className="text-sm text-muted-foreground">
                لديك حساب؟{" "}
                <Link to="/login" className="font-medium text-primary hover:underline">تسجيل الدخول</Link>
              </p>
              <p className="text-sm text-muted-foreground">
                تريد فتح متجر؟{" "}
                <Link to="/seller/register" className="font-medium text-accent hover:underline">تسجيل كتاجر</Link>
              </p>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default Register;
