import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Shield, KeyRound, Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";

const SupervisorLogin = () => {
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
        body: { pin, expected_role: "supervisor" },
      });
      if (res.error || res.data?.error) {
        toast({ title: "خطأ في تسجيل الدخول", description: res.data?.error || res.error?.message, variant: "destructive" });
      } else if (res.data?.session) {
        await supabase.auth.setSession(res.data.session);
        toast({ title: `مرحباً ${res.data.name}!` });
        navigate("/supervisor");
      }
    } catch (err: any) {
      toast({ title: "خطأ", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4" dir="rtl">
      <div className="w-full max-w-md animate-fade-in">
        <div className="rounded-xl border border-border bg-card p-8 shadow-lg">
          <div className="mb-6 text-center">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
              <Shield className="h-7 w-7 text-primary" />
            </div>
            <h1 className="text-2xl font-display font-bold text-foreground">بوابة المُسَيِّر</h1>
            <p className="text-sm text-muted-foreground">أدخل رمزك المكون من 6 أرقام</p>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="pin">رمز الدخول</Label>
              <div className="relative">
                <KeyRound className="absolute left-10 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="pin"
                  type={showPin ? "text" : "password"}
                  placeholder="••••••"
                  value={pin}
                  onChange={e => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  className="pl-16 h-12 text-center text-2xl tracking-[0.5em] font-mono bg-secondary/50"
                  maxLength={6}
                  inputMode="numeric"
                  required
                />
                <button type="button" onClick={() => setShowPin(!showPin)} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                  {showPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <p className="text-xs text-muted-foreground text-center">{pin.length}/6 أرقام</p>
            </div>
            <Button type="submit" className="w-full gradient-blue text-primary-foreground" disabled={loading || pin.length !== 6}>
              {loading ? <div className="h-4 w-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" /> : "تسجيل الدخول"}
            </Button>
          </form>
          <p className="mt-4 text-center text-xs text-muted-foreground">هذه البوابة مخصصة للمُسَيِّرين المعتمدين فقط</p>
        </div>
      </div>
    </div>
  );
};

export default SupervisorLogin;
