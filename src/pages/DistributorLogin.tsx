import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Truck, Mail, Lock, Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import logo from "@/assets/logo.jpeg";

const DistributorLogin = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const { signIn } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { data, error } = await signIn(email, password);
    setLoading(false);

    if (error) {
      toast({ title: "خطأ في تسجيل الدخول", description: error.message, variant: "destructive" });
      return;
    }

    if (data?.user) {
      const { data: roles } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", data.user.id);

      const userRoles = roles?.map((r) => r.role) || [];

      if (userRoles.includes("supplier")) {
        toast({ title: "مرحباً بك!" });
        navigate("/supplier");
      } else {
        await supabase.auth.signOut();
        toast({ title: "غير مصرح", description: "هذه الصفحة مخصصة للموزعين فقط", variant: "destructive" });
      }
    }
  };

  return (
    <div dir="rtl" className="min-h-screen flex items-center justify-center bg-background relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/2 w-80 h-80 bg-accent/5 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/3" />
        <div className="absolute bottom-0 left-1/4 w-72 h-72 bg-primary/5 rounded-full blur-3xl translate-y-1/3" />
      </div>

      <div className="relative z-10 w-full max-w-md mx-4">
        <div className="rounded-2xl border border-border bg-card/95 backdrop-blur-xl shadow-xl overflow-hidden">
          <div className="h-1 bg-accent" />

          <div className="p-8">
            <div className="text-center mb-8">
              <div className="mx-auto mb-4 h-16 w-16 rounded-2xl bg-accent/10 flex items-center justify-center border border-accent/20">
                <Truck className="h-8 w-8 text-accent" />
              </div>
              <h1 className="text-2xl font-display font-bold text-foreground">دخول الموزعين</h1>
              <p className="text-sm text-muted-foreground mt-1">سجّل الدخول لإدارة منتجاتك ومتابعة الطلبات</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="email">البريد الإلكتروني</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input id="email" type="email" placeholder="supplier@souk-hn.com"
                    value={email} onChange={(e) => setEmail(e.target.value)}
                    className="pl-10 h-11 bg-secondary/50" required />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">كلمة المرور</Label>
                <div className="relative">
                  <Lock className="absolute left-10 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input id="password" type={showPassword ? "text" : "password"} placeholder="••••••••"
                    value={password} onChange={(e) => setPassword(e.target.value)}
                    className="pl-16 h-11 bg-secondary/50" required />
                  <button type="button" onClick={() => setShowPassword(!showPassword)}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <Button type="submit" className="w-full h-11 bg-accent text-accent-foreground font-bold hover:bg-accent/90" disabled={loading}>
                {loading ? (
                  <span className="flex items-center gap-2"><span className="h-4 w-4 border-2 border-accent-foreground border-t-transparent rounded-full animate-spin" /> جاري الدخول...</span>
                ) : (
                  <span className="flex items-center gap-2"><Truck className="h-4 w-4" /> دخول الموزعين</span>
                )}
              </Button>
            </form>

            <p className="text-center text-xs text-muted-foreground mt-6">
              هذه الصفحة مخصصة للموزعين فقط.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DistributorLogin;
