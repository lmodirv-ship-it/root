import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, XCircle, Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

interface UrlResult {
  url: string;
  ok: boolean;
  status: number;
  found: Record<string, boolean>;
  hasGtagLoader: boolean;
  error?: string;
}

interface VerifyResponse {
  success: boolean;
  all_tags_present: boolean;
  expected_ids: string[];
  checked_at: string;
  results: UrlResult[];
}

const DEFAULT_URLS = [
  "https://souk-hn.lovable.app",
  "https://hn-driver.online",
  "https://www.hn-driver.online",
];

export default function VerifyGATags() {
  const [urlsText, setUrlsText] = useState(DEFAULT_URLS.join("\n"));
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<VerifyResponse | null>(null);

  const runCheck = async () => {
    setLoading(true);
    setData(null);
    try {
      const urls = urlsText
        .split("\n")
        .map((u) => u.trim())
        .filter(Boolean);
      const { data: res, error } = await supabase.functions.invoke<VerifyResponse>(
        "verify-ga-tags",
        { body: { urls } },
      );
      if (error) throw error;
      setData(res!);
      toast[res!.all_tags_present ? "success" : "error"](
        res!.all_tags_present
          ? "كل المعرفات موجودة ✓"
          : "بعض المعرفات ناقصة",
      );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "خطأ في الفحص");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <ShieldCheck className="w-8 h-8 text-primary" />
          <div>
            <h1 className="text-2xl font-bold">فحص GA4 Tags</h1>
            <p className="text-sm text-muted-foreground">
              تحقق من وجود معرفات Google Analytics على النسخة المباشرة
            </p>
          </div>
        </div>

        <Card className="p-6 space-y-4">
          <label className="text-sm font-medium">URLs (واحد في كل سطر)</label>
          <textarea
            value={urlsText}
            onChange={(e) => setUrlsText(e.target.value)}
            rows={4}
            className="w-full p-3 rounded-md border border-border bg-background font-mono text-sm"
          />
          <Button onClick={runCheck} disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 me-2 animate-spin" /> جاري الفحص...
              </>
            ) : (
              "تشغيل الفحص"
            )}
          </Button>
        </Card>

        {data && (
          <Card className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">النتائج</h2>
              <Badge variant={data.all_tags_present ? "default" : "destructive"}>
                {data.all_tags_present ? "كل شيء سليم" : "يوجد نقص"}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              {new Date(data.checked_at).toLocaleString()}
            </p>
            {data.results.map((r) => (
              <div key={r.url} className="border border-border rounded-md p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <a
                    href={r.url}
                    target="_blank"
                    rel="noreferrer"
                    className="font-mono text-sm text-primary hover:underline"
                  >
                    {r.url}
                  </a>
                  <Badge variant={r.ok ? "secondary" : "destructive"}>
                    HTTP {r.status || "ERR"}
                  </Badge>
                </div>
                {r.error && <p className="text-sm text-destructive">{r.error}</p>}
                <div className="flex flex-wrap gap-2">
                  {data.expected_ids.map((id) => (
                    <div
                      key={id}
                      className="flex items-center gap-1.5 text-sm px-2 py-1 rounded bg-muted"
                    >
                      {r.found[id] ? (
                        <CheckCircle2 className="w-4 h-4 text-green-500" />
                      ) : (
                        <XCircle className="w-4 h-4 text-destructive" />
                      )}
                      <span className="font-mono">{id}</span>
                    </div>
                  ))}
                  <div className="flex items-center gap-1.5 text-sm px-2 py-1 rounded bg-muted">
                    {r.hasGtagLoader ? (
                      <CheckCircle2 className="w-4 h-4 text-green-500" />
                    ) : (
                      <XCircle className="w-4 h-4 text-destructive" />
                    )}
                    <span>gtag.js loader</span>
                  </div>
                </div>
              </div>
            ))}
          </Card>
        )}
      </div>
    </div>
  );
}
