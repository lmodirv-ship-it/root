import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2, CheckCircle2, XCircle, ExternalLink, PlayCircle } from "lucide-react";

type Step = "idle" | "creating" | "awaiting_approval" | "capturing" | "waiting_webhook" | "verifying" | "done" | "failed";

interface Checks {
  session_paid: boolean;
  payment_completed: boolean;
  order_created: boolean;
  items_inserted: boolean;
  webhook_seen: boolean;
}

interface Result {
  passed: boolean;
  checks: Checks;
  session: any;
  payment: any;
  order: any;
  items: any[];
}

const PROJECT_ID = import.meta.env.VITE_SUPABASE_PROJECT_ID as string;

const PayPalE2ETest = () => {
  const [step, setStep] = useState<Step>("idle");
  const [orderId, setOrderId] = useState<string | null>(null);
  const [approveUrl, setApproveUrl] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [logs, setLogs] = useState<string[]>([]);

  const log = (m: string) => setLogs((p) => [...p, `[${new Date().toLocaleTimeString()}] ${m}`]);

  const reset = () => {
    setStep("idle"); setOrderId(null); setApproveUrl(null);
    setResult(null); setError(null); setLogs([]);
  };

  const runFlow = async () => {
    reset();
    try {
      // 1. CREATE
      setStep("creating"); log("📦 إنشاء طلب PayPal…");
      const { data: created, error: cErr } = await supabase.functions.invoke("paypal-e2e-test", {
        body: { phase: "create" },
      });
      if (cErr || created?.error) throw new Error(created?.error || cErr?.message);
      setOrderId(created.order_id);
      setApproveUrl(created.approve_url);
      log(`✅ Order: ${created.order_id}`);

      // 2. AWAIT APPROVAL via popup
      setStep("awaiting_approval"); log("🔐 افتح نافذة الموافقة في PayPal Sandbox…");
      const popup = window.open(created.approve_url, "paypal_approve", "width=500,height=700");
      if (!popup) throw new Error("Popup blocked — اسمح بالنوافذ المنبثقة");

      await new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(() => {
          try { popup.close(); } catch {}
          reject(new Error("انتهت المهلة (5 دقائق)"));
        }, 5 * 60 * 1000);
        const iv = setInterval(() => {
          if (popup.closed) { clearInterval(iv); clearTimeout(timeout); resolve(); }
        }, 800);
      });
      log("✅ تم إغلاق نافذة الموافقة");

      // 3. CAPTURE
      setStep("capturing"); log("💳 محاولة الـ capture…");
      const { data: cap, error: capErr } = await supabase.functions.invoke("paypal-e2e-test", {
        body: { phase: "capture", order_id: created.order_id },
      });
      if (capErr || cap?.error) throw new Error(cap?.error || capErr?.message);
      log(`✅ Capture: ${cap.capture_id} — Order #${cap.order_number}`);

      // 4. WAIT FOR WEBHOOK
      setStep("waiting_webhook"); log("⏳ انتظار الـ webhook (10ث)…");
      await new Promise((r) => setTimeout(r, 10000));

      // 5. VERIFY
      setStep("verifying"); log("🔍 التحقق من قاعدة البيانات…");
      const { data: ver, error: vErr } = await supabase.functions.invoke("paypal-e2e-test", {
        body: { phase: "verify", order_id: created.order_id },
      });
      if (vErr || ver?.error) throw new Error(ver?.error || vErr?.message);
      setResult(ver as Result);
      setStep(ver.passed ? "done" : "failed");
      log(ver.passed ? "🎉 جميع الفحوصات نجحت" : "⚠️ بعض الفحوصات فشلت");
      ver.passed ? toast.success("E2E Test passed") : toast.warning("Some checks failed");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Unknown";
      setError(msg); setStep("failed"); log(`❌ ${msg}`); toast.error(msg);
    }
  };

  const stepLabel: Record<Step, string> = {
    idle: "جاهز", creating: "إنشاء الطلب…", awaiting_approval: "بانتظار الموافقة…",
    capturing: "Capture…", waiting_webhook: "انتظار Webhook…", verifying: "التحقق…",
    done: "نجح ✓", failed: "فشل ✗",
  };

  const busy = !["idle", "done", "failed"].includes(step);

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="mx-auto max-w-4xl space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">PayPal E2E Test</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Create → Approve → Capture → Webhook → Verify (Sandbox)
          </p>
        </div>

        <Card className="p-6 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3">
              <Badge variant={step === "done" ? "default" : step === "failed" ? "destructive" : "secondary"}>
                {stepLabel[step]}
              </Badge>
              {orderId && (
                <code className="text-xs text-muted-foreground bg-muted px-2 py-1 rounded">
                  {orderId}
                </code>
              )}
            </div>
            <div className="flex gap-2">
              <Button onClick={runFlow} disabled={busy} size="lg">
                {busy ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <PlayCircle className="h-4 w-4 mr-2" />}
                Run Full Flow
              </Button>
              {(step === "done" || step === "failed") && (
                <Button variant="outline" onClick={reset}>إعادة</Button>
              )}
            </div>
          </div>

          {step === "awaiting_approval" && approveUrl && (
            <div className="p-3 rounded border border-border bg-muted/30 text-sm">
              النافذة المنبثقة لم تفتح؟{" "}
              <a href={approveUrl} target="_blank" rel="noreferrer" className="text-primary underline inline-flex items-center gap-1">
                افتح يدوياً <ExternalLink className="h-3 w-3" />
              </a>{" "}— أغلقها بعد الموافقة لمتابعة التدفق.
            </div>
          )}

          {error && (
            <div className="p-3 rounded border border-destructive/40 bg-destructive/10 text-sm text-destructive">
              {error}
            </div>
          )}
        </Card>

        {logs.length > 0 && (
          <Card className="p-4">
            <h3 className="text-sm font-semibold mb-2 text-foreground">Logs</h3>
            <div className="font-mono text-xs space-y-1 max-h-60 overflow-auto">
              {logs.map((l, i) => <div key={i} className="text-muted-foreground">{l}</div>)}
            </div>
          </Card>
        )}

        {result && (
          <Card className="p-6 space-y-4">
            <h3 className="text-lg font-semibold text-foreground">نتائج الفحص</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {Object.entries(result.checks).map(([k, v]) => (
                <div key={k} className="flex items-center gap-2 p-2 rounded border border-border">
                  {v ? <CheckCircle2 className="h-4 w-4 text-primary" /> : <XCircle className="h-4 w-4 text-destructive" />}
                  <span className="text-sm text-foreground">{k}</span>
                </div>
              ))}
            </div>

            {result.order && (
              <div className="space-y-2 pt-2 border-t border-border">
                <h4 className="text-sm font-semibold text-foreground">سجلات قاعدة البيانات</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <Row label="Order #" value={result.order.order_number} />
                  <Row label="Status" value={result.order.status} />
                  <Row label="Total" value={`$${result.order.total}`} />
                  <Row label="Method" value={result.order.payment_method} />
                  <Row label="Capture ID" value={result.payment?.paypal_capture_id || "—"} />
                  <Row label="Items" value={String(result.items?.length || 0)} />
                </div>
                <div className="flex flex-wrap gap-2 pt-2">
                  <a href={`https://supabase.com/dashboard/project/${PROJECT_ID}/editor`} target="_blank" rel="noreferrer">
                    <Button variant="outline" size="sm">
                      <ExternalLink className="h-3 w-3 mr-1" /> Backend
                    </Button>
                  </a>
                  <a href={`/order-confirmation?order_id=${result.order.id}`} target="_blank" rel="noreferrer">
                    <Button variant="outline" size="sm">
                      <ExternalLink className="h-3 w-3 mr-1" /> Order Page
                    </Button>
                  </a>
                </div>
              </div>
            )}
          </Card>
        )}
      </div>
    </div>
  );
};

const Row = ({ label, value }: { label: string; value: string }) => (
  <div className="flex justify-between p-2 rounded bg-muted/30">
    <span className="text-muted-foreground">{label}</span>
    <code className="text-foreground">{value}</code>
  </div>
);

export default PayPalE2ETest;
