import { useState } from "react";
import { Link } from "react-router-dom";
import { Mail, ArrowRight, CheckCircle2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

const ForgotPassword = () => {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw error;
      setSent(true);
    } catch (error: any) {
      const msg = error?.message?.toLowerCase() || "";
      if (msg.includes("rate limit") || msg.includes("too many")) {
        toast({ title: "خطأ", description: "محاولات كثيرة. حاول لاحقاً.", variant: "destructive" });
      } else {
        toast({ title: "خطأ", description: "فشل إرسال الرابط. تأكد من البريد وحاول مجدداً.", variant: "destructive" });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div dir="rtl" className="flex min-h-screen flex-col bg-background">
      <Navbar />
      <div className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-md animate-fade-in">
          <div className="rounded-xl border border-border bg-card p-8 shadow-sm text-center">
            {sent ? (
              <>
                <CheckCircle2 className="mx-auto mb-4 h-14 w-14 text-primary" />
                <h1 className="text-2xl font-display font-bold text-card-foreground mb-2">تم الإرسال</h1>
                <p className="text-muted-foreground mb-2">أرسلنا رابط إعادة تعيين كلمة المرور إلى:</p>
                <p className="text-primary font-bold mb-4" dir="ltr">{email}</p>
                <p className="text-xs text-muted-foreground mb-6">تحقق من صندوق بريدك ومجلد الرسائل غير المرغوب فيها (Spam).</p>
                <Link to="/login">
                  <Button variant="ghost" className="gap-2 text-primary">
                    <ArrowRight className="h-4 w-4" /> العودة لتسجيل الدخول
                  </Button>
                </Link>
              </>
            ) : (
              <>
                <Mail className="mx-auto mb-4 h-12 w-12 text-primary" />
                <h1 className="text-2xl font-display font-bold text-card-foreground mb-2">نسيت كلمة المرور؟</h1>
                <p className="text-sm text-muted-foreground mb-6">أدخل بريدك الإلكتروني وسنرسل لك رابط إعادة التعيين.</p>
                <form onSubmit={handleSubmit} className="space-y-4 text-right">
                  <div>
                    <Label htmlFor="email">البريد الإلكتروني</Label>
                    <Input id="email" type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required dir="ltr" />
                  </div>
                  <Button type="submit" className="w-full gradient-blue text-primary-foreground" disabled={loading}>
                    {loading ? "جاري الإرسال..." : "إرسال رابط إعادة التعيين"}
                  </Button>
                </form>
                <div className="mt-4">
                  <Link to="/login" className="text-sm text-primary hover:underline">العودة لتسجيل الدخول</Link>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default ForgotPassword;
