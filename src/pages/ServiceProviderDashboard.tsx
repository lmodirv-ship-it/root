import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Wrench, Plus, ClipboardList, Star, CheckCircle, Clock, XCircle, Edit, Trash2, ArrowRight } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "@/hooks/use-toast";

const statusAr: Record<string, string> = {
  pending: "في الانتظار", accepted: "مقبول", in_progress: "قيد التنفيذ",
  completed: "مكتمل", cancelled: "ملغي"
};
const statusColor: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800", accepted: "bg-blue-100 text-blue-800",
  in_progress: "bg-purple-100 text-purple-800", completed: "bg-green-100 text-green-800",
  cancelled: "bg-red-100 text-red-800"
};

const ServiceProviderDashboard = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("requests");
  const [services, setServices] = useState<any[]>([]);
  const [requests, setRequests] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [newService, setNewService] = useState({ title: "", description: "", categoryId: "", priceType: "negotiable", price: "" });

  useEffect(() => {
    if (!authLoading && !user) navigate("/login");
  }, [user, authLoading]);

  useEffect(() => {
    if (!user) return;
    fetchData();
  }, [user]);

  const fetchData = async () => {
    const [sRes, rRes, cRes] = await Promise.all([
      supabase.from("services" as any).select("*, business_categories(name_ar, icon)").eq("provider_id", user!.id),
      supabase.from("service_requests" as any).select("*, services(title), profiles!service_requests_customer_id_fkey(full_name, phone)").eq("provider_id", user!.id).order("created_at", { ascending: false }),
      supabase.from("business_categories").select("*").eq("is_active", true).in("type_mode", ["services", "both"]).order("sort_order")
    ]);
    setServices((sRes.data as any[]) || []);
    setRequests((rRes.data as any[]) || []);
    setCategories(cRes.data || []);
  };

  const handleUpdateRequestStatus = async (reqId: string, status: string) => {
    await supabase.from("service_requests" as any).update({ status }).eq("id", reqId);
    toast({ title: "تم تحديث الحالة" });
    fetchData();
  };

  const handleAddService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    await supabase.from("services" as any).insert({
      provider_id: user.id,
      title: newService.title,
      description: newService.description,
      category_id: newService.categoryId || null,
      price_type: newService.priceType,
      price: newService.price ? parseFloat(newService.price) : 0,
    });
    toast({ title: "تمت إضافة الخدمة" });
    setAddDialogOpen(false);
    setNewService({ title: "", description: "", categoryId: "", priceType: "negotiable", price: "" });
    fetchData();
  };

  const handleDeleteService = async (id: string) => {
    await supabase.from("services" as any).delete().eq("id", id);
    toast({ title: "تم حذف الخدمة" });
    fetchData();
  };

  const parents = categories.filter(c => !c.parent_id);
  const getChildren = (pid: string) => categories.filter(c => c.parent_id === pid);

  const pendingCount = requests.filter(r => r.status === "pending").length;
  const activeCount = requests.filter(r => ["accepted", "in_progress"].includes(r.status)).length;
  const completedCount = requests.filter(r => r.status === "completed").length;

  const tabs = [
    { id: "requests", label: "طلبات الخدمة", icon: ClipboardList, badge: pendingCount },
    { id: "services", label: "خدماتي", icon: Wrench },
    { id: "stats", label: "الإحصائيات", icon: Star },
  ];

  if (authLoading) return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="h-8 w-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar />
      <div className="container py-6" dir="rtl">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-display font-bold text-foreground flex items-center gap-2">
            <Wrench className="h-6 w-6 text-accent" /> لوحة مقدم الخدمة
          </h1>
          <Button variant="outline" size="sm" onClick={() => navigate("/")}>
            <ArrowRight className="h-4 w-4 ml-1" /> الرئيسية
          </Button>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6 overflow-x-auto">
          {tabs.map(tab => (
            <Button key={tab.id} variant={activeTab === tab.id ? "default" : "outline"} size="sm"
              onClick={() => setActiveTab(tab.id)} className="flex items-center gap-2">
              <tab.icon className="h-4 w-4" />
              {tab.label}
              {tab.badge ? <Badge variant="destructive" className="text-xs mr-1">{tab.badge}</Badge> : null}
            </Button>
          ))}
        </div>

        {/* Requests Tab */}
        {activeTab === "requests" && (
          <div className="space-y-4">
            {requests.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <ClipboardList className="h-12 w-12 mx-auto mb-3 opacity-30" />
                <p>لا توجد طلبات خدمة حتى الآن</p>
              </div>
            ) : requests.map(req => (
              <div key={req.id} className="rounded-lg border border-border bg-card p-4">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <h3 className="font-semibold text-foreground">{req.services?.title || "خدمة"}</h3>
                    <p className="text-sm text-muted-foreground">العميل: {req.profiles?.full_name || "غير معروف"}</p>
                  </div>
                  <Badge className={statusColor[req.status] || "bg-secondary"}>{statusAr[req.status] || req.status}</Badge>
                </div>
                {req.description && <p className="text-sm text-muted-foreground mb-2">{req.description}</p>}
                <div className="flex flex-wrap gap-2 text-xs text-muted-foreground mb-3">
                  {req.address && <span>📍 {req.address}</span>}
                  {req.phone && <span>📞 {req.phone}</span>}
                  {req.scheduled_date && <span>📅 {new Date(req.scheduled_date).toLocaleDateString("ar")}</span>}
                </div>
                <div className="flex gap-2">
                  {req.status === "pending" && (
                    <>
                      <Button size="sm" onClick={() => handleUpdateRequestStatus(req.id, "accepted")}>
                        <CheckCircle className="h-4 w-4 ml-1" /> قبول
                      </Button>
                      <Button size="sm" variant="destructive" onClick={() => handleUpdateRequestStatus(req.id, "cancelled")}>
                        <XCircle className="h-4 w-4 ml-1" /> رفض
                      </Button>
                    </>
                  )}
                  {req.status === "accepted" && (
                    <Button size="sm" onClick={() => handleUpdateRequestStatus(req.id, "in_progress")}>
                      <Clock className="h-4 w-4 ml-1" /> بدء التنفيذ
                    </Button>
                  )}
                  {req.status === "in_progress" && (
                    <Button size="sm" className="bg-green-600 hover:bg-green-700 text-white"
                      onClick={() => handleUpdateRequestStatus(req.id, "completed")}>
                      <CheckCircle className="h-4 w-4 ml-1" /> إتمام الخدمة
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Services Tab */}
        {activeTab === "services" && (
          <div>
            <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
              <DialogTrigger asChild>
                <Button className="mb-4"><Plus className="h-4 w-4 ml-1" /> إضافة خدمة جديدة</Button>
              </DialogTrigger>
              <DialogContent dir="rtl">
                <DialogHeader><DialogTitle>إضافة خدمة</DialogTitle></DialogHeader>
                <form onSubmit={handleAddService} className="space-y-3">
                  <div><Label>عنوان الخدمة</Label><Input value={newService.title} onChange={e => setNewService(p => ({ ...p, title: e.target.value }))} required /></div>
                  <div><Label>الوصف</Label><Textarea value={newService.description} onChange={e => setNewService(p => ({ ...p, description: e.target.value }))} rows={3} /></div>
                  <div>
                    <Label>التصنيف</Label>
                    <Select value={newService.categoryId} onValueChange={v => setNewService(p => ({ ...p, categoryId: v }))}>
                      <SelectTrigger><SelectValue placeholder="اختر التصنيف" /></SelectTrigger>
                      <SelectContent>
                        {parents.map(p => {
                          const ch = getChildren(p.id);
                          return ch.length > 0
                            ? ch.map(c => <SelectItem key={c.id} value={c.id}>{c.icon} {c.name_ar}</SelectItem>)
                            : <SelectItem key={p.id} value={p.id}>{p.icon} {p.name_ar}</SelectItem>;
                        })}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label>نوع التسعير</Label>
                      <Select value={newService.priceType} onValueChange={v => setNewService(p => ({ ...p, priceType: v }))}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="fixed">ثابت</SelectItem>
                          <SelectItem value="hourly">بالساعة</SelectItem>
                          <SelectItem value="negotiable">قابل للتفاوض</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div><Label>السعر</Label><Input type="number" value={newService.price} onChange={e => setNewService(p => ({ ...p, price: e.target.value }))} /></div>
                  </div>
                  <Button type="submit" className="w-full">إضافة</Button>
                </form>
              </DialogContent>
            </Dialog>

            <div className="grid gap-4 sm:grid-cols-2">
              {services.map(s => (
                <div key={s.id} className="rounded-lg border border-border bg-card p-4">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xl">{s.business_categories?.icon || "🔧"}</span>
                      <h3 className="font-semibold text-foreground">{s.title}</h3>
                    </div>
                    <Badge variant={s.status === "active" ? "default" : "secondary"}>{s.status === "active" ? "نشط" : "معطل"}</Badge>
                  </div>
                  {s.description && <p className="text-sm text-muted-foreground mb-2 line-clamp-2">{s.description}</p>}
                  <div className="flex gap-2 mt-3">
                    <Button size="sm" variant="destructive" onClick={() => handleDeleteService(s.id)}>
                      <Trash2 className="h-3 w-3 ml-1" /> حذف
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Stats Tab */}
        {activeTab === "stats" && (
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-lg border border-border bg-card p-6 text-center">
              <Clock className="h-8 w-8 mx-auto mb-2 text-amber-500" />
              <p className="text-2xl font-bold text-foreground">{pendingCount}</p>
              <p className="text-sm text-muted-foreground">طلبات في الانتظار</p>
            </div>
            <div className="rounded-lg border border-border bg-card p-6 text-center">
              <Wrench className="h-8 w-8 mx-auto mb-2 text-blue-500" />
              <p className="text-2xl font-bold text-foreground">{activeCount}</p>
              <p className="text-sm text-muted-foreground">قيد التنفيذ</p>
            </div>
            <div className="rounded-lg border border-border bg-card p-6 text-center">
              <CheckCircle className="h-8 w-8 mx-auto mb-2 text-green-500" />
              <p className="text-2xl font-bold text-foreground">{completedCount}</p>
              <p className="text-sm text-muted-foreground">مكتملة</p>
            </div>
          </div>
        )}
      </div>
      <Footer />
    </div>
  );
};

export default ServiceProviderDashboard;
