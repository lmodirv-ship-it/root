import { useState, useEffect } from "react";
import { Users, ShoppingCart, BarChart3, ClipboardList, UserCheck, UserPlus, Eye, Trash2, FileText } from "lucide-react";
import DashboardAIAssistant from "@/components/DashboardAIAssistant";
import NotificationBell from "@/components/NotificationBell";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate, Link } from "react-router-dom";
import logo from "@/assets/logo.jpeg";
import CustomersAdmin from "@/components/CustomersAdmin";

const navItems = [
  { icon: BarChart3, label: "نظرة عامة", id: "overview" },
  { icon: Users, label: "الموظفين", id: "staff" },
  { icon: ShoppingCart, label: "الطلبات", id: "orders" },
  { icon: UserCheck, label: "الزبناء", id: "customers" },
  { icon: FileText, label: "التقارير", id: "reports" },
];

const SupervisorPanel = () => {
  const { user, roles, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("overview");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [assignedStaff, setAssignedStaff] = useState<any[]>([]);
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);

  useEffect(() => {
    if (user && roles.includes("supervisor")) {
      fetchAll();
      const channel = supabase
        .channel("supervisor-orders-realtime")
        .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => fetchAll())
        .subscribe();
      return () => { supabase.removeChannel(channel); };
    }
  }, [user, roles]);

  const fetchAll = async () => {
    const [assignRes, usersRes, ordRes, prodRes] = await Promise.all([
      supabase.from("staff_assignments").select("*").eq("supervisor_user_id", user!.id),
      supabase.from("profiles").select("*, user_roles(role)").order("created_at", { ascending: false }),
      supabase.from("orders").select("*").order("created_at", { ascending: false }),
      supabase.from("products").select("*, stores(name)").order("created_at", { ascending: false }),
    ]);
    const assignments = assignRes.data || [];
    const staffIds = assignments.map(a => a.staff_user_id);
    const users = usersRes.data || [];
    setAssignedStaff(users.filter(u => staffIds.includes(u.user_id)));
    setAllUsers(users);
    setOrders(ordRes.data || []);
    setProducts(prodRes.data || []);
  };

  const handleAssignStaff = async (staffUserId: string) => {
    const { error } = await supabase.from("staff_assignments").insert({
      staff_user_id: staffUserId,
      supervisor_user_id: user!.id,
    } as any);
    if (error) {
      toast({ title: "خطأ", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "تم تعيين الموظف بنجاح" });
      fetchAll();
    }
  };

  const handleRemoveStaff = async (staffUserId: string) => {
    await supabase.from("staff_assignments").delete()
      .eq("staff_user_id", staffUserId)
      .eq("supervisor_user_id", user!.id);
    toast({ title: "تم إزالة الموظف" });
    fetchAll();
  };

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

  const handleUpdateOrderStatus = async (id: string, status: string) => {
    await supabase.from("orders").update({ status }).eq("id", id);
    toast({ title: `تم تحديث حالة الطلب إلى: ${statusAr[status] || status}` });
    fetchAll();
  };

  const roleAr: Record<string, string> = {
    admin: "مدير", supervisor: "مُسَيِّر", staff: "موظف", supplier: "موزع", seller: "بائع", driver: "سائق", customer: "عميل",
  };

  const getCustomerName = (userId: string) => {
    const p = allUsers.find(u => u.user_id === userId);
    return p?.full_name || "—";
  };

  const staffUsers = allUsers.filter(u => u.user_roles?.some((r: any) => r.role === "staff"));
  const assignedStaffIds = assignedStaff.map(s => s.user_id);
  const unassignedStaff = staffUsers.filter(u => !assignedStaffIds.includes(u.user_id));
  const pendingOrders = orders.filter(o => o.status === "pending").length;
  const completedOrders = orders.filter(o => o.status === "delivered").length;

  if (authLoading) return <div className="flex h-screen items-center justify-center bg-background"><div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" /></div>;

  return (
    <div dir="rtl" className="flex h-screen bg-background overflow-hidden">
      <aside className={`${sidebarCollapsed ? "w-16" : "w-60"} border-l border-border bg-card flex flex-col transition-all duration-300`}>
        <div className="p-4 flex items-center justify-between border-b border-border">
          <div className="flex items-center gap-3">
            <Link to="/"><img src={logo} alt="Logo" className="h-9 w-9 rounded-full object-cover cursor-pointer hover:ring-2 hover:ring-primary/30 transition-all" /></Link>
            {!sidebarCollapsed && <span className="font-display font-bold text-gradient-gold text-lg">لوحة المُسَيِّر</span>}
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

      <main className="flex-1 overflow-y-auto p-6">
        {/* Overview */}
        {activeTab === "overview" && (
          <div className="space-y-6">
            <h1 className="text-2xl font-display font-bold text-foreground">نظرة عامة</h1>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: "الموظفون التابعون", value: assignedStaff.length, icon: Users, color: "text-primary" },
                { label: "الطلبات المعلقة", value: pendingOrders, icon: ShoppingCart, color: "text-accent" },
                { label: "الطلبات المكتملة", value: completedOrders, icon: ClipboardList, color: "text-green-400" },
                { label: "إجمالي المنتجات", value: products.length, icon: BarChart3, color: "text-primary" },
              ].map(({ label, value, icon: Icon, color }) => (
                <div key={label} className="rounded-xl border border-border bg-card p-5">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm text-muted-foreground">{label}</span>
                    <Icon className={`h-5 w-5 ${color}`} />
                  </div>
                  <p className="text-2xl font-bold font-display text-foreground">{value}</p>
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-border bg-card overflow-x-auto">
              <div className="p-4 border-b border-border"><h2 className="font-display font-bold text-foreground">آخر الطلبات</h2></div>
              <table className="w-full">
                <thead><tr className="border-b border-border text-xs text-muted-foreground">
                  <th className="px-4 py-3 text-right">رقم الطلب</th>
                  <th className="px-4 py-3 text-right">الزبون</th>
                  <th className="px-4 py-3 text-right">المجموع</th>
                  <th className="px-4 py-3 text-right">الحالة</th>
                  <th className="px-4 py-3 text-right">التاريخ</th>
                </tr></thead>
                <tbody>{orders.slice(0, 8).map(o => (
                  <tr key={o.id} className="border-b border-border/50 text-sm">
                    <td className="px-4 py-3 font-mono text-primary">{o.order_number}</td>
                    <td className="px-4 py-3 font-medium text-foreground">{getCustomerName(o.customer_id)}</td>
                    <td className="px-4 py-3 font-semibold">${Number(o.total).toFixed(2)}</td>
                    <td className="px-4 py-3"><span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColor(o.status)}`}>{statusAr[o.status] || o.status}</span></td>
                    <td className="px-4 py-3 text-muted-foreground">{new Date(o.created_at).toLocaleDateString("ar")}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          </div>
        )}

        {/* Staff Management */}
        {activeTab === "staff" && (
          <div className="space-y-6">
            <h1 className="text-2xl font-display font-bold text-foreground">إدارة الموظفين ({assignedStaff.length})</h1>

            {unassignedStaff.length > 0 && (
              <div className="rounded-xl border border-border bg-card p-6">
                <h3 className="font-display font-bold text-foreground mb-4">إضافة موظف إلى فريقك</h3>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {unassignedStaff.map(u => (
                    <div key={u.id} className="flex items-center justify-between rounded-lg border border-border p-3">
                      <div>
                        <p className="text-sm font-medium text-foreground">{u.full_name || "بدون اسم"}</p>
                        <p className="text-xs text-muted-foreground">{u.user_roles?.map((r: any) => roleAr[r.role] || r.role).join(", ")}</p>
                      </div>
                      <Button size="sm" variant="outline" className="text-xs" onClick={() => handleAssignStaff(u.user_id)}>
                        <UserPlus className="h-3 w-3 ml-1" />إضافة
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="rounded-xl border border-border bg-card overflow-x-auto">
              <div className="p-4 border-b border-border"><h2 className="font-display font-bold text-foreground">الموظفون التابعون لك</h2></div>
              <table className="w-full">
                <thead><tr className="border-b border-border text-xs text-muted-foreground">
                  <th className="px-4 py-3 text-right">الاسم</th>
                  <th className="px-4 py-3 text-right">الهاتف</th>
                  <th className="px-4 py-3 text-right">المدينة</th>
                  <th className="px-4 py-3 text-right">الأدوار</th>
                  <th className="px-4 py-3 text-right">إجراءات</th>
                </tr></thead>
                <tbody>{assignedStaff.map(u => (
                  <tr key={u.id} className="border-b border-border/50 text-sm">
                    <td className="px-4 py-3 font-medium text-foreground">{u.full_name || "—"}</td>
                    <td className="px-4 py-3 text-muted-foreground">{u.phone || "—"}</td>
                    <td className="px-4 py-3 text-muted-foreground">{u.city || "—"}</td>
                    <td className="px-4 py-3">{u.user_roles?.map((r: any) => <Badge key={r.role} className="ml-1 bg-primary/10 text-primary border-0 text-xs">{roleAr[r.role] || r.role}</Badge>)}</td>
                    <td className="px-4 py-3">
                      <Button size="sm" variant="ghost" className="text-destructive text-xs" onClick={() => handleRemoveStaff(u.user_id)}>
                        <Trash2 className="h-3 w-3 ml-1" />إزالة
                      </Button>
                    </td>
                  </tr>
                ))}</tbody>
              </table>
              {assignedStaff.length === 0 && (
                <div className="p-8 text-center text-muted-foreground">لا يوجد موظفون تابعون لك حالياً</div>
              )}
            </div>
          </div>
        )}

        {/* Orders */}
        {activeTab === "orders" && (
          <div className="space-y-6">
            <h1 className="text-2xl font-display font-bold text-foreground">متابعة الطلبات ({orders.length})</h1>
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
                  <th className="px-4 py-3 text-right">رقم الطلب</th>
                  <th className="px-4 py-3 text-right">الزبون</th>
                  <th className="px-4 py-3 text-right">المجموع</th>
                  <th className="px-4 py-3 text-right">الحالة</th>
                  <th className="px-4 py-3 text-right">العنوان</th>
                  <th className="px-4 py-3 text-right">التاريخ</th>
                  <th className="px-4 py-3 text-right">إجراءات</th>
                </tr></thead>
                <tbody>{orders.map(o => (
                  <tr key={o.id} className="border-b border-border/50 text-sm">
                    <td className="px-4 py-3 font-mono text-primary">{o.order_number}</td>
                    <td className="px-4 py-3 font-medium text-foreground">{getCustomerName(o.customer_id)}</td>
                    <td className="px-4 py-3 font-semibold">${Number(o.total).toFixed(2)}</td>
                    <td className="px-4 py-3"><span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColor(o.status)}`}>{statusAr[o.status] || o.status}</span></td>
                    <td className="px-4 py-3 text-muted-foreground text-xs">{o.shipping_address || "—"}, {o.shipping_city || ""}</td>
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
            </div>
          </div>
        )}

        {/* Customers */}
        {activeTab === "customers" && <CustomersAdmin />}

        {/* Reports */}
        {activeTab === "reports" && (
          <div className="space-y-6">
            <h1 className="text-2xl font-display font-bold text-foreground">التقارير</h1>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-border bg-card p-6 text-center">
                <ShoppingCart className="h-8 w-8 mx-auto text-primary mb-2" />
                <p className="text-sm text-muted-foreground mb-1">إجمالي الطلبات</p>
                <p className="text-3xl font-bold font-display text-foreground">{orders.length}</p>
              </div>
              <div className="rounded-xl border border-border bg-card p-6 text-center">
                <UserCheck className="h-8 w-8 mx-auto text-green-400 mb-2" />
                <p className="text-sm text-muted-foreground mb-1">الموظفون النشطون</p>
                <p className="text-3xl font-bold font-display text-foreground">{assignedStaff.length}</p>
              </div>
              <div className="rounded-xl border border-border bg-card p-6 text-center">
                <BarChart3 className="h-8 w-8 mx-auto text-accent mb-2" />
                <p className="text-sm text-muted-foreground mb-1">معدل الإنجاز</p>
                <p className="text-3xl font-bold font-display text-foreground">
                  {orders.length > 0 ? Math.round((completedOrders / orders.length) * 100) : 0}%
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-border bg-card p-6">
              <h3 className="font-display font-bold text-foreground mb-4">ملخص الأداء</h3>
              <div className="space-y-3">
                {["pending", "processing", "shipped", "delivered", "cancelled"].map(s => {
                  const count = orders.filter(o => o.status === s).length;
                  const pct = orders.length > 0 ? (count / orders.length) * 100 : 0;
                  return (
                    <div key={s} className="flex items-center gap-3">
                      <span className="text-sm text-muted-foreground w-28">{statusAr[s]}</span>
                      <div className="flex-1 h-3 rounded-full bg-secondary overflow-hidden">
                        <div className={`h-full rounded-full ${s === "delivered" ? "bg-green-500" : s === "cancelled" ? "bg-destructive" : "bg-primary"}`} style={{ width: `${pct}%` }} />
                      </div>
                      <span className="text-sm font-medium text-foreground w-12 text-left">{count}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </main>
      <DashboardAIAssistant context="supervisor" onActionExecuted={fetchAll} />
    </div>
  );
};
export default SupervisorPanel;
