import { useState } from "react";
import { useLocation, Link } from "react-router-dom";
import { Mail, RefreshCw, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

const VerifyEmail = () => {
  const location = useLocation();
  const emailFromState = (location.state as any)?.email || "";
  const [email, setEmail] = useState(emailFromState);
  const [resending, setResending] = useState(false);
  const [resent, setResent] = useState(false);

  const handleResend = async () => {
    if (!email.trim()) {
      toast({ title: "خطأ", description: "أدخل بريدك الإلكتروني", variant: "destructive" });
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
      setResent(true);
      toast({ title: "تم الإرسال", description: "تم إعادة إرسال رسالة التفعيل إلى بريدك الإلكتروني." });
    } catch (error: any) {
      const msg = error?.message?.toLowerCase() || "";
      if (msg.includes("rate limit") || msg.includes("too many")) {
        toast({ title: "خطأ", description: "محاولات كثيرة. حاول مرة أخرى بعد قليل.", variant: "destructive" });
      } else {
        toast({ title: "خطأ", description: "فشل إرسال رسالة التفعيل. حاول مرة أخرى.", variant: "destructive" });
      }
    } finally {
      setResending(false);
    }
  };

  return (
    <div dir="rtl" className="flex min-h-screen flex-col bg-background">
      <Navbar />
      <div className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-md animate-fade-in">
          <div className="rounded-xl border border-border bg-card p-8 shadow-sm text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
              <Mail className="h-8 w-8 text-primary" />
            </div>
            <h1 className="text-2xl font-display font-bold text-card-foreground mb-2">تحقق من بريدك الإلكتروني</h1>
            <p className="text-muted-foreground mb-2">
              تم إنشاء حسابك بنجاح! أرسلنا رسالة تفعيل إلى:
            </p>
            {emailFromState && (
              <p className="text-primary font-bold text-lg mb-4" dir="ltr">{emailFromState}</p>
            )}
            <div className="rounded-lg bg-secondary/50 p-4 mb-6 text-sm text-muted-foreground space-y-2">
              <p>📧 افتح بريدك الإلكتروني</p>
              <p>🔗 اضغط على رابط التفعيل في الرسالة</p>
              <p>✅ بعد التفعيل يمكنك تسجيل الدخول</p>
            </div>

            <div className="space-y-4">
              <div className="border-t border-border pt-4">
                <p className="text-sm text-muted-foreground mb-3">لم تصلك الرسالة؟</p>
                {!emailFromState && (
                  <div className="mb-3">
                    <Label htmlFor="resend-email" className="text-right block mb-1">بريدك الإلكتروني</Label>
                    <Input
                      id="resend-email"
                      type="email"
                      placeholder="example@email.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      dir="ltr"
                    />
                  </div>
                )}
                <Button
                  onClick={handleResend}
                  disabled={resending}
                  variant="outline"
                  className="w-full gap-2"
                >
                  {resending ? (
                    <>
                      <RefreshCw className="h-4 w-4 animate-spin" />
                      جاري الإرسال...
                    </>
                  ) : resent ? (
                    <>
                      <CheckCircle2 className="h-4 w-4 text-green-500" />
                      تم الإرسال — أعد الإرسال مجدداً
                    </>
                  ) : (
                    <>
                      <RefreshCw className="h-4 w-4" />
                      إعادة إرسال رسالة التفعيل
                    </>
                  )}
                </Button>
              </div>

              <p className="text-xs text-muted-foreground">
                تحقق من مجلد الرسائل غير المرغوب فيها (Spam) إذا لم تجد الرسالة.
              </p>

              <Link to="/login">
                <Button variant="ghost" className="w-full text-primary">
                  العودة لتسجيل الدخول
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default VerifyEmail;
