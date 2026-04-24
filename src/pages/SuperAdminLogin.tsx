import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Crown, KeyRound, Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import logo from "@/assets/logo.jpeg";

const SuperAdminLogin = () => {
  const [pin, setPin] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(pin)) {
      toast({ title: "خطأ", description: "أدخل رمزاً مكوناً من 6 أرقام", variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      const res = await supabase.functions.invoke("pin-login", {
        body: { pin, expected_role: "super_admin" },
      });
      if (res.error || res.data?.error) {
        toast({ title: "خطأ في تسجيل الدخول", description: res.data?.error || res.error?.message, variant: "destructive" });
      } else if (res.data?.session) {
        await supabase.auth.setSession(res.data.session);
        toast({ title: `مرحباً ${res.data.name}!` });
        navigate("/super-admin");
      }
    } catch (err: any) {
      toast({ title: "خطأ", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div dir="rtl" className="min-h-screen flex items-center justify-center bg-background relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-0 w-96 h-96 bg-accent/10 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2" />
        <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-primary/10 rounded-full blur-3xl translate-x-1/3 translate-y-1/3" />
      </div>

      <div className="relative z-10 w-full max-w-md mx-4">
        <div className="rounded-2xl border border-accent/30 bg-card/95 backdrop-blur-xl shadow-2xl overflow-hidden">
          <div className="h-2 bg-gradient-to-r from-accent via-primary to-accent" />

          <div className="p-8 sm:p-10">
            <div className="text-center mb-8">
              <div className="mx-auto mb-4 relative">
                <div className="h-20 w-20 mx-auto rounded-2xl bg-gradient-to-br from-accent/20 to-primary/20 flex items-center justify-center border border-accent/30 shadow-lg">
                  <Link to="/"><img src={logo} alt="Souk-HN" className="h-14 w-14 rounded-xl object-cover cursor-pointer hover:scale-105 transition-transform" /></Link>
                </div>
                <div className="absolute -bottom-1 h-7 w-7 rounded-full bg-accent flex items-center justify-center shadow-md" style={{ right: "calc(50% - 42px)" }}>
                  <Crown className="h-4 w-4 text-accent-foreground" />
                </div>
              </div>
              <h1 className="text-2xl font-display font-bold text-foreground">المدير العام</h1>
              <p className="text-sm text-muted-foreground mt-1">أدخل رمزك المكون من 6 أرقام</p>
              <div className="mt-3 flex items-center justify-center gap-2">
                <span className="h-px flex-1 max-w-[60px] bg-accent/30" />
                <span className="text-[10px] uppercase tracking-widest text-accent font-bold">Super Admin</span>
                <span className="h-px flex-1 max-w-[60px] bg-accent/30" />
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="pin" className="text-sm font-medium">رمز الدخول</Label>
                <div className="relative">
                  <KeyRound className="absolute left-10 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="pin"
                    type={showPin ? "text" : "password"}
                    placeholder="••••••"
                    value={pin}
                    onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    className="pl-16 h-12 text-center text-2xl tracking-[0.5em] font-mono bg-secondary/50 border-border/60 focus:border-accent"
                    maxLength={6}
                    inputMode="numeric"
                    required
                  />
                  <button type="button" onClick={() => setShowPin(!showPin)}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                    {showPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <p className="text-xs text-muted-foreground text-center">{pin.length}/6 أرقام</p>
              </div>

              <Button type="submit" className="w-full h-11 bg-gradient-to-r from-accent to-primary text-primary-foreground font-bold text-base shadow-lg" disabled={loading || pin.length !== 6}>
                {loading ? (
                  <span className="flex items-center gap-2"><span className="h-4 w-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" /> جاري التحقق...</span>
                ) : (
                  <span className="flex items-center gap-2"><Crown className="h-4 w-4" /> دخول المدير العام</span>
                )}
              </Button>
            </form>

            <p className="text-center text-xs text-muted-foreground mt-6">
              هذه الصفحة مخصصة للمدير العام فقط. أعلى سلطة في المنصة.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SuperAdminLogin;
