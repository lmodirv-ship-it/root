import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { CheckCircle2, Lock } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import logo from "@/assets/logo-new.jpeg";

const ResetPassword = () => {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [validSession, setValidSession] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const hash = window.location.hash;
    if (hash.includes("type=recovery")) {
      setValidSession(true);
    }
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        setValidSession(true);
      }
    });
    setChecking(false);
    return () => subscription.unsubscribe();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) {
      toast({ title: "خطأ", description: "كلمة المرور يجب أن تكون 6 أحرف على الأقل.", variant: "destructive" });
      return;
    }
    if (password !== confirmPassword) {
      toast({ title: "خطأ", description: "كلمة المرور غير متطابقة.", variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setSuccess(true);
      toast({ title: "تم بنجاح", description: "تم تحديث كلمة المرور." });
      setTimeout(() => navigate("/dashboard"), 3000);
    } catch (error: any) {
      toast({ title: "خطأ", description: error?.message || "فشل تحديث كلمة المرور.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  if (checking) return null;

  return (
    <div dir="rtl" className="flex min-h-screen flex-col items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm animate-fade-in">
        <div className="rounded-2xl border border-border bg-card p-8 shadow-lg text-center space-y-6">
          {/* Logo */}
          <div className="flex justify-center">
            <Link to="/"><img src={logo} alt="SOUK-HN" className="h-24 w-24 rounded-full object-cover shadow-md cursor-pointer hover:scale-105 transition-transform" /></Link>
          </div>
          <h2 className="text-lg font-bold text-primary tracking-wide">SOUK-HN</h2>

          {success ? (
            <div className="space-y-3">
              <CheckCircle2 className="mx-auto h-14 w-14 text-primary" />
              <h1 className="text-xl font-display font-bold text-card-foreground">تم تحديث كلمة المرور</h1>
              <p className="text-sm text-muted-foreground">سيتم توجيهك للوحة التحكم خلال ثوانٍ...</p>
            </div>
          ) : !validSession ? (
            <div className="space-y-3">
              <Lock className="mx-auto h-12 w-12 text-destructive" />
              <h1 className="text-xl font-display font-bold text-card-foreground">رابط غير صالح</h1>
              <p className="text-sm text-muted-foreground">هذا الرابط منتهي الصلاحية أو غير صالح.</p>
              <Button onClick={() => navigate("/forgot-password")} className="w-full gradient-blue text-primary-foreground">
                طلب رابط جديد
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 text-right">
              <div>
                <Label htmlFor="password">كلمة المرور الجديدة</Label>
                <Input id="password" type="password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required />
              </div>
              <div>
                <Label htmlFor="confirmPassword">تأكيد كلمة المرور</Label>
                <Input id="confirmPassword" type="password" placeholder="••••••••" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required />
              </div>
              <Button type="submit" className="w-full gradient-blue text-primary-foreground" disabled={loading}>
                {loading ? "جاري التحديث..." : "تحديث كلمة المرور"}
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default ResetPassword;
