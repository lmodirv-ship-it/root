import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Cookie } from "lucide-react";

type Choice = "accept" | "reject";
const STORAGE_KEY = "cookie_consent";

export default function CookieConsent() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (!stored) setVisible(true);
    } catch {
      setVisible(true);
    }
  }, []);

  const handle = (choice: Choice) => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ choice, ts: Date.now() }),
      );
    } catch {}
    if (typeof window !== "undefined" && typeof window.gtag === "function") {
      const granted = choice === "accept" ? "granted" : "denied";
      window.gtag("consent", "update", {
        ad_storage: granted,
        ad_user_data: granted,
        ad_personalization: granted,
        analytics_storage: granted,
      });
    }
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-live="polite"
      aria-label="Cookie consent"
      className="fixed bottom-4 inset-x-4 md:inset-x-auto md:right-4 md:max-w-md z-[60] bg-card text-card-foreground border border-border rounded-xl shadow-2xl p-5 backdrop-blur"
    >
      <div className="flex items-start gap-3">
        <Cookie className="w-6 h-6 text-primary shrink-0 mt-0.5" />
        <div className="space-y-3 flex-1">
          <div>
            <h3 className="font-bold text-base mb-1">نحترم خصوصيتك</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              نستعمل ملفات تعريف الارتباط (cookies) لتحليل الزيارات وتحسين تجربتك. اختر "قبول" لتفعيل التتبع أو "رفض" للاكتفاء بالأساسيات.
            </p>
          </div>
          <div className="flex gap-2">
            <Button size="sm" onClick={() => handle("accept")} className="flex-1">
              قبول
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => handle("reject")}
              className="flex-1"
            >
              رفض
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
