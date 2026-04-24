import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Warehouse, Mail, Lock, Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import logo from "@/assets/logo.jpeg";

const WarehouseLogin = () => {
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
      // Check if user is staff with warehouse_manager permission, or admin/super_admin
      const [{ data: roles }, { data: perms }] = await Promise.all([
        supabase.from("user_roles").select("role").eq("user_id", data.user.id),
        supabase.from("staff_permissions").select("permission").eq("user_id", data.user.id),
      ]);

      const userRoles = roles?.map((r) => r.role) || [];
      const userPerms = perms?.map((p) => p.permission) || [];

      if (userRoles.includes("admin") || userRoles.includes("super_admin") || userPerms.includes("warehouse_manager")) {
        toast({ title: "مرحباً في نظام التخزين!" });
        navigate("/warehouse");
      } else {
        await supabase.auth.signOut();
        toast({ title: "غير مصرح", description: "هذه الصفحة مخصصة لموظفي التخزين", variant: "destructive" });
      }
    }
  };

  return (
    <div dir="rtl" className="min-h-screen flex items-center justify-center bg-background relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-0 w-96 h-96 bg-primary/5 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2" />
        <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-accent/5 rounded-full blur-3xl translate-x-1/3 translate-y-1/3" />
      </div>

      <div className="relative z-10 w-full max-w-md mx-4">
        <div className="rounded-2xl border border-border bg-card/95 backdrop-blur-xl shadow-2xl overflow-hidden">
          <div className="h-1.5 bg-gradient-to-r from-primary via-accent to-primary" />
          <div className="p-8 sm:p-10">
            <div className="text-center mb-8">
              <div className="mx-auto mb-4 relative">
                <div className="h-20 w-20 mx-auto rounded-2xl bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center border border-primary/20 shadow-lg">
                  <Link to="/"><img src={logo} alt="Souk-HN" className="h-14 w-14 rounded-xl object-cover cursor-pointer hover:scale-105 transition-transform" /></Link>
                </div>
                <div className="absolute -bottom-1 h-7 w-7 rounded-full bg-primary flex items-center justify-center shadow-md" style={{ right: "calc(50% - 42px)" }}>
                  <Warehouse className="h-4 w-4 text-primary-foreground" />
                </div>
              </div>
              <h1 className="text-2xl font-display font-bold text-foreground">نظام التخزين</h1>
              <p className="text-sm text-muted-foreground mt-1">إدارة المستودعات وتدفق الطلبات</p>
              <div className="mt-3 flex items-center justify-center gap-2">
                <span className="h-px flex-1 max-w-[60px] bg-border" />
                <span className="text-[10px] uppercase tracking-widest text-primary font-bold">Warehouse</span>
                <span className="h-px flex-1 max-w-[60px] bg-border" />
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="email">البريد الإلكتروني</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input id="email" type="email" placeholder="warehouse@souk-hn.com" value={email} onChange={(e) => setEmail(e.target.value)} className="pl-10 h-11 bg-secondary/50" required />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">كلمة المرور</Label>
                <div className="relative">
                  <Lock className="absolute left-10 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input id="password" type={showPassword ? "text" : "password"} placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} className="pl-16 h-11 bg-secondary/50" required />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <Button type="submit" className="w-full h-11 bg-gradient-to-r from-primary to-accent text-primary-foreground font-bold" disabled={loading}>
                {loading ? <span className="flex items-center gap-2"><span className="h-4 w-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" /> جاري التحقق...</span>
                  : <span className="flex items-center gap-2"><Warehouse className="h-4 w-4" /> دخول المستودع</span>}
              </Button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WarehouseLogin;
