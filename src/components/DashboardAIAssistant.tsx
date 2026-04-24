import { useState, useRef, useEffect, useCallback } from "react";
import { Bot, Send, X, Loader2, Sparkles, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";

interface Message {
  role: "user" | "assistant";
  content: string;
  action?: any;
}

interface Props {
  context: "staff" | "admin" | "super_admin" | "supervisor" | "supplier" | "warehouse";
  onActionExecuted?: () => void;
}

const quickCommands: Record<string, { label: string; command: string }[]> = {
  staff: [
    { label: "معالجة الطلبات المعلقة", command: "قم بمعالجة جميع الطلبات المعلقة" },
    { label: "تنبيهات المخزون", command: "أعطني تنبيهات المخزون المنخفض" },
    { label: "استيراد منتجات", command: "استورد 3 منتجات تلقائياً من الويب" },
  ],
  admin: [
    { label: "تقرير الإيرادات", command: "أعطني تقرير الإيرادات" },
    { label: "استيراد منتجات", command: "استورد منتجات إلكترونيات تلقائياً" },
    { label: "مخزون منخفض", command: "ما المنتجات ذات المخزون المنخفض؟" },
  ],
  super_admin: [
    { label: "تقرير شامل", command: "أعطني تقرير شامل عن النظام" },
    { label: "استيراد منتجات", command: "استورد 5 منتجات تلقائياً من الويب" },
    { label: "تنبيهات المخزون", command: "تنبيهات المخزون المنخفض" },
  ],
  supervisor: [
    { label: "حالة الطلبات", command: "أعطني ملخص حالة الطلبات" },
    { label: "إحصائيات المنتجات", command: "إحصائيات المنتجات" },
    { label: "مخزون منخفض", command: "المنتجات ذات المخزون المنخفض" },
  ],
  supplier: [
    { label: "إحصائيات الطلبات", command: "إحصائيات طلباتي" },
    { label: "تحديث المخزون", command: "ما المنتجات التي تحتاج تحديث مخزون؟" },
    { label: "تقرير الإيرادات", command: "تقرير إيراداتي" },
  ],
  warehouse: [
    { label: "طلبات بحاجة تجهيز", command: "ما الطلبات التي تحتاج تجهيز؟" },
    { label: "تنبيهات المخزون", command: "تنبيهات المخزون في المستودع" },
    { label: "إحصائيات", command: "إحصائيات المستودع" },
  ],
};

const contextLabels: Record<string, string> = {
  staff: "مساعد الموظفين",
  admin: "مساعد المدير",
  super_admin: "مساعد المدير العام",
  supervisor: "مساعد المُسَيِّر",
  supplier: "مساعد المورد",
  warehouse: "مساعد المستودع",
};

const DashboardAIAssistant = ({ context, onActionExecuted }: Props) => {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    if (open && inputRef.current) inputRef.current.focus();
  }, [open]);

  const send = useCallback(
    async (text?: string) => {
      const msg = text || input.trim();
      if (!msg || loading) return;
      setInput("");
      setMessages((prev) => [...prev, { role: "user", content: msg }]);
      setLoading(true);

      try {
        const { data: { session } } = await supabase.auth.getSession();
        const res = await fetch(
          `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/dashboard-assistant`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${session?.access_token}`,
            },
            body: JSON.stringify({ command: msg, context }),
          }
        );

        const data = await res.json();
        if (data.success) {
          setMessages((prev) => [
            ...prev,
            {
              role: "assistant",
              content: data.message || "تم تنفيذ الأمر",
              action: data.action,
            },
          ]);
          if (data.action?.success) {
            toast({ title: "✅ تم التنفيذ", description: data.action.message });
            onActionExecuted?.();
          }
        } else {
          setMessages((prev) => [
            ...prev,
            { role: "assistant", content: data.error || "حدث خطأ" },
          ]);
        }
      } catch (e) {
        setMessages((prev) => [
          ...prev,
          { role: "assistant", content: "حدث خطأ في الاتصال" },
        ]);
      } finally {
        setLoading(false);
      }
    },
    [input, loading, context, onActionExecuted]
  );

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-20 left-4 z-50 flex items-center gap-2 rounded-full bg-primary px-4 py-3 text-primary-foreground shadow-lg hover:shadow-xl transition-all hover:scale-105 animate-pulse"
      >
        <Bot className="h-5 w-5" />
        <span className="text-sm font-bold hidden sm:inline">وكيل ذكي</span>
      </button>
    );
  }

  return (
    <div className="fixed bottom-4 left-4 z-50 w-[360px] max-h-[520px] flex flex-col rounded-2xl border border-border bg-card shadow-2xl overflow-hidden" dir="rtl">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-primary text-primary-foreground">
        <div className="flex items-center gap-2">
          <Bot className="h-5 w-5" />
          <span className="font-bold text-sm">{contextLabels[context]}</span>
          <Sparkles className="h-3 w-3 opacity-70" />
        </div>
        <button onClick={() => setOpen(false)} className="hover:bg-primary-foreground/20 rounded-full p-1">
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Quick commands */}
      {messages.length === 0 && (
        <div className="p-3 space-y-2 border-b border-border">
          <p className="text-xs text-muted-foreground flex items-center gap-1">
            <Zap className="h-3 w-3" /> أوامر سريعة
          </p>
          <div className="flex flex-wrap gap-1.5">
            {(quickCommands[context] || []).map((cmd) => (
              <button
                key={cmd.label}
                onClick={() => send(cmd.command)}
                className="text-xs px-2.5 py-1.5 rounded-full bg-secondary text-secondary-foreground hover:bg-primary/10 hover:text-primary transition-colors border border-border"
              >
                {cmd.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-3 space-y-3 min-h-[200px] max-h-[320px]">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === "user" ? "justify-start" : "justify-end"}`}>
            <div
              className={`max-w-[85%] rounded-xl px-3 py-2 text-sm ${
                m.role === "user"
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary text-secondary-foreground"
              }`}
            >
              <p className="whitespace-pre-wrap leading-relaxed">{m.content}</p>
              {m.action && !m.action.error && (
                <div className="mt-2 pt-2 border-t border-border/30">
                  {m.action.products && (
                    <div className="space-y-1">
                      {m.action.products.slice(0, 5).map((p: any) => (
                        <div key={p.id} className="flex justify-between text-xs">
                          <span className="truncate flex-1">{p.name}</span>
                          <Badge variant="destructive" className="text-[10px] mr-1">{p.stock}</Badge>
                        </div>
                      ))}
                      {m.action.count > 5 && (
                        <p className="text-[10px] opacity-70">+{m.action.count - 5} أخرى</p>
                      )}
                    </div>
                  )}
                  {m.action.processed && (
                    <Badge className="bg-green-500/20 text-green-400 border-0 text-[10px]">
                      ✅ {m.action.processed} طلب تمت معالجته
                    </Badge>
                  )}
                  {m.action.total_revenue !== undefined && (
                    <Badge className="bg-green-500/20 text-green-400 border-0 text-[10px]">
                      💰 ${m.action.total_revenue.toFixed(0)}
                    </Badge>
                  )}
                  {m.action.total !== undefined && m.action.pending !== undefined && (
                    <div className="flex gap-1 flex-wrap">
                      <Badge variant="secondary" className="text-[10px]">إجمالي: {m.action.total}</Badge>
                      <Badge variant="destructive" className="text-[10px]">معلق: {m.action.pending}</Badge>
                      <Badge className="bg-green-500/20 text-green-400 border-0 text-[10px]">مسلّم: {m.action.delivered}</Badge>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-end">
            <div className="bg-secondary rounded-xl px-4 py-2">
              <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
            </div>
          </div>
        )}
      </div>

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
        className="flex items-center gap-2 p-3 border-t border-border"
      >
        <Input
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="اكتب أمراً... مثل: عالج الطلبات المعلقة"
          className="flex-1 text-sm"
          disabled={loading}
        />
        <Button type="submit" size="icon" disabled={loading || !input.trim()} className="shrink-0 h-9 w-9">
          <Send className="h-4 w-4" />
        </Button>
      </form>
    </div>
  );
};

export default DashboardAIAssistant;
