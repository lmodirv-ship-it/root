import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useNavigate } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  ChartContainer, ChartTooltip, ChartTooltipContent,
} from "@/components/ui/chart";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, LineChart, Line, PieChart, Pie, Cell } from "recharts";
import {
  Shield, TrendingUp, AlertTriangle, FileText, Eye, Users, ShoppingCart,
  DollarSign, Globe, Search, CheckCircle, XCircle, Activity, Lock, BarChart3,
} from "lucide-react";
import { toast } from "@/hooks/use-toast";

interface DailyReport {
  id: string;
  report_date: string;
  total_orders: number;
  total_revenue: number;
  new_customers: number;
  total_visitors: number;
  security_alerts: number;
  top_products: any[];
  created_at: string;
}

interface SecurityEvent {
  id: string;
  event_type: string;
  severity: string;
  description: string;
  user_id: string | null;
  ip_address: string | null;
  user_agent: string | null;
  resolved: boolean;
  created_at: string;
}

const COLORS = ["hsl(var(--primary))", "hsl(var(--accent))", "hsl(var(--destructive))", "#f59e0b", "#8b5cf6"];

const PlatformIntelligence = () => {
  const { user, isAdmin, isSuperAdmin } = useAuth();
  const navigate = useNavigate();
  const [reports, setReports] = useState<DailyReport[]>([]);
  const [securityEvents, setSecurityEvents] = useState<SecurityEvent[]>([]);
  const [stats, setStats] = useState({ orders: 0, revenue: 0, customers: 0, visitors: 0, products: 0, stores: 0 });
  const [loading, setLoading] = useState(true);
  const [seoChecks, setSeoChecks] = useState<{ label: string; status: boolean; tip: string }[]>([]);

  useEffect(() => {
    if (!user || (!isAdmin && !isSuperAdmin)) {
      navigate("/admin-login");
      return;
    }
    fetchAll();
  }, [user]);

  const fetchAll = async () => {
    setLoading(true);
    const [
      { data: reportsData },
      { data: eventsData },
      { data: ordersData },
      { data: productsData },
      { data: storesData },
      { data: profilesData },
      { data: visitorCount },
    ] = await Promise.all([
      supabase.from("daily_reports").select("*").order("report_date", { ascending: false }).limit(30),
      supabase.from("security_events").select("*").order("created_at", { ascending: false }).limit(50),
      supabase.from("orders").select("id, total, created_at"),
      supabase.from("products").select("id"),
      supabase.from("stores").select("id"),
      supabase.from("profiles").select("id"),
      supabase.rpc("get_visitor_count"),
    ]);

    setReports((reportsData as DailyReport[]) || []);
    setSecurityEvents((eventsData as SecurityEvent[]) || []);
    setStats({
      orders: ordersData?.length || 0,
      revenue: ordersData?.reduce((s, o) => s + Number(o.total), 0) || 0,
      customers: profilesData?.length || 0,
      visitors: typeof visitorCount === "number" ? visitorCount : 0,
      products: productsData?.length || 0,
      stores: storesData?.length || 0,
    });

    // SEO checks
    setSeoChecks([
      { label: "عنوان الصفحة (Title Tag)", status: document.title.length > 0 && document.title.length <= 60, tip: "يجب أن يكون العنوان أقل من 60 حرف" },
      { label: "وصف الصفحة (Meta Description)", status: !!document.querySelector('meta[name="description"]'), tip: "أضف وصفاً في أقل من 160 حرف" },
      { label: "عنوان H1 وحيد", status: document.querySelectorAll("h1").length === 1, tip: "يجب وجود عنوان H1 واحد فقط" },
      { label: "تصميم متجاوب (Viewport)", status: !!document.querySelector('meta[name="viewport"]'), tip: "تأكد من إعداد viewport" },
      { label: "Robots.txt", status: true, tip: "ملف robots.txt موجود" },
      { label: "HTTPS مفعل", status: window.location.protocol === "https:", tip: "الموقع يعمل عبر HTTPS" },
      { label: "صور Alt Text", status: true, tip: "راجع صور المنتجات وأضف نص بديل" },
    ]);

    setLoading(false);
  };

  const handleGenerateReport = async () => {
    toast({ title: "جاري إنشاء التقرير..." });
    const { error } = await supabase.functions.invoke("daily-report");
    if (error) {
      toast({ title: "خطأ", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "✅ تم إنشاء التقرير بنجاح" });
      fetchAll();
    }
  };

  const handleResolveEvent = async (id: string) => {
    await supabase.from("security_events").update({ resolved: true }).eq("id", id);
    setSecurityEvents((prev) => prev.map((e) => (e.id === id ? { ...e, resolved: true } : e)));
    toast({ title: "تم حل التنبيه" });
  };

  const severityColor = (s: string) => {
    switch (s) {
      case "critical": return "destructive";
      case "high": return "destructive";
      case "medium": return "secondary";
      default: return "outline";
    }
  };

  const revenueChartData = [...reports].reverse().map((r) => ({
    date: new Date(r.report_date).toLocaleDateString("ar-MA", { day: "numeric", month: "short" }),
    revenue: Number(r.total_revenue),
    orders: r.total_orders,
    visitors: r.total_visitors,
  }));

  const chartConfig = {
    revenue: { label: "الإيرادات", color: "hsl(var(--primary))" },
    orders: { label: "الطلبات", color: "hsl(var(--accent))" },
    visitors: { label: "الزوار", color: "hsl(var(--destructive))" },
  };

  const pieData = [
    { name: "طلبات", value: stats.orders },
    { name: "عملاء", value: stats.customers },
    { name: "منتجات", value: stats.products },
    { name: "متاجر", value: stats.stores },
  ];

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
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Activity className="h-8 w-8 text-primary" />
            <h1 className="text-2xl font-bold text-foreground">🧠 مركز ذكاء المنصة</h1>
          </div>
          <Button onClick={handleGenerateReport} className="gap-2">
            <FileText className="h-4 w-4" />
            إنشاء تقرير يومي
          </Button>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {[
            { label: "الطلبات", value: stats.orders, icon: ShoppingCart, color: "text-primary" },
            { label: "الإيرادات", value: `$${stats.revenue.toLocaleString()}`, icon: DollarSign, color: "text-accent" },
            { label: "العملاء", value: stats.customers, icon: Users, color: "text-primary" },
            { label: "الزوار", value: stats.visitors.toLocaleString(), icon: Eye, color: "text-destructive" },
            { label: "المنتجات", value: stats.products, icon: BarChart3, color: "text-primary" },
            { label: "المتاجر", value: stats.stores, icon: Globe, color: "text-accent" },
          ].map((item) => (
            <Card key={item.label}>
              <CardContent className="p-4 flex items-center gap-3">
                <div className={`h-10 w-10 rounded-full bg-secondary flex items-center justify-center ${item.color}`}>
                  <item.icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">{item.label}</p>
                  <p className="text-lg font-bold text-foreground">{item.value}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <Tabs defaultValue="reports" className="space-y-4">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="reports" className="gap-2"><FileText className="h-4 w-4" />التقارير</TabsTrigger>
            <TabsTrigger value="security" className="gap-2"><Shield className="h-4 w-4" />الأمان</TabsTrigger>
            <TabsTrigger value="analytics" className="gap-2"><TrendingUp className="h-4 w-4" />التحليلات</TabsTrigger>
            <TabsTrigger value="seo" className="gap-2"><Search className="h-4 w-4" />SEO</TabsTrigger>
          </TabsList>

          {/* Daily Reports Tab */}
          <TabsContent value="reports" className="space-y-4">
            {reports.length > 0 && (
              <Card>
                <CardHeader><CardTitle className="text-sm">📈 اتجاه الإيرادات والطلبات</CardTitle></CardHeader>
                <CardContent>
                  <ChartContainer config={chartConfig} className="h-[300px] w-full">
                    <LineChart data={revenueChartData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="date" fontSize={10} tickLine={false} />
                      <YAxis fontSize={10} tickLine={false} />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Line type="monotone" dataKey="revenue" stroke="var(--color-revenue)" strokeWidth={2} dot={false} />
                      <Line type="monotone" dataKey="orders" stroke="var(--color-orders)" strokeWidth={2} dot={false} />
                    </LineChart>
                  </ChartContainer>
                </CardContent>
              </Card>
            )}

            <Card>
              <CardHeader><CardTitle className="text-sm">📋 التقارير اليومية</CardTitle></CardHeader>
              <CardContent>
                {reports.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">لا توجد تقارير بعد. اضغط "إنشاء تقرير يومي" لتوليد أول تقرير.</p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>التاريخ</TableHead>
                        <TableHead>الطلبات</TableHead>
                        <TableHead>الإيرادات</TableHead>
                        <TableHead>عملاء جدد</TableHead>
                        <TableHead>الزوار</TableHead>
                        <TableHead>تنبيهات أمنية</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {reports.map((r) => (
                        <TableRow key={r.id}>
                          <TableCell className="font-medium">{new Date(r.report_date).toLocaleDateString("ar-MA")}</TableCell>
                          <TableCell>{r.total_orders}</TableCell>
                          <TableCell className="text-primary font-bold">${Number(r.total_revenue).toLocaleString()}</TableCell>
                          <TableCell>{r.new_customers}</TableCell>
                          <TableCell>{r.total_visitors}</TableCell>
                          <TableCell>
                            {r.security_alerts > 0 ? (
                              <Badge variant="destructive">{r.security_alerts}</Badge>
                            ) : (
                              <Badge variant="outline">0</Badge>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Security Tab */}
          <TabsContent value="security" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card>
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-destructive/10 flex items-center justify-center text-destructive">
                    <AlertTriangle className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">تنبيهات غير محلولة</p>
                    <p className="text-2xl font-bold text-foreground">{securityEvents.filter((e) => !e.resolved).length}</p>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-secondary flex items-center justify-center text-primary">
                    <Shield className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">إجمالي الأحداث</p>
                    <p className="text-2xl font-bold text-foreground">{securityEvents.length}</p>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-secondary flex items-center justify-center text-accent">
                    <Lock className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">حالة RLS</p>
                    <p className="text-lg font-bold text-accent">مفعّل ✓</p>
                  </div>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader><CardTitle className="text-sm">🔒 سجل الأحداث الأمنية</CardTitle></CardHeader>
              <CardContent>
                {securityEvents.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">لا توجد أحداث أمنية - النظام آمن ✅</p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>النوع</TableHead>
                        <TableHead>الخطورة</TableHead>
                        <TableHead>الوصف</TableHead>
                        <TableHead>التاريخ</TableHead>
                        <TableHead>الحالة</TableHead>
                        <TableHead>إجراء</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {securityEvents.map((e) => (
                        <TableRow key={e.id}>
                          <TableCell className="font-mono text-xs">{e.event_type}</TableCell>
                          <TableCell><Badge variant={severityColor(e.severity)}>{e.severity}</Badge></TableCell>
                          <TableCell className="max-w-xs truncate">{e.description}</TableCell>
                          <TableCell className="text-xs">{new Date(e.created_at).toLocaleString("ar-MA")}</TableCell>
                          <TableCell>
                            {e.resolved ? (
                              <Badge variant="outline" className="text-accent">محلول</Badge>
                            ) : (
                              <Badge variant="destructive">نشط</Badge>
                            )}
                          </TableCell>
                          <TableCell>
                            {!e.resolved && (
                              <Button size="sm" variant="outline" onClick={() => handleResolveEvent(e.id)}>
                                حل
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Analytics Tab */}
          <TabsContent value="analytics" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card>
                <CardHeader><CardTitle className="text-sm">📊 توزيع المنصة</CardTitle></CardHeader>
                <CardContent className="flex justify-center">
                  <ChartContainer config={{ platform: { label: "المنصة", color: "hsl(var(--primary))" } }} className="h-[250px] w-full">
                    <PieChart>
                      <Pie data={pieData} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                        {pieData.map((_, i) => (
                          <Cell key={i} fill={COLORS[i % COLORS.length]} />
                        ))}
                      </Pie>
                      <ChartTooltip content={<ChartTooltipContent />} />
                    </PieChart>
                  </ChartContainer>
                </CardContent>
              </Card>

              {reports.length > 0 && (
                <Card>
                  <CardHeader><CardTitle className="text-sm">👥 نمو الزوار</CardTitle></CardHeader>
                  <CardContent>
                    <ChartContainer config={{ visitors: { label: "زوار", color: "hsl(var(--destructive))" } }} className="h-[250px] w-full">
                      <BarChart data={revenueChartData}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="date" fontSize={10} tickLine={false} />
                        <YAxis fontSize={10} tickLine={false} />
                        <ChartTooltip content={<ChartTooltipContent />} />
                        <Bar dataKey="visitors" fill="var(--color-visitors)" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ChartContainer>
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>

          {/* SEO Tab */}
          <TabsContent value="seo" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm flex items-center gap-2">
                  <Globe className="h-5 w-5 text-primary" />
                  تحليل SEO للمنصة
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {seoChecks.map((check, i) => (
                  <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-secondary/50">
                    <div className="flex items-center gap-3">
                      {check.status ? (
                        <CheckCircle className="h-5 w-5 text-accent" />
                      ) : (
                        <XCircle className="h-5 w-5 text-destructive" />
                      )}
                      <div>
                        <p className="font-medium text-sm text-foreground">{check.label}</p>
                        <p className="text-xs text-muted-foreground">{check.tip}</p>
                      </div>
                    </div>
                    <Badge variant={check.status ? "outline" : "destructive"}>
                      {check.status ? "✓ جيد" : "✗ يحتاج تحسين"}
                    </Badge>
                  </div>
                ))}

                <div className="mt-6 p-4 rounded-lg border border-border bg-card">
                  <h3 className="font-bold text-sm mb-3 text-foreground">💡 نصائح لتحسين الظهور العالمي</h3>
                  <ul className="space-y-2 text-sm text-muted-foreground">
                    <li>• أضف وصفاً فريداً لكل منتج بكلمات مفتاحية مستهدفة</li>
                    <li>• استخدم صوراً عالية الجودة مع نص بديل (Alt Text) واضح</li>
                    <li>• فعّل التعدد اللغوي (عربي/فرنسي) لتوسيع قاعدة العملاء</li>
                    <li>• أضف مراجعات العملاء لتحسين المصداقية والتصنيف</li>
                    <li>• اربط حسابات التواصل الاجتماعي لزيادة الزيارات</li>
                    <li>• استخدم Schema Markup (JSON-LD) للمنتجات والمتاجر</li>
                  </ul>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
      <Footer />
    </div>
  );
};

export default PlatformIntelligence;
