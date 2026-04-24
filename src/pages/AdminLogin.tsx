import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Shield, Mail } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import logo from "@/assets/logo.jpeg";

const AdminLogin = () => {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      toast({ title: "خطأ", description: "أدخل البريد الإلكتروني", variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim().toLowerCase(),
        options: {
          emailRedirectTo: `${window.location.origin}/admin`,
        },
      });
      if (error) {
        toast({ title: "خطأ", description: error.message, variant: "destructive" });
      } else {
        setSent(true);
        toast({ title: "تم الإرسال!", description: "افتح بريدك واضغط على الرابط للدخول" });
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
                <div className="absolute -bottom-1 -right-1 h-7 w-7 rounded-full bg-primary flex items-center justify-center shadow-md" style={{ right: "calc(50% - 42px)" }}>
                  <Shield className="h-4 w-4 text-primary-foreground" />
                </div>
              </div>
              <h1 className="text-2xl font-display font-bold text-foreground">لوحة المدير</h1>
              <p className="text-sm text-muted-foreground mt-1">دخول عبر رابط آمن من Gmail</p>
              <div className="mt-3 flex items-center justify-center gap-2">
                <span className="h-px flex-1 max-w-[60px] bg-border" />
                <span className="text-[10px] uppercase tracking-widest text-primary font-bold">Magic Link</span>
                <span className="h-px flex-1 max-w-[60px] bg-border" />
              </div>
            </div>

            {sent ? (
              <div className="text-center space-y-4 py-4">
                <div className="mx-auto h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center">
                  <Mail className="h-8 w-8 text-primary" />
                </div>
                <h2 className="text-lg font-bold text-foreground">تحقق من بريدك</h2>
                <p className="text-sm text-muted-foreground">
                  أرسلنا رابط دخول إلى<br />
                  <span className="font-mono text-primary">{email}</span><br />
                  افتح البريد واضغط على الرابط لدخول لوحة الإدارة.
                </p>
                <Button variant="outline" onClick={() => { setSent(false); setEmail(""); }} className="w-full">
                  استخدام بريد آخر
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-sm font-medium">البريد الإلكتروني للمدير</Label>
                  <div className="relative">
                    <Mail className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="email"
                      type="email"
                      placeholder="lmodirv@gmail.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="pr-10 h-12 bg-secondary/50 border-border/60 focus:border-primary"
                      required
                      autoFocus
                    />
                  </div>
                </div>

                <Button type="submit" className="w-full h-11 bg-gradient-to-r from-primary to-accent text-primary-foreground font-bold text-base shadow-lg hover:shadow-xl transition-all" disabled={loading}>
                  {loading ? (
                    <span className="flex items-center gap-2"><span className="h-4 w-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" /> جاري الإرسال...</span>
                  ) : (
                    <span className="flex items-center gap-2"><Mail className="h-4 w-4" /> أرسل رابط الدخول</span>
                  )}
                </Button>
              </form>
            )}

            <p className="text-center text-xs text-muted-foreground mt-6">
              ستصلك رسالة من Gmail تحتوي على رابط دخول آمن لمرة واحدة.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminLogin;
