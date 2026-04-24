import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { User, Mail, Lock, RefreshCw } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { trackLogin } from "@/lib/analytics";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showResend, setShowResend] = useState(false);
  const [resending, setResending] = useState(false);
  const { signIn } = useAuth();
  const navigate = useNavigate();

  const getLoginErrorMessage = (error: any): string => {
    const msg = error?.message?.toLowerCase() || "";
    if (msg.includes("invalid login credentials") || msg.includes("invalid_credentials"))
      return "البريد الإلكتروني أو كلمة المرور غير صحيحة.";
    if (msg.includes("email not confirmed"))
      return "يجب تفعيل البريد الإلكتروني أولاً. تحقق من صندوق بريدك.";
    if (msg.includes("rate limit") || msg.includes("too many"))
      return "محاولات كثيرة. حاول مرة أخرى لاحقاً.";
    if (msg.includes("user not found"))
      return "لا يوجد حساب بهذا البريد الإلكتروني.";
    return error?.message || "حدث خطأ أثناء تسجيل الدخول.";
  };

  const handleResendVerification = async () => {
    if (!email.trim()) {
      toast({ title: "خطأ", description: "أدخل بريدك الإلكتروني أولاً", variant: "destructive" });
      return;
    }
    setResending(true);
    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email,
        options: { emailRedirectTo: window.location.origin },
      });
      if (error) throw error;
      toast({ title: "تم الإرسال", description: "تم إعادة إرسال رسالة التفعيل إلى بريدك." });
    } catch {
      toast({ title: "خطأ", description: "فشل إرسال رسالة التفعيل. حاول لاحقاً.", variant: "destructive" });
    } finally {
      setResending(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setShowResend(false);

    const { data, error } = await signIn(email, password);
    setLoading(false);

    if (error) {
      const errorMsg = getLoginErrorMessage(error);
      const isEmailNotConfirmed = error.message?.toLowerCase().includes("email not confirmed");
      
      if (isEmailNotConfirmed) {
        setShowResend(true);
      }

      toast({ title: "خطأ في تسجيل الدخول", description: errorMsg, variant: "destructive" });
      return;
    }

    // Double-check email confirmation
    if (data?.user && !data.user.email_confirmed_at) {
      await supabase.auth.signOut();
      setShowResend(true);
      toast({
        title: "الحساب غير مفعّل",
        description: "يجب تفعيل البريد الإلكتروني أولاً. تحقق من صندوق بريدك.",
        variant: "destructive",
      });
      return;
    }

    trackLogin("email");
    toast({ title: "مرحباً بك!" });

    // Redirect based on role
    if (data?.user) {
      const { data: roles } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", data.user.id);

      const userRoles = roles?.map((r) => r.role) || [];

      if (userRoles.includes("super_admin")) navigate("/super-admin");
      else if (userRoles.includes("admin")) navigate("/admin");
      else if (userRoles.includes("supervisor")) navigate("/supervisor");
      else if (userRoles.includes("staff")) navigate("/staff");
      else if (userRoles.includes("supplier")) navigate("/supplier");
      else if (userRoles.includes("seller")) navigate("/seller/dashboard");
      else if (userRoles.includes("service_provider")) navigate("/service-provider/dashboard");
      else if (userRoles.includes("driver")) navigate("/driver/dashboard");
      else navigate("/");
    } else {
      navigate("/");
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-background" dir="rtl">
      <Navbar />
      <div className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-md animate-fade-in">
          <div className="rounded-xl border border-border bg-card p-8 shadow-lg">
            <div className="mb-6 text-center">
              <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full gradient-blue">
                <User className="h-7 w-7 text-primary-foreground" />
              </div>
              <h1 className="text-2xl font-display font-bold text-foreground">مرحباً بعودتك</h1>
              <p className="text-sm text-muted-foreground">سجّل الدخول إلى حسابك</p>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="email">البريد الإلكتروني</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input id="email" type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} className="pl-10" required />
                </div>
              </div>
              <div>
                <Label htmlFor="password">كلمة المرور</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input id="password" type="password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} className="pl-10" required />
                </div>
              </div>
              <Button type="submit" className="w-full gradient-blue text-primary-foreground" disabled={loading}>
                {loading ? "جاري الدخول..." : "تسجيل الدخول"}
              </Button>
            </form>

            {showResend && (
              <div className="mt-4 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-center">
                <p className="text-sm text-destructive mb-2 font-semibold">⚠️ الحساب غير مفعّل</p>
                <p className="text-xs text-muted-foreground mb-3">يجب تفعيل البريد الإلكتروني أولاً</p>
                <Button
                  onClick={handleResendVerification}
                  disabled={resending}
                  variant="outline"
                  size="sm"
                  className="gap-2"
                >
                  {resending ? (
                    <><RefreshCw className="h-3 w-3 animate-spin" /> جاري الإرسال...</>
                  ) : (
                    <><RefreshCw className="h-3 w-3" /> إعادة إرسال رسالة التفعيل</>
                  )}
                </Button>
              </div>
            )}

            <div className="mt-4 space-y-2 text-center text-sm text-muted-foreground">
              <p><Link to="/forgot-password" className="font-medium text-primary hover:underline">نسيت كلمة المرور؟</Link></p>
              <p>ليس لديك حساب؟{" "}<Link to="/register" className="font-medium text-primary hover:underline">إنشاء حساب</Link></p>
              <p>أنت تاجر؟{" "}<Link to="/seller/register" className="font-medium text-accent hover:underline">سجّل كبائع</Link></p>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default Login;
