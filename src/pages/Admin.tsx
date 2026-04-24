import { useState, useEffect } from "react";
import { BarChart3, Package, ShoppingCart, Users, Store, Tag, Settings, DollarSign, TrendingUp, Plus, Trash2, Search, Eye, Truck, UserCheck, UserPlus, Percent, Shield, Briefcase, Map, Crown, Bot } from "lucide-react";
import DashboardAIAssistant from "@/components/DashboardAIAssistant";
import VisitorStats from "@/components/VisitorStats";
import DriverAssignment from "@/components/DriverAssignment";
import NotificationBell from "@/components/NotificationBell";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate, Link } from "react-router-dom";
import logo from "@/assets/logo.jpeg";
import BusinessCategoriesAdmin from "@/components/BusinessCategoriesAdmin";
import CustomersAdmin from "@/components/CustomersAdmin";
import LiveDriverMap from "@/components/LiveDriverMap";
import FinanceDashboard from "@/components/FinanceDashboard";

const navItems = [
  { icon: BarChart3, label: "الإحصائيات", id: "dashboard" },
  { icon: Crown, label: "المدراء العامون", id: "super_admins" },
  { icon: Shield, label: "المُسَيِّرين", id: "supervisors" },
  { icon: Users, label: "الموظفين", id: "staff" },
  { icon: Bot, label: "الوكلاء الذكيين", id: "agents" },
  { icon: Truck, label: "الموزعين", id: "suppliers" },
  { icon: UserCheck, label: "العملاء", id: "customers" },
  { icon: Package, label: "المنتجات", id: "products" },
  { icon: ShoppingCart, label: "الطلبات", id: "orders" },
  { icon: Store, label: "المتاجر", id: "stores" },
  { icon: Tag, label: "الفئات", id: "categories" },
  { icon: Briefcase, label: "أنواع الأنشطة", id: "business_types" },
  { icon: DollarSign, label: "المحاسبة", id: "finance" },
  { icon: Map, label: "خريطة التتبع", id: "live_map" },
  { icon: Percent, label: "العروض", id: "promotions" },
  { icon: Settings, label: "الإعدادات", id: "settings" },
  { icon: Eye, label: "عداد الزوار", id: "visitors" },
];

const Admin = () => {
  const { user, isAdmin, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("dashboard");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [products, setProducts] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [stores, setStores] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [newCatName, setNewCatName] = useState("");
  const [settings, setSettings] = useState({ platform_name: "Souk-HN", admin_email: "", currency: "MAD (د.م)", phone: "", address: "", logo_url: "" });
  const [settingsLoading, setSettingsLoading] = useState(false);
  const [newStaffPin, setNewStaffPin] = useState("");
  const [newStaffName, setNewStaffName] = useState("");
  const [newSupervisorPin, setNewSupervisorPin] = useState("");
  const [newSupervisorName, setNewSupervisorName] = useState("");
  const [newSuperAdminPin, setNewSuperAdminPin] = useState("");
  const [newSuperAdminName, setNewSuperAdminName] = useState("");

  // Auth guard handled by ProtectedRoute

  useEffect(() => {
    if (user && isAdmin) {
      fetchAll();
      fetchSettings();
      const channel = supabase
        .channel("admin-orders-realtime")
        .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => fetchAll())
        .subscribe();
      return () => { supabase.removeChannel(channel); };
    }
  }, [user, isAdmin]);

  const fetchSettings = async () => {
    const { data } = await supabase.from("site_settings" as any).select("key, value");
    if (data) {
      const map: any = {};
      (data as any[]).forEach((s: any) => { map[s.key] = s.value; });
      setSettings(prev => ({ ...prev, ...map }));
    }
  };

  const saveSettings = async () => {
    setSettingsLoading(true);
    try {
      for (const [key, value] of Object.entries(settings)) {
        await supabase.from("site_settings" as any).update({ value, updated_at: new Date().toISOString() } as any).eq("key", key);
      }
      toast({ title: "تم حفظ الإعدادات بنجاح" });
    } catch {
      toast({ title: "خطأ في حفظ الإعدادات", variant: "destructive" });
    }
    setSettingsLoading(false);
  };

  const fetchAll = async () => {
    const [prodRes, ordRes, userRes, rolesRes, storeRes, catRes, driverRes] = await Promise.all([
      supabase.from("products").select("*, stores(name), categories(name)").order("created_at", { ascending: false }),
      supabase.from("orders").select("*, stores(name)").order("created_at", { ascending: false }),
      supabase.from("profiles").select("*").order("created_at", { ascending: false }),
      supabase.from("user_roles").select("*"),
      supabase.from("stores").select("*").order("created_at", { ascending: false }),
      supabase.from("categories").select("*").order("name"),
      supabase.from("driver_profiles").select("user_id, vehicle_type, city, is_available, rating").limit(500),
    ]);
    const roles = rolesRes.data || [];
    const usersWithRoles = (userRes.data || []).map(u => ({
      ...u,
      user_roles: roles.filter(r => r.user_id === u.user_id),
    }));
    setProducts(prodRes.data || []);
    setOrders(ordRes.data || []);
    setUsers(usersWithRoles);
    setStores(storeRes.data || []);
    setCategories(catRes.data || []);
  };

  const getCustomerName = (userId: string) => {
    const p = users.find(u => u.user_id === userId);
    return p?.full_name || "—";
  };

  const getDriverName = (driverId: string | null) => {
    if (!driverId) return "—";
    const p = users.find(u => u.user_id === driverId);
    return p?.full_name || "—";
  };

  const getStoreOwnerName = (ownerId: string) => {
    const p = users.find(u => u.user_id === ownerId);
    return p?.full_name || "—";
  };

  const handleDeleteProduct = async (id: string) => {
    await supabase.from("products").delete().eq("id", id);
    toast({ title: "تم حذف المنتج" });
    fetchAll();
  };

  const handleUpdateOrderStatus = async (id: string, status: string) => {
    await supabase.from("orders").update({ status }).eq("id", id);
    toast({ title: `تم تحديث حالة الطلب` });
    fetchAll();
  };

  const handleAddCategory = async () => {
    if (!newCatName.trim()) return;
    await supabase.from("categories").insert({ name: newCatName.trim() });
    setNewCatName("");
    toast({ title: "تم إضافة الفئة" });
    fetchAll();
  };

  const handleAddStaffRole = async (userId: string, role: string) => {
    const { error } = await supabase.from("user_roles").insert({ user_id: userId, role: role as any });
    if (error) {
      toast({ title: "خطأ", description: error.message, variant: "destructive" });
    } else {
      toast({ title: `تم إضافة دور ${role === "staff" ? "موظف" : role === "supervisor" ? "مُسَيِّر" : role === "super_admin" ? "مدير عام" : "موزع"} بنجاح` });
      fetchAll();
    }
  };

  const handleRemoveRole = async (userId: string, role: string) => {
    await supabase.from("user_roles").delete().eq("user_id", userId).eq("role", role as any);
    toast({ title: "تم إزالة الدور" });
    fetchAll();
  };

  const totalRevenue = orders.reduce((s, o) => s + Number(o.total || 0), 0);
  const filteredProducts = products.filter(p => p.name.toLowerCase().includes(searchQuery.toLowerCase()));

  const statusAr: Record<string, string> = {
    pending: "قيد الانتظار", processing: "قيد المعالجة", shipped: "تم الشحن",
    out_for_delivery: "في الطريق", delivered: "تم التسليم", cancelled: "ملغي",
    no_answer: "لم يجب",
  };

  const statusColor = (status: string) => {
    const map: Record<string, string> = {
      delivered: "bg-green-500/20 text-green-400",
      shipped: "bg-primary/20 text-primary",
      out_for_delivery: "bg-accent/20 text-accent",
      processing: "bg-blue-500/20 text-blue-400",
      pending: "bg-yellow-500/20 text-yellow-400",
      cancelled: "bg-destructive/20 text-destructive",
      no_answer: "bg-orange-500/20 text-orange-400",
    };
    return map[status] || "bg-secondary text-muted-foreground";
  };

  const roleAr: Record<string, string> = {
    super_admin: "مدير عام", admin: "مدير", supervisor: "مُسَيِّر", staff: "موظف", supplier: "موزع", seller: "بائع", driver: "سائق", customer: "عميل", service_provider: "مقدم خدمة",
  };

  const superAdminUsers = users.filter(u => u.user_roles?.some((r: any) => r.role === "super_admin"));
  const staffUsers = users.filter(u => u.user_roles?.some((r: any) => r.role === "staff"));
  const supplierUsers = users.filter(u => u.user_roles?.some((r: any) => r.role === "supplier"));
  const supervisorUsers = users.filter(u => u.user_roles?.some((r: any) => r.role === "supervisor"));
  const customerUsers = users.filter(u => u.user_roles?.some((r: any) => r.role === "customer"));
  const [customerSearch, setCustomerSearch] = useState("");

  if (authLoading) return <div className="flex h-screen items-center justify-center bg-background"><div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" /></div>;

  return (
    <div dir="rtl" className="flex h-screen bg-background overflow-hidden">
      {/* Sidebar */}
      <aside className={`${sidebarCollapsed ? "w-16" : "w-60"} border-l border-border bg-card flex flex-col transition-all duration-300`}>
        <div className="p-4 flex items-center justify-between border-b border-border">
          <div className="flex items-center gap-3">
            <Link to="/"><img src={logo} alt="Logo" className="h-9 w-9 rounded-full object-cover cursor-pointer hover:ring-2 hover:ring-primary/30 transition-all" /></Link>
            {!sidebarCollapsed && <span className="font-display font-bold text-gradient-gold text-lg">لوحة المدير</span>}
          </div>
          {!sidebarCollapsed && <NotificationBell />}
        </div>
        <nav className="flex-1 p-2 space-y-1">
          {navItems.map(({ icon: Icon, label, id }) => (
            <button key={id} onClick={() => setActiveTab(id)} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${activeTab === id ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-secondary hover:text-foreground"}`}>
              <Icon className="h-4 w-4 shrink-0" />{!sidebarCollapsed && label}
            </button>
          ))}
        </nav>
        <div className="p-2 border-t border-border">
          <button onClick={() => setSidebarCollapsed(!sidebarCollapsed)} className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-muted-foreground hover:bg-secondary">
            <Eye className="h-4 w-4" />{!sidebarCollapsed && "طي القائمة"}
          </button>
          <button onClick={() => navigate("/")} className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-muted-foreground hover:bg-secondary mt-1">
            الرجوع للرئيسية
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-y-auto p-6">
        {/* Dashboard */}
        {activeTab === "dashboard" && (
          <div className="space-y-6">
            <h1 className="text-2xl font-display font-bold text-foreground">الإحصائيات العامة</h1>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: "إجمالي الإيرادات", value: `د.م ${totalRevenue.toFixed(0)}`, icon: DollarSign, sub: `${orders.filter(o => o.status === "delivered").length} طلب مكتمل` },
                { label: "الطلبات", value: orders.length, icon: ShoppingCart, sub: `${orders.filter(o => o.status === "pending").length} معلق` },
                { label: "المنتجات", value: products.length, icon: Package, sub: `${categories.length} فئة` },
                { label: "المستخدمين", value: users.length, icon: Users, sub: `${supervisorUsers.length} مُسَيِّر • ${staffUsers.length} موظف • ${supplierUsers.length} موزع` },
              ].map(({ label, value, icon: Icon, sub }) => (
                <div key={label} className="rounded-xl border border-border bg-card p-5">
                  <div className="flex items-center justify-between mb-3"><span className="text-sm text-muted-foreground">{label}</span><Icon className="h-5 w-5 text-primary" /></div>
                  <p className="text-2xl font-bold font-display text-foreground">{value}</p>
                  <p className="text-xs text-muted-foreground mt-1">{sub}</p>
                </div>
              ))}
            </div>

            {/* Recent orders */}
            <div className="rounded-xl border border-border bg-card overflow-x-auto">
              <div className="p-4 border-b border-border"><h2 className="font-display font-bold text-foreground">آخر الطلبات</h2></div>
              <table className="w-full">
                <thead><tr className="border-b border-border text-xs text-muted-foreground">
                  <th className="px-4 py-3 text-right">رقم الطلب</th><th className="px-4 py-3 text-right">العميل</th><th className="px-4 py-3 text-right">المتجر</th><th className="px-4 py-3 text-right">المجموع</th><th className="px-4 py-3 text-right">الحالة</th><th className="px-4 py-3 text-right">التاريخ</th>
                </tr></thead>
                <tbody>{orders.slice(0, 10).map(o => (
                  <tr key={o.id} className="border-b border-border/50 text-sm">
                    <td className="px-4 py-3 font-mono text-primary">{o.order_number}</td>
                    <td className="px-4 py-3 font-medium text-foreground">{getCustomerName(o.customer_id)}</td>
                    <td className="px-4 py-3 text-muted-foreground">{o.stores?.name || "—"}</td>
                    <td className="px-4 py-3 font-semibold">د.م {Number(o.total).toFixed(2)}</td>
                    <td className="px-4 py-3"><span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColor(o.status)}`}>{statusAr[o.status] || o.status}</span></td>
                    <td className="px-4 py-3 text-muted-foreground">{new Date(o.created_at).toLocaleDateString("ar")}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          </div>
        )}

        {/* Super Admins Management */}
        {activeTab === "super_admins" && (
          <div className="space-y-6">
           <div className="flex items-center gap-3">
              <Crown className="h-7 w-7 text-accent" />
              <h1 className="text-2xl font-display font-bold text-foreground">إدارة المدراء العامون ({superAdminUsers.length})</h1>
            </div>

            {/* Create new super admin */}
            <div className="rounded-xl border border-accent/20 bg-card p-6">
              <h3 className="font-display font-bold text-foreground mb-4 flex items-center gap-2">
                <UserPlus className="h-5 w-5 text-accent" />إنشاء حساب مدير عام جديد
              </h3>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <Label className="text-xs text-muted-foreground mb-1 block">الاسم الكامل</Label>
                  <Input placeholder="اسم المدير العام" value={newSuperAdminName} onChange={e => setNewSuperAdminName(e.target.value)} />
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground mb-1 block">رمز الدخول (6 أرقام)</Label>
                  <Input type="text" placeholder="مثال: 123456" value={newSuperAdminPin} onChange={e => setNewSuperAdminPin(e.target.value.replace(/\D/g, "").slice(0, 6))} maxLength={6} inputMode="numeric" className="text-center tracking-widest font-mono" />
                </div>
                <div className="flex items-end">
                  <Button
                    className="w-full bg-accent/90 hover:bg-accent text-accent-foreground"
                    disabled={!newSuperAdminName.trim() || newSuperAdminPin.length !== 6}
                    onClick={async () => {
                      try {
                        const res = await supabase.functions.invoke("create-staff", {
                          body: { pin: newSuperAdminPin, full_name: newSuperAdminName.trim(), role: "super_admin" },
                        });
                        if (res.error || res.data?.error) {
                          toast({ title: "خطأ", description: res.data?.error || res.error?.message, variant: "destructive" });
                        } else {
                          toast({ title: "تم إنشاء حساب المدير العام بنجاح", description: `${newSuperAdminName} - رمز الدخول: ${newSuperAdminPin}` });
                          setNewSuperAdminName(""); setNewSuperAdminPin("");
                          fetchAll();
                        }
                      } catch (err: any) {
                        toast({ title: "خطأ", description: err.message, variant: "destructive" });
                      }
                    }}
                  >
                    <Plus className="h-4 w-4 ml-1" />إنشاء مدير عام
                  </Button>
                </div>
              </div>
              {newSuperAdminPin.length > 0 && newSuperAdminPin.length < 6 && (
                <p className="text-xs text-destructive mt-2">الرمز يجب أن يكون 6 أرقام بالضبط</p>
              )}
            </div>

            <div className="rounded-xl border border-accent/20 bg-card p-6">
              <h3 className="font-display font-bold text-foreground mb-4">تعيين مدير عام من المستخدمين الحاليين</h3>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {users.filter(u => !u.user_roles?.some((r: any) => r.role === "super_admin")).slice(0, 20).map(u => (
                  <div key={u.id} className="flex items-center justify-between rounded-lg border border-border p-3">
                    <div>
                      <p className="text-sm font-medium text-foreground">{u.full_name || "بدون اسم"}</p>
                      <p className="text-xs text-muted-foreground">{u.user_roles?.map((r: any) => roleAr[r.role] || r.role).join(", ")}</p>
                    </div>
                    <Button size="sm" variant="outline" className="text-xs border-accent/30 text-accent hover:bg-accent/10" onClick={() => handleAddStaffRole(u.user_id, "super_admin")}>
                      <Crown className="h-3 w-3 ml-1" />تعيين مدير عام
                    </Button>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-accent/20 bg-card overflow-x-auto">
              <div className="p-4 border-b border-accent/20"><h2 className="font-display font-bold text-foreground">المدراء العامون الحاليون</h2></div>
              <table className="w-full">
                <thead><tr className="border-b border-border text-xs text-muted-foreground">
                  <th className="px-4 py-3 text-right">الاسم</th><th className="px-4 py-3 text-right">الهاتف</th><th className="px-4 py-3 text-right">المدينة</th><th className="px-4 py-3 text-right">الأدوار</th><th className="px-4 py-3 text-right">إجراءات</th>
                </tr></thead>
                <tbody>{superAdminUsers.map(u => (
                  <tr key={u.id} className="border-b border-border/50 text-sm">
                    <td className="px-4 py-3 font-medium text-foreground">{u.full_name || "—"}</td>
                    <td className="px-4 py-3 text-muted-foreground">{u.phone || "—"}</td>
                    <td className="px-4 py-3 text-muted-foreground">{u.city || "—"}</td>
                    <td className="px-4 py-3">{u.user_roles?.map((r: any) => <Badge key={r.role} className="ml-1 bg-accent/10 text-accent border-0 text-xs">{roleAr[r.role] || r.role}</Badge>)}</td>
                    <td className="px-4 py-3">
                      <Button size="sm" variant="ghost" className="text-destructive text-xs" onClick={() => handleRemoveRole(u.user_id, "super_admin")}>
                        <Trash2 className="h-3 w-3 ml-1" />إزالة
                      </Button>
                    </td>
                  </tr>
                ))}</tbody>
              </table>
              {superAdminUsers.length === 0 && <div className="p-8 text-center text-muted-foreground">لا يوجد مدراء عامون حالياً</div>}
            </div>
          </div>
        )}

        {activeTab === "supervisors" && (
          <div className="space-y-6">
            <h1 className="text-2xl font-display font-bold text-foreground">إدارة المُسَيِّرين ({supervisorUsers.length})</h1>
            
            {/* Create new supervisor */}
            <div className="rounded-xl border border-primary/20 bg-card p-6">
              <h3 className="font-display font-bold text-foreground mb-4 flex items-center gap-2">
                <UserPlus className="h-5 w-5 text-primary" />إنشاء حساب مُسَيِّر جديد
              </h3>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <Label className="text-xs text-muted-foreground mb-1 block">الاسم الكامل</Label>
                  <Input placeholder="اسم المُسَيِّر" value={newSupervisorName} onChange={e => setNewSupervisorName(e.target.value)} />
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground mb-1 block">رمز الدخول (6 أرقام)</Label>
                  <Input type="text" placeholder="مثال: 123456" value={newSupervisorPin} onChange={e => setNewSupervisorPin(e.target.value.replace(/\D/g, "").slice(0, 6))} maxLength={6} inputMode="numeric" className="text-center tracking-widest font-mono" />
                </div>
                <div className="flex items-end">
                  <Button
                    className="w-full gradient-blue text-primary-foreground"
                    disabled={!newSupervisorName.trim() || newSupervisorPin.length !== 6}
                    onClick={async () => {
                      try {
                        const res = await supabase.functions.invoke("create-staff", {
                          body: { pin: newSupervisorPin, full_name: newSupervisorName.trim(), role: "supervisor" },
                        });
                        if (res.error || res.data?.error) {
                          toast({ title: "خطأ", description: res.data?.error || res.error?.message, variant: "destructive" });
                        } else {
                          toast({ title: "تم إنشاء حساب المُسَيِّر بنجاح", description: `${newSupervisorName} - رمز الدخول: ${newSupervisorPin}` });
                          setNewSupervisorName(""); setNewSupervisorPin("");
                          fetchAll();
                        }
                      } catch (err: any) {
                        toast({ title: "خطأ", description: err.message, variant: "destructive" });
                      }
                    }}
                  >
                    <Plus className="h-4 w-4 ml-1" />إنشاء مُسَيِّر
                  </Button>
                </div>
              </div>
              {newSupervisorPin.length > 0 && newSupervisorPin.length < 6 && (
                <p className="text-xs text-destructive mt-2">الرمز يجب أن يكون 6 أرقام بالضبط</p>
              )}
            </div>

            <div className="rounded-xl border border-border bg-card p-6">
              <h3 className="font-display font-bold text-foreground mb-4">تعيين مُسَيِّر من المستخدمين الحاليين</h3>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {users.filter(u => !u.user_roles?.some((r: any) => r.role === "supervisor")).slice(0, 20).map(u => (
                  <div key={u.id} className="flex items-center justify-between rounded-lg border border-border p-3">
                    <div>
                      <p className="text-sm font-medium text-foreground">{u.full_name || "بدون اسم"}</p>
                      <p className="text-xs text-muted-foreground">{u.user_roles?.map((r: any) => roleAr[r.role] || r.role).join(", ")}</p>
                    </div>
                    <Button size="sm" variant="outline" className="text-xs" onClick={() => handleAddStaffRole(u.user_id, "supervisor")}>
                      <UserPlus className="h-3 w-3 ml-1" />تعيين
                    </Button>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-border bg-card overflow-x-auto">
              <div className="p-4 border-b border-border"><h2 className="font-display font-bold text-foreground">المُسَيِّرون الحاليون</h2></div>
              <table className="w-full">
                <thead><tr className="border-b border-border text-xs text-muted-foreground">
                  <th className="px-4 py-3 text-right">الاسم</th><th className="px-4 py-3 text-right">الهاتف</th><th className="px-4 py-3 text-right">المدينة</th><th className="px-4 py-3 text-right">الأدوار</th><th className="px-4 py-3 text-right">إجراءات</th>
                </tr></thead>
                <tbody>{supervisorUsers.map(u => (
                  <tr key={u.id} className="border-b border-border/50 text-sm">
                    <td className="px-4 py-3 font-medium text-foreground">{u.full_name || "—"}</td>
                    <td className="px-4 py-3 text-muted-foreground">{u.phone || "—"}</td>
                    <td className="px-4 py-3 text-muted-foreground">{u.city || "—"}</td>
                    <td className="px-4 py-3">{u.user_roles?.map((r: any) => <Badge key={r.role} className="ml-1 bg-primary/10 text-primary border-0 text-xs">{roleAr[r.role] || r.role}</Badge>)}</td>
                    <td className="px-4 py-3">
                      <Button size="sm" variant="ghost" className="text-destructive text-xs" onClick={() => handleRemoveRole(u.user_id, "supervisor")}>
                        <Trash2 className="h-3 w-3 ml-1" />إزالة
                      </Button>
                    </td>
                  </tr>
                ))}</tbody>
              </table>
              {supervisorUsers.length === 0 && <div className="p-8 text-center text-muted-foreground">لا يوجد مُسَيِّرون حالياً</div>}
            </div>
          </div>
        )}

        {/* Staff Management */}
        {activeTab === "staff" && (
          <div className="space-y-6">
            <h1 className="text-2xl font-display font-bold text-foreground">إدارة الموظفين ({staffUsers.length})</h1>

            {/* Create new staff */}
            <div className="rounded-xl border border-primary/20 bg-card p-6">
              <h3 className="font-display font-bold text-foreground mb-4 flex items-center gap-2">
                <UserPlus className="h-5 w-5 text-primary" />إضافة موظف جديد
              </h3>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <Label className="text-xs text-muted-foreground mb-1 block">الاسم الكامل</Label>
                  <Input placeholder="اسم الموظف" value={newStaffName} onChange={e => setNewStaffName(e.target.value)} />
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground mb-1 block">رمز الدخول (6 أرقام)</Label>
                  <Input type="text" placeholder="مثال: 123456" value={newStaffPin} onChange={e => setNewStaffPin(e.target.value.replace(/\D/g, "").slice(0, 6))} maxLength={6} inputMode="numeric" className="text-center tracking-widest font-mono" />
                </div>
                <div className="flex items-end">
                  <Button
                    className="w-full gradient-blue text-primary-foreground"
                    disabled={!newStaffName.trim() || newStaffPin.length !== 6}
                    onClick={async () => {
                      try {
                        const res = await supabase.functions.invoke("create-staff", {
                          body: { pin: newStaffPin, full_name: newStaffName.trim(), role: "staff" },
                        });
                        if (res.error || res.data?.error) {
                          toast({ title: "خطأ", description: res.data?.error || res.error?.message, variant: "destructive" });
                        } else {
                          toast({ title: "تم إنشاء حساب الموظف بنجاح", description: `${newStaffName} - رمز الدخول: ${newStaffPin}` });
                          setNewStaffName(""); setNewStaffPin("");
                          fetchAll();
                        }
                      } catch (err: any) {
                        toast({ title: "خطأ", description: err.message, variant: "destructive" });
                      }
                    }}
                  >
                    <Plus className="h-4 w-4 ml-1" />إنشاء موظف
                  </Button>
                </div>
              </div>
              {newStaffPin.length > 0 && newStaffPin.length < 6 && (
                <p className="text-xs text-destructive mt-2">الرمز يجب أن يكون 6 أرقام بالضبط</p>
              )}
            </div>
            
            {/* Add role to existing user */}
            <div className="rounded-xl border border-border bg-card p-6">
              <h3 className="font-display font-bold text-foreground mb-4">تعيين موظف من المستخدمين الحاليين</h3>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {users.filter(u => !u.user_roles?.some((r: any) => r.role === "staff")).slice(0, 20).map(u => (
                  <div key={u.id} className="flex items-center justify-between rounded-lg border border-border p-3">
                    <div>
                      <p className="text-sm font-medium text-foreground">{u.full_name || "بدون اسم"}</p>
                      <p className="text-xs text-muted-foreground">{u.user_roles?.map((r: any) => roleAr[r.role] || r.role).join(", ")}</p>
                    </div>
                    <Button size="sm" variant="outline" className="text-xs" onClick={() => handleAddStaffRole(u.user_id, "staff")}>
                      <UserPlus className="h-3 w-3 ml-1" />تعيين
                    </Button>
                  </div>
                ))}
              </div>
            </div>

            {/* Current staff */}
            <div className="rounded-xl border border-border bg-card overflow-x-auto">
              <div className="p-4 border-b border-border"><h2 className="font-display font-bold text-foreground">الموظفون الحاليون</h2></div>
              <table className="w-full">
                <thead><tr className="border-b border-border text-xs text-muted-foreground">
                  <th className="px-4 py-3 text-right">الاسم</th><th className="px-4 py-3 text-right">الهاتف</th><th className="px-4 py-3 text-right">المدينة</th><th className="px-4 py-3 text-right">الأدوار</th><th className="px-4 py-3 text-right">إجراءات</th>
                </tr></thead>
                <tbody>{staffUsers.map(u => (
                  <tr key={u.id} className="border-b border-border/50 text-sm">
                    <td className="px-4 py-3 font-medium text-foreground">{u.full_name || "—"}</td>
                    <td className="px-4 py-3 text-muted-foreground">{u.phone || "—"}</td>
                    <td className="px-4 py-3 text-muted-foreground">{u.city || "—"}</td>
                    <td className="px-4 py-3">{u.user_roles?.map((r: any) => <Badge key={r.role} className="ml-1 bg-primary/10 text-primary border-0 text-xs">{roleAr[r.role] || r.role}</Badge>)}</td>
                    <td className="px-4 py-3">
                      <Button size="sm" variant="ghost" className="text-destructive text-xs" onClick={() => handleRemoveRole(u.user_id, "staff")}>
                        <Trash2 className="h-3 w-3 ml-1" />إزالة
                      </Button>
                    </td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          </div>
        )}

        {/* Suppliers Management */}
        {activeTab === "suppliers" && (
          <div className="space-y-6">
            <h1 className="text-2xl font-display font-bold text-foreground">إدارة الموزعين ({supplierUsers.length})</h1>
            
            <div className="rounded-xl border border-border bg-card p-6">
              <h3 className="font-display font-bold text-foreground mb-4">تعيين موزع من المستخدمين الحاليين</h3>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {users.filter(u => !u.user_roles?.some((r: any) => r.role === "supplier")).slice(0, 20).map(u => (
                  <div key={u.id} className="flex items-center justify-between rounded-lg border border-border p-3">
                    <div>
                      <p className="text-sm font-medium text-foreground">{u.full_name || "بدون اسم"}</p>
                      <p className="text-xs text-muted-foreground">{u.user_roles?.map((r: any) => roleAr[r.role] || r.role).join(", ")}</p>
                    </div>
                    <Button size="sm" variant="outline" className="text-xs" onClick={() => handleAddStaffRole(u.user_id, "supplier")}>
                      <UserPlus className="h-3 w-3 ml-1" />تعيين
                    </Button>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-border bg-card overflow-x-auto">
              <div className="p-4 border-b border-border"><h2 className="font-display font-bold text-foreground">الموزعون الحاليون</h2></div>
              <table className="w-full">
                <thead><tr className="border-b border-border text-xs text-muted-foreground">
                  <th className="px-4 py-3 text-right">الاسم</th><th className="px-4 py-3 text-right">الهاتف</th><th className="px-4 py-3 text-right">المدينة</th><th className="px-4 py-3 text-right">إجراءات</th>
                </tr></thead>
                <tbody>{supplierUsers.map(u => (
                  <tr key={u.id} className="border-b border-border/50 text-sm">
                    <td className="px-4 py-3 font-medium text-foreground">{u.full_name || "—"}</td>
                    <td className="px-4 py-3 text-muted-foreground">{u.phone || "—"}</td>
                    <td className="px-4 py-3 text-muted-foreground">{u.city || "—"}</td>
                    <td className="px-4 py-3">
                      <Button size="sm" variant="ghost" className="text-destructive text-xs" onClick={() => handleRemoveRole(u.user_id, "supplier")}>
                        <Trash2 className="h-3 w-3 ml-1" />إزالة
                      </Button>
                    </td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          </div>
        )}

        {/* Customers */}
        {activeTab === "customers" && <CustomersAdmin />}

        {/* Products */}
        {activeTab === "products" && (
          <div className="space-y-6">
            <h1 className="text-2xl font-display font-bold text-foreground">المنتجات ({filteredProducts.length})</h1>
            <div className="relative max-w-md"><Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input placeholder="البحث في المنتجات..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="pr-10" /></div>
            <div className="rounded-xl border border-border bg-card overflow-x-auto">
              <table className="w-full">
                <thead><tr className="border-b border-border text-xs text-muted-foreground">
                  <th className="px-4 py-3 text-right">صورة</th><th className="px-4 py-3 text-right">الاسم</th><th className="px-4 py-3 text-right">المتجر</th><th className="px-4 py-3 text-right">السعر</th><th className="px-4 py-3 text-right">المخزون</th><th className="px-4 py-3 text-right">إجراءات</th>
                </tr></thead>
                <tbody>{filteredProducts.slice(0, 50).map(p => (
                  <tr key={p.id} className="border-b border-border/50 text-sm">
                    <td className="px-4 py-2"><img src={p.image_url || "/placeholder.svg"} alt="" className="h-10 w-10 rounded-lg object-cover" /></td>
                    <td className="px-4 py-2 font-medium text-foreground max-w-[200px] truncate">{p.name}</td>
                    <td className="px-4 py-2 text-muted-foreground">{p.stores?.name || "—"}</td>
                    <td className="px-4 py-2 font-semibold text-accent">د.م {Number(p.price).toFixed(2)}</td>
                    <td className="px-4 py-2">{p.stock}</td>
                    <td className="px-4 py-2"><Button variant="ghost" size="icon" className="text-destructive" onClick={() => handleDeleteProduct(p.id)}><Trash2 className="h-4 w-4" /></Button></td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          </div>
        )}

        {/* Orders */}
        {activeTab === "orders" && (
          <div className="space-y-6">
            <h1 className="text-2xl font-display font-bold text-foreground">الطلبات ({orders.length})</h1>
            <div className="grid gap-3 sm:grid-cols-4 mb-2">
              {["pending", "processing", "shipped", "delivered"].map(s => (
                <div key={s} className="rounded-xl border border-border bg-card p-4 text-center">
                  <p className="text-xs text-muted-foreground mb-1">{statusAr[s]}</p>
                  <p className="text-xl font-bold font-display text-foreground">{orders.filter(o => o.status === s).length}</p>
                </div>
              ))}
            </div>
            <div className="rounded-xl border border-border bg-card overflow-x-auto">
              <table className="w-full">
                <thead><tr className="border-b border-border text-xs text-muted-foreground">
                  <th className="px-4 py-3 text-right">رقم الطلب</th><th className="px-4 py-3 text-right">العميل</th><th className="px-4 py-3 text-right">المتجر</th><th className="px-4 py-3 text-right">المجموع</th><th className="px-4 py-3 text-right">المدينة</th><th className="px-4 py-3 text-right">الحالة</th><th className="px-4 py-3 text-right">السائق</th><th className="px-4 py-3 text-right">التاريخ</th><th className="px-4 py-3 text-right">تحديث الحالة</th><th className="px-4 py-3 text-right">تعيين سائق</th>
                </tr></thead>
                <tbody>{orders.map(o => (
                  <tr key={o.id} className="border-b border-border/50 text-sm">
                    <td className="px-4 py-3 font-mono text-primary">{o.order_number}</td>
                    <td className="px-4 py-3 font-medium text-foreground">{getCustomerName(o.customer_id)}</td>
                    <td className="px-4 py-3 text-muted-foreground">{o.stores?.name || "—"}</td>
                    <td className="px-4 py-3 font-semibold">د.م {Number(o.total).toFixed(2)}</td>
                    <td className="px-4 py-3 text-muted-foreground">{o.shipping_city || "—"}</td>
                    <td className="px-4 py-3"><span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColor(o.status)}`}>{statusAr[o.status] || o.status}</span></td>
                    <td className="px-4 py-3 text-muted-foreground">{getDriverName(o.driver_id)}</td>
                    <td className="px-4 py-3 text-muted-foreground">{new Date(o.created_at).toLocaleDateString("ar")}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1">
                        {o.status === "pending" ? (
                          <>
                            <Button size="sm" className="text-xs bg-green-600 hover:bg-green-700 text-white h-7 px-2" onClick={() => handleUpdateOrderStatus(o.id, "processing")}>
                              ✓ تأكيد
                            </Button>
                            <Button size="sm" variant="outline" className="text-xs border-orange-500 text-orange-500 hover:bg-orange-500/10 h-7 px-2" onClick={() => handleUpdateOrderStatus(o.id, "no_answer")}>
                              ✆ لم يجب
                            </Button>
                            <Button size="sm" variant="outline" className="text-xs border-yellow-500 text-yellow-500 hover:bg-yellow-500/10 h-7 px-2" onClick={() => handleUpdateOrderStatus(o.id, "cancelled")}>
                              ✕ إلغاء
                            </Button>
                          </>
                        ) : (
                          <select className="rounded-lg border border-border bg-input px-2 py-1.5 text-xs text-foreground" value={o.status} onChange={e => handleUpdateOrderStatus(o.id, e.target.value)}>
                            {Object.entries(statusAr).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                          </select>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <DriverAssignment orderId={o.id} orderCity={o.shipping_city} currentDriverId={o.driver_id} onAssigned={fetchAll} />
                    </td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          </div>
        )}

        {/* Stores */}
        {activeTab === "stores" && (
          <div className="space-y-6">
            <h1 className="text-2xl font-display font-bold text-foreground">المتاجر ({stores.length})</h1>
            <div className="rounded-xl border border-border bg-card overflow-x-auto">
              <table className="w-full">
                <thead><tr className="border-b border-border text-xs text-muted-foreground">
                  <th className="px-4 py-3 text-right">المتجر</th><th className="px-4 py-3 text-right">صاحب المتجر</th><th className="px-4 py-3 text-right">التصنيف</th><th className="px-4 py-3 text-right">المنتجات</th><th className="px-4 py-3 text-right">الطلبات</th><th className="px-4 py-3 text-right">التقييم</th><th className="px-4 py-3 text-right">الحالة</th>
                </tr></thead>
                <tbody>{stores.map(s => {
                  const storeProducts = products.filter(p => p.store_id === s.id).length;
                  const storeOrders = orders.filter(o => o.store_id === s.id).length;
                  return (
                    <tr key={s.id} className="border-b border-border/50 text-sm">
                      <td className="px-4 py-3 font-medium text-foreground">{s.name}</td>
                      <td className="px-4 py-3 text-muted-foreground">{getStoreOwnerName(s.owner_id)}</td>
                      <td className="px-4 py-3 text-muted-foreground">{s.category || "—"}</td>
                      <td className="px-4 py-3"><Badge variant="secondary">{storeProducts}</Badge></td>
                      <td className="px-4 py-3"><Badge variant="secondary">{storeOrders}</Badge></td>
                      <td className="px-4 py-3 text-muted-foreground">⭐ {Number(s.rating).toFixed(1)}</td>
                      <td className="px-4 py-3">{s.verified ? <Badge className="bg-green-500/20 text-green-400 border-0">موثق</Badge> : <Badge className="bg-yellow-500/20 text-yellow-400 border-0">غير موثق</Badge>}</td>
                    </tr>
                  );
                })}</tbody>
              </table>
            </div>
          </div>
        )}

        {/* Categories */}
        {activeTab === "categories" && (
          <div className="space-y-6">
            <h1 className="text-2xl font-display font-bold text-foreground">الفئات ({categories.length})</h1>
            <div className="flex gap-2 max-w-md">
              <Input placeholder="اسم الفئة الجديدة" value={newCatName} onChange={e => setNewCatName(e.target.value)} />
              <Button className="gradient-blue text-primary-foreground" onClick={handleAddCategory}><Plus className="h-4 w-4 ml-1" />إضافة</Button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {categories.map(cat => {
                const count = products.filter(p => p.category_id === cat.id).length;
                return (
                  <div key={cat.id} className="rounded-xl border border-border bg-card p-4 flex items-center justify-between">
                    <div><h3 className="font-semibold text-foreground">{cat.name}</h3><p className="text-xs text-muted-foreground">{count} منتج</p></div>
                    <Badge variant="secondary">{count}</Badge>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Business Types */}
        {activeTab === "business_types" && <BusinessCategoriesAdmin />}

        {/* Finance Dashboard */}
        {activeTab === "finance" && <FinanceDashboard />}

        {/* Promotions placeholder */}
        {activeTab === "promotions" && (
          <div className="space-y-6">
            <h1 className="text-2xl font-display font-bold text-foreground">العروض والخصومات</h1>
            <div className="rounded-xl border border-border bg-card p-12 text-center">
              <Percent className="h-16 w-16 mx-auto text-accent mb-4" />
              <p className="text-lg font-display font-bold text-foreground mb-2">إدارة العروض</p>
              <p className="text-sm text-muted-foreground">يمكنك إنشاء عروض وخصومات خاصة للمنتجات من هنا</p>
              <Button className="gradient-blue text-primary-foreground mt-4"><Plus className="h-4 w-4 ml-1" />إنشاء عرض جديد</Button>
            </div>
          </div>
        )}

        {/* Settings */}
        {activeTab === "live_map" && (
          <div className="space-y-6">
            <h1 className="text-2xl font-display font-bold text-foreground flex items-center gap-2">
              <Map className="h-6 w-6 text-primary" />خريطة التتبع المباشر
            </h1>
            <LiveDriverMap showOrders={true} />
          </div>
        )}

        {activeTab === "visitors" && (
          <div className="space-y-4">
            <h1 className="text-2xl font-display font-bold text-foreground">إحصائيات الزوار</h1>
            <VisitorStats />
          </div>
        )}

        {activeTab === "agents" && (
          <div className="space-y-4">
            <h1 className="text-2xl font-display font-bold text-foreground">🤖 الوكلاء الذكيين</h1>
            <p className="text-muted-foreground">إدارة ومراقبة وكلاء الذكاء الاصطناعي</p>
            <Button asChild className="gap-2">
              <Link to="/agent-control"><Bot className="h-4 w-4" />فتح مركز التحكم بالوكلاء</Link>
            </Button>
          </div>
        )}

        {activeTab === "settings" && (
          <div className="space-y-6">
            <h1 className="text-2xl font-display font-bold text-foreground">إعدادات المتجر</h1>
            <div className="rounded-xl border border-border bg-card p-6 max-w-lg space-y-4">
              <div><Label>اسم المنصة</Label><Input value={settings.platform_name} onChange={e => setSettings(s => ({ ...s, platform_name: e.target.value }))} /></div>
              <div><Label>البريد الإلكتروني</Label><Input value={settings.admin_email} onChange={e => setSettings(s => ({ ...s, admin_email: e.target.value }))} /></div>
              <div><Label>رقم الهاتف</Label><Input value={settings.phone} onChange={e => setSettings(s => ({ ...s, phone: e.target.value }))} placeholder="+212 600 000 000" /></div>
              <div><Label>عنوان المنصة</Label><Input value={settings.address} onChange={e => setSettings(s => ({ ...s, address: e.target.value }))} placeholder="الدار البيضاء، المغرب" /></div>
              <div><Label>رابط الشعار</Label><Input value={settings.logo_url} onChange={e => setSettings(s => ({ ...s, logo_url: e.target.value }))} placeholder="https://..." /></div>
              <div><Label>العملة</Label><Input value={settings.currency} onChange={e => setSettings(s => ({ ...s, currency: e.target.value }))} /></div>
              <Button className="gradient-blue text-primary-foreground" onClick={saveSettings} disabled={settingsLoading}>
                {settingsLoading ? "جاري الحفظ..." : "حفظ الإعدادات"}
              </Button>
            </div>
          </div>
        )}
      </main>
      <DashboardAIAssistant context="admin" onActionExecuted={fetchAll} />
    </div>
  );
};

export default Admin;
