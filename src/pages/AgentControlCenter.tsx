import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useNavigate } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Bot, Play, RefreshCw, Shield, FileText, TrendingUp, Zap,
  CheckCircle, XCircle, Clock, Activity, ArrowLeftRight, Cpu,
  Search, Megaphone, HeadphonesIcon,
} from "lucide-react";
import { toast } from "@/hooks/use-toast";
import ReactMarkdown from "react-markdown";

interface AgentLog {
  id: string;
  agent_name: string;
  action: string;
  status: string;
  result: any;
  error_message: string | null;
  duration_ms: number | null;
  created_at: string;
}

interface AgentTask {
  id: string;
  from_agent: string;
  to_agent: string;
  task_type: string;
  payload: any;
  status: string;
  created_at: string;
  completed_at: string | null;
}

const AGENTS = [
  { id: "content", name: "وكيل المحتوى", icon: FileText, color: "text-primary", desc: "تحسين أوصاف المنتجات وSEO تلقائياً" },
  { id: "security", name: "وكيل الأمان", icon: Shield, color: "text-destructive", desc: "مراقبة الأمان واكتشاف التهديدات" },
  { id: "analytics", name: "وكيل التحليلات", icon: TrendingUp, color: "text-accent", desc: "تحليل الاتجاهات وتوقع النمو" },
  { id: "seo", name: "وكيل SEO", icon: Search, color: "text-primary", desc: "تدقيق SEO الشامل وتحسين الظهور في محركات البحث" },
  { id: "marketing", name: "وكيل التسويق", icon: Megaphone, color: "text-accent", desc: "تحليل الأداء التسويقي وتقسيم العملاء واستراتيجيات النمو" },
  { id: "support", name: "وكيل الدعم الفني", icon: HeadphonesIcon, color: "text-destructive", desc: "مراقبة رضا العملاء والطلبات المتأخرة والتنبيهات" },
];

// --- Result renderers for each agent type ---
const AgentResultContent = ({ agentId, result }: { agentId: string; result: any }) => {
  if (agentId === "content") {
    return (
      <div className="space-y-3">
        {result.improved_products?.length > 0 && (
          <div>
            <p className="text-sm font-medium text-foreground mb-1">منتجات تم تحسينها:</p>
            <div className="flex flex-wrap gap-2">
              {result.improved_products.map((p: string, i: number) => (
                <Badge key={i} variant="outline">{p}</Badge>
              ))}
            </div>
          </div>
        )}
        {result.seo_issues && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <StatBox label="بدون وصف" value={result.seo_issues.no_description} />
            <StatBox label="بدون صورة" value={result.seo_issues.no_image} />
            <StatBox label="اسم قصير" value={result.seo_issues.short_name} />
            <StatBox label="إجمالي المنتجات" value={result.seo_issues.total_products} />
          </div>
        )}
      </div>
    );
  }

  if (agentId === "security") {
    return (
      <div className="space-y-3">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <StatBox label="دخول 24 ساعة" value={result.total_logins_24h} />
          <StatBox label="مشبوهين" value={result.suspicious_users?.length || 0} className="text-destructive" />
          <StatBox label="غير محلولة" value={result.unresolved_events} />
          <StatBox label="عالية الخطورة" value={result.high_severity} className="text-destructive" />
        </div>
        {result.ai_summary && <AiBlock label="🤖 تحليل الذكاء الاصطناعي" content={result.ai_summary} />}
      </div>
    );
  }

  if (agentId === "analytics") {
    return (
      <div className="space-y-3">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <StatBox label="إيرادات الأسبوع" value={`$${Number(result.thisWeekRevenue || 0).toLocaleString()}`} className="text-primary" />
          <StatBox label="نمو الإيرادات" value={`${result.revenueGrowth}%`} className="text-accent" />
          <StatBox label="طلبات الأسبوع" value={result.thisWeekOrderCount} />
          <StatBox label="نمو الطلبات" value={`${result.orderGrowth}%`} className="text-accent" />
        </div>
        {result.topProducts?.length > 0 && (
          <div>
            <p className="text-sm font-medium text-foreground mb-2">أفضل المنتجات:</p>
            <div className="flex flex-wrap gap-2">
              {result.topProducts.map((p: any, i: number) => (
                <Badge key={i} variant="outline">{p.name} ({p.qty})</Badge>
              ))}
            </div>
          </div>
        )}
        {result.ai_insights && <AiBlock label="🧠 رؤى الذكاء الاصطناعي" content={result.ai_insights} />}
      </div>
    );
  }

  if (agentId === "seo") {
    return (
      <div className="space-y-3">
        <div className="flex items-center gap-3 mb-2">
          <span className="text-sm font-medium text-foreground">نقاط SEO:</span>
          <Badge variant={result.score >= 70 ? "outline" : "destructive"} className="text-lg px-3">
            {result.score}/100
          </Badge>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <StatBox label="منتجات بدون وصف" value={result.products?.missing_description} className="text-destructive" />
          <StatBox label="بدون صور" value={result.products?.missing_images} className="text-destructive" />
          <StatBox label="عناوين قصيرة" value={result.products?.short_titles} />
          <StatBox label="إجمالي المنتجات" value={result.products?.total_products} />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          <StatBox label="فئات بدون عربية" value={result.categories?.missing_arabic} />
          <StatBox label="متاجر بدون وصف" value={result.stores?.missing_description} />
          <StatBox label="متاجر بدون شعار" value={result.stores?.missing_logo} />
        </div>
        {result.ai_recommendations && <AiBlock label="🔍 توصيات SEO" content={result.ai_recommendations} />}
      </div>
    );
  }

  if (agentId === "marketing") {
    return (
      <div className="space-y-3">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <StatBox label="طلبات الشهر" value={result.monthly_orders} className="text-primary" />
          <StatBox label="إجمالي العملاء" value={result.total_customers} />
          <StatBox label="عملاء بقيمة عالية" value={result.high_value_customers} className="text-accent" />
          <StatBox label="عملاء معرضون للمغادرة" value={result.at_risk_customers} className="text-destructive" />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          <StatBox label="متوسط الإنفاق" value={`$${result.avg_customer_spend}`} />
          <StatBox label="منتجات مخزون منخفض" value={result.low_stock_alerts} className="text-destructive" />
          <StatBox label="منتجات في تخفيض" value={result.on_sale_count} />
        </div>
        {result.top_products?.length > 0 && (
          <div>
            <p className="text-sm font-medium text-foreground mb-2">أفضل المنتجات مبيعاً:</p>
            <div className="flex flex-wrap gap-2">
              {result.top_products.map((p: any, i: number) => (
                <Badge key={i} variant="outline">{p.name} ({p.sales})</Badge>
              ))}
            </div>
          </div>
        )}
        {result.top_cities?.length > 0 && (
          <div>
            <p className="text-sm font-medium text-foreground mb-2">أكبر المدن:</p>
            <div className="flex flex-wrap gap-2">
              {result.top_cities.map((c: any, i: number) => (
                <Badge key={i} variant="secondary">{c.city} ({c.count})</Badge>
              ))}
            </div>
          </div>
        )}
        {result.ai_strategy && <AiBlock label="📢 استراتيجية التسويق" content={result.ai_strategy} />}
      </div>
    );
  }

  if (agentId === "support") {
    return (
      <div className="space-y-3">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <StatBox label="طلبات معلقة" value={result.pending_orders} />
          <StatBox label="طلبات متأخرة (+48 ساعة)" value={result.stale_orders} className="text-destructive" />
          <StatBox label="إشعارات غير مقروءة" value={result.unread_notifications} />
          <StatBox label="أحداث أمنية" value={result.unresolved_security} className="text-destructive" />
        </div>
        {result.satisfaction && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <StatBox label="متوسط التقييم" value={`${result.satisfaction.avg_rating}/5`} className={result.satisfaction.avg_rating >= 4 ? "text-accent" : "text-destructive"} />
            <StatBox label="تقييمات إيجابية" value={result.satisfaction.high_ratings} className="text-accent" />
            <StatBox label="تقييمات سلبية" value={result.satisfaction.low_ratings} className="text-destructive" />
            <StatBox label="طلبات خدمة معلقة" value={result.pending_service_requests} />
          </div>
        )}
        {result.stale_order_numbers?.length > 0 && (
          <div>
            <p className="text-sm font-medium text-foreground mb-1">طلبات متأخرة:</p>
            <div className="flex flex-wrap gap-2">
              {result.stale_order_numbers.map((num: string, i: number) => (
                <Badge key={i} variant="destructive">{num}</Badge>
              ))}
            </div>
          </div>
        )}
        {result.ai_insights && <AiBlock label="🎧 رؤى الدعم الفني" content={result.ai_insights} />}
      </div>
    );
  }

  // Fallback
  return (
    <pre className="text-xs bg-secondary/30 p-3 rounded overflow-auto max-h-40">
      {JSON.stringify(result, null, 2)}
    </pre>
  );
};

const StatBox = ({ label, value, className }: { label: string; value: any; className?: string }) => (
  <div className="p-3 rounded bg-secondary/50">
    <p className="text-xs text-muted-foreground">{label}</p>
    <p className={`text-lg font-bold ${className || "text-foreground"}`}>{value}</p>
  </div>
);

const AiBlock = ({ label, content }: { label: string; content: string }) => (
  <div className="p-4 rounded-lg border border-border bg-card">
    <p className="text-xs text-muted-foreground mb-2">{label}:</p>
    <div className="prose prose-sm text-foreground max-w-none">
      <ReactMarkdown>{content}</ReactMarkdown>
    </div>
  </div>
);

const AgentControlCenter = () => {
  const { user, isAdmin, isSuperAdmin } = useAuth();
  const navigate = useNavigate();
  const [logs, setLogs] = useState<AgentLog[]>([]);
  const [tasks, setTasks] = useState<AgentTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [runningAgents, setRunningAgents] = useState<Set<string>>(new Set());
  const [latestResults, setLatestResults] = useState<Record<string, any>>({});

  useEffect(() => {
    if (!user || (!isAdmin && !isSuperAdmin)) {
      navigate("/admin-login");
      return;
    }
    fetchData();

    const channel = supabase
      .channel("agent-logs-realtime")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "agent_logs" }, (payload) => {
        const newLog = payload.new as AgentLog;
        setLogs((prev) => [newLog, ...prev.slice(0, 99)]);
        if (newLog.status === "completed" || newLog.status === "failed") {
          setRunningAgents((prev) => {
            const next = new Set(prev);
            next.delete(newLog.agent_name);
            return next;
          });
        }
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [user]);

  const fetchData = async () => {
    setLoading(true);
    const [{ data: logsData }, { data: tasksData }] = await Promise.all([
      supabase.from("agent_logs").select("*").order("created_at", { ascending: false }).limit(100),
      supabase.from("agent_tasks").select("*").order("created_at", { ascending: false }).limit(50),
    ]);
    setLogs((logsData as AgentLog[]) || []);
    setTasks((tasksData as AgentTask[]) || []);

    const results: Record<string, any> = {};
    for (const agent of AGENTS) {
      const latest = (logsData as AgentLog[])?.find(
        (l) => l.agent_name === `${agent.id}-agent` && l.status === "completed" && l.result
      );
      if (latest) results[agent.id] = latest;
    }
    setLatestResults(results);
    setLoading(false);
  };

  const runAgent = async (agentId: string) => {
    setRunningAgents((prev) => new Set(prev).add(`${agentId}-agent`));
    toast({ title: `🤖 جاري تشغيل ${AGENTS.find((a) => a.id === agentId)?.name}...` });

    try {
      const { error } = await supabase.functions.invoke(`agent-${agentId}`);
      if (error) throw error;
      toast({ title: "✅ تم التنفيذ بنجاح" });
      fetchData();
    } catch (err: any) {
      toast({ title: "خطأ", description: err.message, variant: "destructive" });
      setRunningAgents((prev) => {
        const next = new Set(prev);
        next.delete(`${agentId}-agent`);
        return next;
      });
    }
  };

  const runOrchestrator = async () => {
    setRunningAgents(new Set(AGENTS.map((a) => `${a.id}-agent`).concat(["orchestrator"])));
    toast({ title: "🧠 جاري تشغيل المنسق - جميع الوكلاء..." });

    try {
      const { error } = await supabase.functions.invoke("agent-orchestrator", {
        body: { agents: AGENTS.map((a) => a.id) },
      });
      if (error) throw error;
      toast({ title: "✅ اكتمل دور التنسيق" });
      fetchData();
    } catch (err: any) {
      toast({ title: "خطأ", description: err.message, variant: "destructive" });
    } finally {
      setRunningAgents(new Set());
    }
  };

  const statusIcon = (status: string) => {
    switch (status) {
      case "completed": return <CheckCircle className="h-4 w-4 text-accent" />;
      case "failed": return <XCircle className="h-4 w-4 text-destructive" />;
      case "running": return <Clock className="h-4 w-4 text-primary animate-spin" />;
      default: return <Clock className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const getAgentStatus = (agentId: string) => {
    if (runningAgents.has(`${agentId}-agent`)) return "running";
    const latest = logs.find((l) => l.agent_name === `${agentId}-agent`);
    return latest?.status || "idle";
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="h-8 w-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background" dir="rtl">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <Cpu className="h-8 w-8 text-primary" />
            <div>
              <h1 className="text-2xl font-bold text-foreground">🤖 مركز التحكم بالوكلاء الذكيين</h1>
              <p className="text-sm text-muted-foreground">Multi-Agent System — {AGENTS.length} وكلاء متخصصين يعملون بتنسيق تام</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button onClick={fetchData} variant="outline" size="sm" className="gap-2">
              <RefreshCw className="h-4 w-4" />
              تحديث
            </Button>
            <Button onClick={runOrchestrator} className="gap-2" disabled={runningAgents.size > 0}>
              <Zap className="h-4 w-4" />
              تشغيل جميع الوكلاء
            </Button>
          </div>
        </div>

        {/* Agent Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {AGENTS.map((agent) => {
            const status = getAgentStatus(agent.id);
            const latest = latestResults[agent.id];
            return (
              <Card key={agent.id} className="relative overflow-hidden">
                {status === "running" && (
                  <div className="absolute top-0 left-0 right-0 h-1 bg-primary animate-pulse" />
                )}
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <agent.icon className={`h-5 w-5 ${agent.color}`} />
                      <CardTitle className="text-sm">{agent.name}</CardTitle>
                    </div>
                    <Badge variant={status === "completed" ? "outline" : status === "running" ? "default" : status === "failed" ? "destructive" : "secondary"}>
                      {status === "completed" ? "✓ نشط" : status === "running" ? "⟳ يعمل" : status === "failed" ? "✗ خطأ" : "⏸ خامل"}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-xs text-muted-foreground">{agent.desc}</p>
                  {latest && (
                    <div className="text-xs text-muted-foreground">
                      آخر تشغيل: {new Date(latest.created_at).toLocaleString("ar-MA")}
                      {latest.duration_ms && <span className="mr-2">({(latest.duration_ms / 1000).toFixed(1)}s)</span>}
                    </div>
                  )}
                  <Button
                    size="sm"
                    className="w-full gap-2"
                    onClick={() => runAgent(agent.id)}
                    disabled={runningAgents.has(`${agent.id}-agent`)}
                  >
                    {runningAgents.has(`${agent.id}-agent`) ? (
                      <><Clock className="h-4 w-4 animate-spin" />جاري التشغيل...</>
                    ) : (
                      <><Play className="h-4 w-4" />تشغيل</>
                    )}
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <Tabs defaultValue="results" className="space-y-4">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="results" className="gap-2"><Bot className="h-4 w-4" />نتائج الوكلاء</TabsTrigger>
            <TabsTrigger value="logs" className="gap-2"><Activity className="h-4 w-4" />سجل النشاط</TabsTrigger>
            <TabsTrigger value="communication" className="gap-2"><ArrowLeftRight className="h-4 w-4" />التواصل بين الوكلاء</TabsTrigger>
          </TabsList>

          {/* Agent Results */}
          <TabsContent value="results" className="space-y-4">
            {AGENTS.map((agent) => {
              const latest = latestResults[agent.id];
              if (!latest?.result) return null;
              return (
                <Card key={agent.id}>
                  <CardHeader>
                    <CardTitle className="text-sm flex items-center gap-2">
                      <agent.icon className={`h-4 w-4 ${agent.color}`} />
                      نتائج {agent.name}
                      <span className="text-xs text-muted-foreground mr-auto">
                        {new Date(latest.created_at).toLocaleString("ar-MA")}
                      </span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <AgentResultContent agentId={agent.id} result={latest.result} />
                  </CardContent>
                </Card>
              );
            })}
            {Object.keys(latestResults).length === 0 && (
              <p className="text-center text-muted-foreground py-12">لا توجد نتائج بعد. شغّل الوكلاء لرؤية النتائج.</p>
            )}
          </TabsContent>

          {/* Activity Log */}
          <TabsContent value="logs">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">📝 سجل نشاط الوكلاء</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>الوكيل</TableHead>
                      <TableHead>الإجراء</TableHead>
                      <TableHead>الحالة</TableHead>
                      <TableHead>المدة</TableHead>
                      <TableHead>التاريخ</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {logs.map((log) => (
                      <TableRow key={log.id}>
                        <TableCell className="font-medium">{log.agent_name}</TableCell>
                        <TableCell className="text-xs">{log.action}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            {statusIcon(log.status)}
                            <span className="text-xs">{log.status}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-xs">
                          {log.duration_ms ? `${(log.duration_ms / 1000).toFixed(1)}s` : "-"}
                        </TableCell>
                        <TableCell className="text-xs">{new Date(log.created_at).toLocaleString("ar-MA")}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Inter-Agent Communication */}
          <TabsContent value="communication">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm flex items-center gap-2">
                  <ArrowLeftRight className="h-4 w-4" />
                  رسائل بين الوكلاء
                </CardTitle>
              </CardHeader>
              <CardContent>
                {tasks.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">لا توجد رسائل بعد بين الوكلاء</p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>من</TableHead>
                        <TableHead>إلى</TableHead>
                        <TableHead>نوع المهمة</TableHead>
                        <TableHead>الحالة</TableHead>
                        <TableHead>التاريخ</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {tasks.map((task) => (
                        <TableRow key={task.id}>
                          <TableCell><Badge variant="outline">{task.from_agent}</Badge></TableCell>
                          <TableCell><Badge variant="outline">{task.to_agent}</Badge></TableCell>
                          <TableCell className="text-xs font-mono">{task.task_type}</TableCell>
                          <TableCell>
                            <Badge variant={task.status === "completed" ? "outline" : "default"}>
                              {task.status === "completed" ? "✓" : "⏳"} {task.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-xs">{new Date(task.created_at).toLocaleString("ar-MA")}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
      <Footer />
    </div>
  );
};

export default AgentControlCenter;
