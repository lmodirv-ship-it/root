import { useState, useEffect } from "react";
import { Crown, BarChart3, Users, Shield, Store, Package, ShoppingCart, Tag, Settings, Briefcase, Percent, Eye, Truck, UserPlus, Trash2, Search, DollarSign, UserCheck, ClipboardList, Plus, Bot } from "lucide-react";
import DashboardAIAssistant from "@/components/DashboardAIAssistant";
import VisitorStats from "@/components/VisitorStats";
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
import FinanceDashboard from "@/components/FinanceDashboard";

const STAFF_PERMISSIONS = [
  { key: "merchant_manager", label: "إدارة التجار", desc: "مراجعة التجار والمحلات" },
  { key: "category_manager", label: "إدارة الأقسام", desc: "إضافة وتنظيم الفئات" },
  { key: "product_manager", label: "إدارة المنتجات", desc: "مراجعة المنتجات والخدمات" },
  { key: "orders_manager", label: "إدارة الطلبات", desc: "مراقبة وحل مشاكل الطلبات" },
  { key: "warehouse_manager", label: "إدارة التخزين", desc: "إدارة المخزون والتجهيز" },
  { key: "customer_support", label: "خدمة العملاء", desc: "الرد على الاستفسارات والشكاوى" },
  { key: "finance_manager", label: "المحاسبة", desc: "المدفوعات والعمولات والتقارير" },
];

const navItems = [
  { icon: BarChart3, label: "الإحصائيات", id: "dashboard" },
  { icon: Shield, label: "المديرون", id: "admins" },
  { icon: UserCheck, label: "المُسَيِّرون", id: "supervisors" },
  { icon: Users, label: "الموظفون", id: "staff" },
  { icon: ClipboardList, label: "تخصصات الموظفين", id: "permissions" },
  { icon: Bot, label: "الوكلاء الذكيين", id: "agents" },
  { icon: Truck, label: "الموزعون", id: "suppliers" },
  { icon: Users, label: "العملاء", id: "customers" },
  { icon: Package, label: "المنتجات", id: "products" },
  { icon: ShoppingCart, label: "الطلبات", id: "orders" },
  { icon: Store, label: "المتاجر", id: "stores" },
  { icon: Tag, label: "الفئات", id: "categories" },
  { icon: Briefcase, label: "أنواع الأنشطة", id: "business_types" },
  { icon: DollarSign, label: "المحاسبة والعمولات", id: "finance" },
  { icon: Percent, label: "العمولات (قديم)", id: "commissions" },
  { icon: Settings, label: "إعدادات المنصة", id: "settings" },
  { icon: Eye, label: "عداد الزوار", id: "visitors" },
];

const SuperAdminPanel = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("dashboard");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [users, setUsers] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [stores, setStores] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [staffPerms, setStaffPerms] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [newSupervisorName, setNewSupervisorName] = useState("");
  const [newSupervisorPin, setNewSupervisorPin] = useState("");
  const [newStaffName, setNewStaffName] = useState("");
  const [newStaffPin, setNewStaffPin] = useState("");
  const [newSupplierName, setNewSupplierName] = useState("");
  const [newSupplierPin, setNewSupplierPin] = useState("");
  const [newAdminName, setNewAdminName] = useState("");
  const [newAdminPin, setNewAdminPin] = useState("");

  useEffect(() => {
    if (user) {
      fetchAll();
      const channel = supabase
        .channel("superadmin-orders-realtime")
        .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => fetchAll())
        .subscribe();
      return () => { supabase.removeChannel(channel); };
    }
  }, [user]);

  const fetchAll = async () => {
    const [userRes, rolesRes, prodRes, ordRes, storeRes, catRes, permRes] = await Promise.all([
      supabase.from("profiles").select("*").order("created_at", { ascending: false }),
      supabase.from("user_roles").select("*"),
      supabase.from("products").select("*, stores(name), categories(name)").order("created_at", { ascending: false }),
      supabase.from("orders").select("*, stores(name)").order("created_at", { ascending: false }),
      supabase.from("stores").select("*").order("created_at", { ascending: false }),
      supabase.from("categories").select("*").order("name"),
      supabase.from("staff_permissions").select("*").order("granted_at", { ascending: false }),
    ]);
    // Merge roles into profiles
    const roles = rolesRes.data || [];
    const usersWithRoles = (userRes.data || []).map(u => ({
      ...u,
      user_roles: roles.filter(r => r.user_id === u.user_id),
    }));
    setUsers(usersWithRoles);
    setProducts(prodRes.data || []);
    setOrders(ordRes.data || []);
    setStores(storeRes.data || []);
    setCategories(catRes.data || []);
    setStaffPerms(permRes.data || []);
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

  const handleAddRole = async (userId: string, role: string) => {
    const { error } = await supabase.from("user_roles").insert({ user_id: userId, role: role as any });
    if (error) {
      toast({ title: "خطأ", description: error.message, variant: "destructive" });
    } else {
      toast({ title: `تم إضافة الدور بنجاح` });
      fetchAll();
    }
  };

  const handleRemoveRole = async (userId: string, role: string) => {
    await supabase.from("user_roles").delete().eq("user_id", userId).eq("role", role as any);
    toast({ title: "تم إزالة الدور" });
    fetchAll();
  };

  const handleGrantPermission = async (userId: string, permission: string) => {
    const { error } = await supabase.from("staff_permissions").insert({
      user_id: userId,
      permission,
      granted_by: user?.id,
    });
    if (error) {
      if (error.code === "23505") toast({ title: "هذه الصلاحية ممنوحة بالفعل" });
      else toast({ title: "خطأ", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "تم منح الصلاحية" });
      fetchAll();
    }
  };

  const handleRevokePermission = async (userId: string, permission: string) => {
    await supabase.from("staff_permissions").delete().eq("user_id", userId).eq("permission", permission);
    toast({ title: "تم سحب الصلاحية" });
    fetchAll();
  };

  const roleAr: Record<string, string> = {
    super_admin: "مدير عام", admin: "مدير", supervisor: "مُسَيِّر", staff: "موظف",
    supplier: "موزع", seller: "بائع", driver: "سائق", customer: "عميل", service_provider: "مقدم خدمة",
  };

  const byRole = (role: string) => users.filter(u => u.user_roles?.some((r: any) => r.role === role));
  const adminUsers = byRole("admin");
  const supervisorUsers = byRole("supervisor");
  const staffUsers = byRole("staff");
  const supplierUsers = byRole("supplier");
  const totalRevenue = orders.reduce((s, o) => s + Number(o.total || 0), 0);

  const statusAr: Record<string, string> = {
    pending: "قيد الانتظار", processing: "قيد المعالجة", shipped: "تم الشحن",
    delivered: "تم التسليم", cancelled: "ملغي", out_for_delivery: "في الطريق",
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

  const handleUpdateOrderStatus = async (id: string, status: string) => {
    await supabase.from("orders").update({ status }).eq("id", id);
    toast({ title: `تم تحديث حالة الطلب إلى: ${statusAr[status] || status}` });
    fetchAll();
  };

  const getUserPerms = (userId: string) => staffPerms.filter(p => p.user_id === userId);

  if (authLoading) return <div className="flex h-screen items-center justify-center bg-background"><div className="animate-spin h-8 w-8 border-4 border-accent border-t-transparent rounded-full" /></div>;

  return (
    <div dir="rtl" className="flex h-screen bg-background overflow-hidden">
      {/* Sidebar */}
      <aside className={`${sidebarCollapsed ? "w-16" : "w-64"} border-l border-accent/20 bg-card flex flex-col transition-all duration-300`}>
        <div className="p-4 flex items-center justify-between border-b border-accent/20">
          <div className="flex items-center gap-3">
            <div className="relative">
              <Link to="/"><img src={logo} alt="Logo" className="h-9 w-9 rounded-full object-cover ring-2 ring-accent/30 cursor-pointer hover:ring-primary/50 transition-all" /></Link>
              <Crown className="absolute -top-1 -right-1 h-4 w-4 text-accent" />
            </div>
            {!sidebarCollapsed && <span className="font-display font-bold text-accent text-lg">المدير العام</span>}
          </div>
          {!sidebarCollapsed && <NotificationBell />}
        </div>
        <nav className="flex-1 p-2 space-y-1 overflow-y-auto">
          {navItems.map(({ icon: Icon, label, id }) => (
            <button key={id} onClick={() => setActiveTab(id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${activeTab === id ? "bg-accent/10 text-accent" : "text-muted-foreground hover:bg-secondary hover:text-foreground"}`}>
              <Icon className="h-4 w-4 shrink-0" />{!sidebarCollapsed && label}
            </button>
          ))}
        </nav>
        <div className="p-2 border-t border-accent/20">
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
            <div className="flex items-center gap-3 mb-2">
              <Crown className="h-7 w-7 text-accent" />
              <h1 className="text-2xl font-display font-bold text-foreground">لوحة تحكم المدير العام</h1>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: "إجمالي الإيرادات", value: `$${totalRevenue.toFixed(0)}`, icon: DollarSign, sub: `${orders.filter(o => o.status === "delivered").length} مكتمل` },
                { label: "المستخدمين", value: users.length, icon: Users, sub: `${adminUsers.length} مدير • ${staffUsers.length} موظف` },
                { label: "المتاجر", value: stores.length, icon: Store, sub: `${stores.filter(s => s.verified).length} موثق` },
                { label: "الطلبات", value: orders.length, icon: ShoppingCart, sub: `${orders.filter(o => o.status === "pending").length} معلق` },
              ].map(({ label, value, icon: Icon, sub }) => (
                <div key={label} className="rounded-xl border border-accent/20 bg-card p-5">
                  <div className="flex items-center justify-between mb-3"><span className="text-sm text-muted-foreground">{label}</span><Icon className="h-5 w-5 text-accent" /></div>
                  <p className="text-2xl font-bold font-display text-foreground">{value}</p>
                  <p className="text-xs text-muted-foreground mt-1">{sub}</p>
                </div>
              ))}
            </div>

            {/* Role counts */}
            <div className="grid gap-3 sm:grid-cols-4 lg:grid-cols-8">
              {["super_admin", "admin", "supervisor", "staff", "supplier", "seller", "driver", "customer"].map(role => (
                <div key={role} className="rounded-xl border border-border bg-card p-3 text-center">
                  <p className="text-xs text-muted-foreground">{roleAr[role]}</p>
                  <p className="text-lg font-bold font-display text-foreground">{byRole(role).length}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Admins Management */}
        {activeTab === "admins" && (
          <div className="space-y-6">
            <h1 className="text-2xl font-display font-bold text-foreground">إدارة المديرين ({adminUsers.length})</h1>
            <div className="rounded-xl border border-border bg-card p-6">
              <h3 className="font-display font-bold text-foreground mb-4">تعيين مدير جديد</h3>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {users.filter(u => !u.user_roles?.some((r: any) => r.role === "admin")).slice(0, 20).map(u => (
                  <div key={u.id} className="flex items-center justify-between rounded-lg border border-border p-3">
                    <div>
                      <p className="text-sm font-medium text-foreground">{u.full_name || "بدون اسم"}</p>
                      <p className="text-xs text-muted-foreground">{u.user_roles?.map((r: any) => roleAr[r.role] || r.role).join(", ")}</p>
                    </div>
                    <Button size="sm" variant="outline" className="text-xs" onClick={() => handleAddRole(u.user_id, "admin")}>
                      <UserPlus className="h-3 w-3 ml-1" />تعيين مدير
                    </Button>
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-xl border border-border bg-card overflow-x-auto">
              <div className="p-4 border-b border-border"><h2 className="font-display font-bold text-foreground">المديرون الحاليون</h2></div>
              <table className="w-full">
                <thead><tr className="border-b border-border text-xs text-muted-foreground">
                  <th className="px-4 py-3 text-right">الاسم</th><th className="px-4 py-3 text-right">الهاتف</th><th className="px-4 py-3 text-right">المدينة</th><th className="px-4 py-3 text-right">إجراءات</th>
                </tr></thead>
                <tbody>{adminUsers.map(u => (
                  <tr key={u.id} className="border-b border-border/50 text-sm">
                    <td className="px-4 py-3 font-medium text-foreground">{u.full_name || "—"}</td>
                    <td className="px-4 py-3 text-muted-foreground">{u.phone || "—"}</td>
                    <td className="px-4 py-3 text-muted-foreground">{u.city || "—"}</td>
                    <td className="px-4 py-3">
                      <Button size="sm" variant="ghost" className="text-destructive text-xs" onClick={() => handleRemoveRole(u.user_id, "admin")}>
                        <Trash2 className="h-3 w-3 ml-1" />إزالة
                      </Button>
                    </td>
                  </tr>
                ))}</tbody>
              </table>
              {adminUsers.length === 0 && <div className="p-8 text-center text-muted-foreground">لا يوجد مديرون</div>}
            </div>
          </div>
        )}

        {/* Supervisors */}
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

            {/* Assign from existing */}
            <div className="rounded-xl border border-border bg-card p-6">
              <h3 className="font-display font-bold text-foreground mb-4">تعيين مُسَيِّر من المستخدمين الحاليين</h3>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {users.filter(u => !u.user_roles?.some((r: any) => r.role === "supervisor")).slice(0, 20).map(u => (
                  <div key={u.id} className="flex items-center justify-between rounded-lg border border-border p-3">
                    <div>
                      <p className="text-sm font-medium text-foreground">{u.full_name || "بدون اسم"}</p>
                      <p className="text-xs text-muted-foreground">{u.user_roles?.map((r: any) => roleAr[r.role] || r.role).join(", ")}</p>
                    </div>
                    <Button size="sm" variant="outline" className="text-xs" onClick={() => handleAddRole(u.user_id, "supervisor")}>
                      <UserPlus className="h-3 w-3 ml-1" />تعيين
                    </Button>
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-xl border border-border bg-card overflow-x-auto">
              <table className="w-full">
                <thead><tr className="border-b border-border text-xs text-muted-foreground">
                  <th className="px-4 py-3 text-right">الاسم</th><th className="px-4 py-3 text-right">الهاتف</th><th className="px-4 py-3 text-right">إجراءات</th>
                </tr></thead>
                <tbody>{supervisorUsers.map(u => (
                  <tr key={u.id} className="border-b border-border/50 text-sm">
                    <td className="px-4 py-3 font-medium text-foreground">{u.full_name || "—"}</td>
                    <td className="px-4 py-3 text-muted-foreground">{u.phone || "—"}</td>
                    <td className="px-4 py-3"><Button size="sm" variant="ghost" className="text-destructive text-xs" onClick={() => handleRemoveRole(u.user_id, "supervisor")}><Trash2 className="h-3 w-3 ml-1" />إزالة</Button></td>
                  </tr>
                ))}</tbody>
              </table>
              {supervisorUsers.length === 0 && <div className="p-8 text-center text-muted-foreground">لا يوجد مُسَيِّرون</div>}
            </div>
          </div>
        )}

        {/* Staff */}
        {activeTab === "staff" && (
          <div className="space-y-6">
            <h1 className="text-2xl font-display font-bold text-foreground">إدارة الموظفين ({staffUsers.length})</h1>

            {/* Create new staff */}
            <div className="rounded-xl border border-primary/20 bg-card p-6">
              <h3 className="font-display font-bold text-foreground mb-4 flex items-center gap-2">
                <UserPlus className="h-5 w-5 text-primary" />إنشاء حساب موظف جديد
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

            {/* Assign from existing */}
            <div className="rounded-xl border border-border bg-card p-6">
              <h3 className="font-display font-bold text-foreground mb-4">تعيين موظف من المستخدمين الحاليين</h3>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {users.filter(u => !u.user_roles?.some((r: any) => r.role === "staff")).slice(0, 20).map(u => (
                  <div key={u.id} className="flex items-center justify-between rounded-lg border border-border p-3">
                    <div>
                      <p className="text-sm font-medium text-foreground">{u.full_name || "بدون اسم"}</p>
                      <p className="text-xs text-muted-foreground">{u.user_roles?.map((r: any) => roleAr[r.role] || r.role).join(", ")}</p>
                    </div>
                    <Button size="sm" variant="outline" className="text-xs" onClick={() => handleAddRole(u.user_id, "staff")}>
                      <UserPlus className="h-3 w-3 ml-1" />تعيين
                    </Button>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-border bg-card overflow-x-auto">
              <table className="w-full">
                <thead><tr className="border-b border-border text-xs text-muted-foreground">
                  <th className="px-4 py-3 text-right">الاسم</th><th className="px-4 py-3 text-right">الهاتف</th><th className="px-4 py-3 text-right">التخصصات</th><th className="px-4 py-3 text-right">إجراءات</th>
                </tr></thead>
                <tbody>{staffUsers.map(u => {
                  const perms = getUserPerms(u.user_id);
                  return (
                    <tr key={u.id} className="border-b border-border/50 text-sm">
                      <td className="px-4 py-3 font-medium text-foreground">{u.full_name || "—"}</td>
                      <td className="px-4 py-3 text-muted-foreground">{u.phone || "—"}</td>
                      <td className="px-4 py-3">
                        {perms.length > 0 ? perms.map(p => (
                          <Badge key={p.permission} className="ml-1 mb-1 bg-accent/10 text-accent border-0 text-xs">
                            {STAFF_PERMISSIONS.find(sp => sp.key === p.permission)?.label || p.permission}
                          </Badge>
                        )) : <span className="text-xs text-muted-foreground">بدون تخصص</span>}
                      </td>
                      <td className="px-4 py-3"><Button size="sm" variant="ghost" className="text-destructive text-xs" onClick={() => handleRemoveRole(u.user_id, "staff")}><Trash2 className="h-3 w-3 ml-1" />إزالة</Button></td>
                    </tr>
                  );
                })}</tbody>
              </table>
            </div>
          </div>
        )}

        {/* Staff Permissions Management */}
        {activeTab === "permissions" && (
          <div className="space-y-6">
            <h1 className="text-2xl font-display font-bold text-foreground">إدارة تخصصات الموظفين</h1>
            <p className="text-sm text-muted-foreground">حدد تخصص كل موظف لتوزيع المهام بدقة</p>

            {/* Permission types legend */}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {STAFF_PERMISSIONS.map(p => (
                <div key={p.key} className="rounded-xl border border-border bg-card p-4">
                  <h4 className="font-semibold text-sm text-foreground">{p.label}</h4>
                  <p className="text-xs text-muted-foreground mt-1">{p.desc}</p>
                  <p className="text-xs text-accent mt-2">{staffPerms.filter(sp => sp.permission === p.key).length} موظف</p>
                </div>
              ))}
            </div>

            {/* Staff with permissions */}
            {staffUsers.length === 0 ? (
              <div className="rounded-xl border border-border bg-card p-8 text-center text-muted-foreground">لا يوجد موظفون. قم بتعيين موظفين أولاً.</div>
            ) : (
              <div className="space-y-4">
                {staffUsers.map(u => {
                  const perms = getUserPerms(u.user_id);
                  const permKeys = perms.map(p => p.permission);
                  return (
                    <div key={u.id} className="rounded-xl border border-border bg-card p-5">
                      <div className="flex items-center justify-between mb-4">
                        <div>
                          <h3 className="font-display font-bold text-foreground">{u.full_name || "بدون اسم"}</h3>
                          <p className="text-xs text-muted-foreground">{u.phone || "—"} • {u.city || "—"}</p>
                        </div>
                        <Badge className="bg-primary/10 text-primary border-0">{perms.length} تخصص</Badge>
                      </div>
                      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                        {STAFF_PERMISSIONS.map(perm => {
                          const hasIt = permKeys.includes(perm.key);
                          return (
                            <button key={perm.key} onClick={() => hasIt ? handleRevokePermission(u.user_id, perm.key) : handleGrantPermission(u.user_id, perm.key)}
                              className={`rounded-lg border p-3 text-right transition-all ${hasIt ? "border-accent/30 bg-accent/10" : "border-border bg-secondary/30 hover:border-border"}`}>
                              <p className={`text-xs font-medium ${hasIt ? "text-accent" : "text-muted-foreground"}`}>{perm.label}</p>
                              <p className="text-[10px] text-muted-foreground mt-0.5">{hasIt ? "✓ ممنوحة — اضغط لسحبها" : "اضغط لمنحها"}</p>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Suppliers */}
        {activeTab === "suppliers" && (
          <div className="space-y-6">
            <h1 className="text-2xl font-display font-bold text-foreground">إدارة الموزعين ({supplierUsers.length})</h1>

            {/* Create new supplier */}
            <div className="rounded-xl border border-primary/20 bg-card p-6">
              <h3 className="font-display font-bold text-foreground mb-4 flex items-center gap-2">
                <UserPlus className="h-5 w-5 text-primary" />إنشاء حساب موزع جديد
              </h3>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <Label className="text-xs text-muted-foreground mb-1 block">الاسم الكامل</Label>
                  <Input placeholder="اسم الموزع" value={newSupplierName} onChange={e => setNewSupplierName(e.target.value)} />
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground mb-1 block">رمز الدخول (6 أرقام)</Label>
                  <Input type="text" placeholder="مثال: 123456" value={newSupplierPin} onChange={e => setNewSupplierPin(e.target.value.replace(/\D/g, "").slice(0, 6))} maxLength={6} inputMode="numeric" className="text-center tracking-widest font-mono" />
                </div>
                <div className="flex items-end">
                  <Button
                    className="w-full gradient-blue text-primary-foreground"
                    disabled={!newSupplierName.trim() || newSupplierPin.length !== 6}
                    onClick={async () => {
                      try {
                        const res = await supabase.functions.invoke("create-staff", {
                          body: { pin: newSupplierPin, full_name: newSupplierName.trim(), role: "supplier" },
                        });
                        if (res.error || res.data?.error) {
                          toast({ title: "خطأ", description: res.data?.error || res.error?.message, variant: "destructive" });
                        } else {
                          toast({ title: "تم إنشاء حساب الموزع بنجاح", description: `${newSupplierName} - رمز الدخول: ${newSupplierPin}` });
                          setNewSupplierName(""); setNewSupplierPin("");
                          fetchAll();
                        }
                      } catch (err: any) {
                        toast({ title: "خطأ", description: err.message, variant: "destructive" });
                      }
                    }}
                  >
                    <Plus className="h-4 w-4 ml-1" />إنشاء موزع
                  </Button>
                </div>
              </div>
              {newSupplierPin.length > 0 && newSupplierPin.length < 6 && (
                <p className="text-xs text-destructive mt-2">الرمز يجب أن يكون 6 أرقام بالضبط</p>
              )}
            </div>

            {/* Assign from existing */}
            <div className="rounded-xl border border-border bg-card p-6">
              <h3 className="font-display font-bold text-foreground mb-4">تعيين موزع من المستخدمين الحاليين</h3>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {users.filter(u => !u.user_roles?.some((r: any) => r.role === "supplier")).slice(0, 20).map(u => (
                  <div key={u.id} className="flex items-center justify-between rounded-lg border border-border p-3">
                    <div>
                      <p className="text-sm font-medium text-foreground">{u.full_name || "بدون اسم"}</p>
                      <p className="text-xs text-muted-foreground">{u.user_roles?.map((r: any) => roleAr[r.role] || r.role).join(", ")}</p>
                    </div>
                    <Button size="sm" variant="outline" className="text-xs" onClick={() => handleAddRole(u.user_id, "supplier")}>
                      <UserPlus className="h-3 w-3 ml-1" />تعيين
                    </Button>
                  </div>
                ))}
              </div>
            </div>

            {/* Current suppliers table */}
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
                    <td className="px-4 py-3"><Button size="sm" variant="ghost" className="text-destructive text-xs" onClick={() => handleRemoveRole(u.user_id, "supplier")}><Trash2 className="h-3 w-3 ml-1" />إزالة</Button></td>
                  </tr>
                ))}</tbody>
              </table>
              {supplierUsers.length === 0 && <div className="p-8 text-center text-muted-foreground">لا يوجد موزعون</div>}
            </div>
          </div>
        )}

        {/* Customers */}
        {activeTab === "customers" && <CustomersAdmin />}

        {/* Products */}
        {activeTab === "products" && (
          <div className="space-y-6">
            <h1 className="text-2xl font-display font-bold text-foreground">المنتجات ({products.length})</h1>
            <div className="relative max-w-md"><Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input placeholder="البحث..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="pr-10" /></div>
            <div className="rounded-xl border border-border bg-card overflow-x-auto">
              <table className="w-full">
                <thead><tr className="border-b border-border text-xs text-muted-foreground">
                  <th className="px-4 py-3 text-right">المنتج</th><th className="px-4 py-3 text-right">المتجر</th><th className="px-4 py-3 text-right">السعر</th><th className="px-4 py-3 text-right">المخزون</th>
                </tr></thead>
                <tbody>{products.filter(p => !searchQuery || p.name.includes(searchQuery)).slice(0, 50).map(p => (
                  <tr key={p.id} className="border-b border-border/50 text-sm">
                    <td className="px-4 py-3 font-medium text-foreground">{p.name}</td>
                    <td className="px-4 py-3 text-muted-foreground">{p.stores?.name || "—"}</td>
                    <td className="px-4 py-3 font-semibold text-accent">${Number(p.price).toFixed(2)}</td>
                    <td className="px-4 py-3">{p.stock}</td>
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
                  <th className="px-4 py-3 text-right">رقم الطلب</th><th className="px-4 py-3 text-right">العميل</th><th className="px-4 py-3 text-right">المتجر</th><th className="px-4 py-3 text-right">المجموع</th><th className="px-4 py-3 text-right">المدينة</th><th className="px-4 py-3 text-right">السائق</th><th className="px-4 py-3 text-right">الحالة</th><th className="px-4 py-3 text-right">التاريخ</th><th className="px-4 py-3 text-right">إجراءات</th>
                </tr></thead>
                <tbody>{orders.slice(0, 100).map(o => (
                  <tr key={o.id} className="border-b border-border/50 text-sm">
                    <td className="px-4 py-3 font-mono text-primary">{o.order_number}</td>
                    <td className="px-4 py-3 font-medium text-foreground">{getCustomerName(o.customer_id)}</td>
                    <td className="px-4 py-3 text-muted-foreground">{o.stores?.name || "—"}</td>
                    <td className="px-4 py-3 font-semibold">${Number(o.total).toFixed(2)}</td>
                    <td className="px-4 py-3 text-muted-foreground">{o.shipping_city || "—"}</td>
                    <td className="px-4 py-3 text-muted-foreground">{getDriverName(o.driver_id)}</td>
                    <td className="px-4 py-3"><span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColor(o.status)}`}>{statusAr[o.status] || o.status}</span></td>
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
                  </tr>
                ))}</tbody>
              </table>
              {orders.length === 0 && <div className="p-8 text-center text-muted-foreground">لا توجد طلبات</div>}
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
              {stores.length === 0 && <div className="p-8 text-center text-muted-foreground">لا توجد متاجر</div>}
            </div>
          </div>
        )}

        {/* Categories */}
        {activeTab === "categories" && (
          <div className="space-y-6">
            <h1 className="text-2xl font-display font-bold text-foreground">الفئات ({categories.length})</h1>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {categories.map(cat => (
                <div key={cat.id} className="rounded-xl border border-border bg-card p-4">
                  <h3 className="font-semibold text-foreground">{cat.name}</h3>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === "business_types" && <BusinessCategoriesAdmin />}

        {/* Finance Dashboard */}
        {activeTab === "finance" && <FinanceDashboard />}

        {/* Commissions (legacy - redirects to finance) */}
        {activeTab === "commissions" && <FinanceDashboard />}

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

        {/* Settings */}
        {activeTab === "settings" && (
          <div className="space-y-6">
            <h1 className="text-2xl font-display font-bold text-foreground">إعدادات المنصة العامة</h1>
            <div className="rounded-xl border border-border bg-card p-6 max-w-lg space-y-4">
              <div><Label>اسم المنصة</Label><Input defaultValue="Souk-HN" /></div>
              <div><Label>البريد الإلكتروني</Label><Input defaultValue="admin@souk-hn.com" /></div>
              <div><Label>العملة الافتراضية</Label><Input defaultValue="USD ($)" /></div>
              <div><Label>نسبة العمولة الافتراضية %</Label><Input defaultValue="10" type="number" /></div>
              <Button className="bg-gradient-to-r from-accent to-primary text-primary-foreground" onClick={() => toast({ title: "تم حفظ الإعدادات" })}>حفظ الإعدادات</Button>
            </div>
          </div>
        )}
      </main>
      <DashboardAIAssistant context="super_admin" onActionExecuted={fetchAll} />
    </div>
  );
};

export default SuperAdminPanel;
