import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Users, KeyRound, Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import logo from "@/assets/logo.jpeg";

const StaffLogin = () => {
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
        body: { pin, expected_role: "staff" },
      });
      if (res.error || res.data?.error) {
        toast({ title: "خطأ في تسجيل الدخول", description: res.data?.error || res.error?.message, variant: "destructive" });
      } else if (res.data?.session) {
        await supabase.auth.setSession(res.data.session);
        toast({ title: `مرحباً ${res.data.name}!` });
        navigate("/staff");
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
        <div className="absolute top-0 right-0 w-80 h-80 bg-primary/5 rounded-full blur-3xl translate-x-1/3 -translate-y-1/3" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-accent/5 rounded-full blur-3xl -translate-x-1/3 translate-y-1/3" />
      </div>

      <div className="relative z-10 w-full max-w-md mx-4">
        <div className="rounded-2xl border border-border bg-card/95 backdrop-blur-xl shadow-xl overflow-hidden">
          <div className="h-1 bg-primary" />

          <div className="p-8">
            <div className="text-center mb-8">
              <div className="mx-auto mb-4 h-16 w-16 rounded-2xl bg-primary/10 flex items-center justify-center border border-primary/20">
                <Users className="h-8 w-8 text-primary" />
              </div>
              <h1 className="text-2xl font-display font-bold text-foreground">دخول الموظفين</h1>
              <p className="text-sm text-muted-foreground mt-1">أدخل رمزك المكون من 6 أرقام</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="pin">رمز الدخول</Label>
                <div className="relative">
                  <KeyRound className="absolute left-10 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="pin"
                    type={showPin ? "text" : "password"}
                    placeholder="••••••"
                    value={pin}
                    onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    className="pl-16 h-12 text-center text-2xl tracking-[0.5em] font-mono bg-secondary/50"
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

              <Button type="submit" className="w-full h-11 bg-primary text-primary-foreground font-bold" disabled={loading || pin.length !== 6}>
                {loading ? (
                  <span className="flex items-center gap-2"><span className="h-4 w-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" /> جاري الدخول...</span>
                ) : (
                  <span className="flex items-center gap-2"><KeyRound className="h-4 w-4" /> دخول</span>
                )}
              </Button>
            </form>

            <p className="text-center text-xs text-muted-foreground mt-6">
              هذه الصفحة مخصصة للموظفين فقط.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StaffLogin;
