import { useState, useEffect } from "react";
import { Package, ShoppingCart, AlertTriangle, Search, BarChart3, MessageSquare, Eye, Trash2, Edit, Plus, UserCheck } from "lucide-react";
import NotificationBell from "@/components/NotificationBell";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { toast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate, Link } from "react-router-dom";
import logo from "@/assets/logo.jpeg";
import CustomersAdmin from "@/components/CustomersAdmin";
import DashboardAIAssistant from "@/components/DashboardAIAssistant";

const navItems = [
  { icon: BarChart3, label: "نظرة عامة", id: "overview" },
  { icon: Package, label: "المنتجات", id: "products" },
  { icon: ShoppingCart, label: "الطلبات", id: "orders" },
  { icon: UserCheck, label: "الزبناء", id: "customers" },
  { icon: AlertTriangle, label: "تنبيهات المخزون", id: "inventory" },
  { icon: MessageSquare, label: "الرسائل", id: "messages" },
];

const StaffPanel = () => {
  const { user, roles, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("overview");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [products, setProducts] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [profiles, setProfiles] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const [productForm, setProductForm] = useState({ name: "", price: "", stock: "", description: "", category_id: "" });

  // Auth guard handled by ProtectedRoute

  useEffect(() => {
    if (user && roles.includes("staff")) {
      fetchAll();
      const channel = supabase
        .channel("staff-orders-realtime")
        .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => fetchAll())
        .subscribe();
      return () => { supabase.removeChannel(channel); };
    }
  }, [user, roles]);

  const fetchAll = async () => {
    const [prodRes, ordRes, catRes, profRes] = await Promise.all([
      supabase.from("products").select("*, stores(name), categories(name)").order("created_at", { ascending: false }),
      supabase.from("orders").select("*, order_items(*, products(name))").order("created_at", { ascending: false }),
      supabase.from("categories").select("*").order("name"),
      supabase.from("profiles").select("user_id, full_name, phone").order("created_at", { ascending: false }),
    ]);
    setProducts(prodRes.data || []);
    setOrders(ordRes.data || []);
    setCategories(catRes.data || []);
    setProfiles(profRes.data || []);
  };

  const getCustomerName = (userId: string) => {
    const p = profiles.find(pr => pr.user_id === userId);
    return p?.full_name || "—";
  };

  const getCustomerContact = (userId: string) => {
    const p = profiles.find(pr => pr.user_id === userId);
    return p?.phone || "—";
  };

  const handleDeleteProduct = async (id: string) => {
    await supabase.from("products").delete().eq("id", id);
    toast({ title: "تم حذف المنتج بنجاح" });
    fetchAll();
  };

  const handleUpdateOrderStatus = async (id: string, status: string) => {
    await supabase.from("orders").update({ status }).eq("id", id);
    toast({ title: `تم تحديث حالة الطلب إلى: ${status}` });
    fetchAll();
  };

  const statusColor = (status: string) => {
    const map: Record<string, string> = {
      delivered: "bg-green-500/20 text-green-400",
      shipped: "bg-green-500/20 text-green-400",
      out_for_delivery: "bg-green-500/20 text-green-400",
      processing: "bg-green-500/20 text-green-400",
      pending: "bg-destructive/20 text-destructive",
      cancelled: "bg-yellow-500/20 text-yellow-400",
      no_answer: "bg-orange-500/20 text-orange-400",
    };
    return map[status] || "bg-secondary text-muted-foreground";
  };

  const statusAr: Record<string, string> = {
    pending: "قيد الانتظار", processing: "قيد المعالجة", shipped: "تم الشحن",
    out_for_delivery: "في الطريق", delivered: "تم التسليم", cancelled: "ملغي",
    no_answer: "لم يجب",
  };

  const filteredProducts = products.filter(p => p.name.toLowerCase().includes(searchQuery.toLowerCase()));
  const lowStockProducts = products.filter(p => (p.stock || 0) <= 5);
  const pendingOrders = orders.filter(o => o.status === "pending").length;
  const totalRevenue = orders.filter(o => o.status === "delivered").reduce((s, o) => s + Number(o.total || 0), 0);

  if (authLoading) return <div className="flex h-screen items-center justify-center bg-background"><div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" /></div>;

  return (
    <div dir="rtl" className="flex h-screen bg-background overflow-hidden">
      {/* Sidebar */}
      <aside className={`${sidebarCollapsed ? "w-16" : "w-60"} border-l border-border bg-card flex flex-col transition-all duration-300`}>
        <div className="p-4 flex items-center justify-between border-b border-border">
          <div className="flex items-center gap-3">
            <Link to="/"><img src={logo} alt="Logo" className="h-9 w-9 rounded-full object-cover cursor-pointer hover:ring-2 hover:ring-primary/30 transition-all" /></Link>
            {!sidebarCollapsed && <span className="font-display font-bold text-gradient-gold text-lg">لوحة الموظفين</span>}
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

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-6">
        {/* Overview */}
        {activeTab === "overview" && (
          <div className="space-y-6">
            <h1 className="text-2xl font-display font-bold text-foreground">نظرة عامة</h1>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: "إجمالي المنتجات", value: products.length, icon: Package, color: "text-primary" },
                { label: "الطلبات المعلقة", value: pendingOrders, icon: ShoppingCart, color: "text-accent" },
                { label: "تنبيهات المخزون", value: lowStockProducts.length, icon: AlertTriangle, color: "text-destructive" },
                { label: "الإيرادات المحصّلة", value: `$${totalRevenue.toFixed(0)}`, icon: BarChart3, color: "text-green-400" },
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

            {/* Low stock alerts */}
            {lowStockProducts.length > 0 && (
              <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-4">
                <h3 className="font-display font-bold text-destructive mb-3 flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5" /> تنبيهات المخزون المنخفض
                </h3>
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {lowStockProducts.slice(0, 6).map(p => (
                    <div key={p.id} className="flex items-center justify-between rounded-lg bg-card p-3 border border-border">
                      <span className="text-sm font-medium text-foreground truncate">{p.name}</span>
                      <Badge variant="destructive" className="text-xs">{p.stock} متبقي</Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Recent orders */}
            <div className="rounded-xl border border-border bg-card overflow-x-auto">
              <div className="p-4 border-b border-border"><h2 className="font-display font-bold text-foreground">آخر الطلبات</h2></div>
              <table className="w-full">
                <thead><tr className="border-b border-border text-xs text-muted-foreground">
                  <th className="px-4 py-3 text-right">رقم الطلب</th>
                  <th className="px-4 py-3 text-right">الزبون</th>
                  <th className="px-4 py-3 text-right">الهاتف</th>
                  <th className="px-4 py-3 text-right">المجموع</th>
                  <th className="px-4 py-3 text-right">الحالة</th>
                  <th className="px-4 py-3 text-right">التاريخ</th>
                </tr></thead>
                <tbody>{orders.slice(0, 8).map(o => (
                  <tr key={o.id} className="border-b border-border/50 text-sm">
                    <td className="px-4 py-3 font-mono text-primary">{o.order_number}</td>
                    <td className="px-4 py-3 font-medium text-foreground">{getCustomerName(o.customer_id)}</td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {o.shipping_phone || getCustomerContact(o.customer_id)}
                    </td>
                    <td className="px-4 py-3 font-semibold">${Number(o.total).toFixed(2)}</td>
                    <td className="px-4 py-3"><span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColor(o.status)}`}>{statusAr[o.status] || o.status}</span></td>
                    <td className="px-4 py-3 text-muted-foreground">{new Date(o.created_at).toLocaleDateString("ar")}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          </div>
        )}

        {/* Products */}
        {activeTab === "products" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-display font-bold text-foreground">المنتجات ({filteredProducts.length})</h1>
              <Button onClick={() => navigate("/staff/add-product")} className="gap-2">
                <Plus className="h-4 w-4" /> إضافة منتج
              </Button>
            </div>
            <div className="relative max-w-md">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="البحث في المنتجات..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="pr-10" />
            </div>
            <div className="rounded-xl border border-border bg-card overflow-x-auto">
              <table className="w-full">
                <thead><tr className="border-b border-border text-xs text-muted-foreground">
                  <th className="px-4 py-3 text-right">صورة</th>
                  <th className="px-4 py-3 text-right">الاسم</th>
                  <th className="px-4 py-3 text-right">المتجر</th>
                  <th className="px-4 py-3 text-right">السعر</th>
                  <th className="px-4 py-3 text-right">المخزون</th>
                  <th className="px-4 py-3 text-right">الحالة</th>
                  <th className="px-4 py-3 text-right">إجراءات</th>
                </tr></thead>
                <tbody>{filteredProducts.slice(0, 50).map(p => (
                  <tr key={p.id} className="border-b border-border/50 text-sm">
                    <td className="px-4 py-2"><img src={p.image_url || "/placeholder.svg"} alt="" className="h-10 w-10 rounded-lg object-cover" /></td>
                    <td className="px-4 py-2 font-medium text-foreground max-w-[200px] truncate">{p.name}</td>
                    <td className="px-4 py-2 text-muted-foreground">{p.stores?.name || "—"}</td>
                    <td className="px-4 py-2 font-semibold text-accent">${Number(p.price).toFixed(2)}</td>
                    <td className="px-4 py-2">
                      <span className={`font-medium ${(p.stock || 0) <= 5 ? "text-destructive" : "text-foreground"}`}>{p.stock || 0}</span>
                    </td>
                    <td className="px-4 py-2"><Badge variant={p.status === "active" ? "default" : "secondary"} className="text-xs">{p.status === "active" ? "نشط" : "معطل"}</Badge></td>
                    <td className="px-4 py-2 flex gap-1">
                      <Button variant="ghost" size="icon" className="text-destructive h-8 w-8" onClick={() => handleDeleteProduct(p.id)}><Trash2 className="h-4 w-4" /></Button>
                    </td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          </div>
        )}

        {/* Orders */}
        {activeTab === "orders" && (
          <div className="space-y-6">
            <h1 className="text-2xl font-display font-bold text-foreground">إدارة الطلبات ({orders.length})</h1>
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
                  <th className="px-4 py-3 text-right">الهاتف</th>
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
                    <td className="px-4 py-3 text-muted-foreground">
                      {o.shipping_phone || getCustomerContact(o.customer_id)}
                    </td>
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

        {/* Inventory Alerts */}
        {activeTab === "inventory" && (
          <div className="space-y-6">
            <h1 className="text-2xl font-display font-bold text-foreground">تنبيهات المخزون</h1>
            <div className="grid gap-3 sm:grid-cols-3 mb-2">
              <div className="rounded-xl border border-border bg-card p-5 text-center">
                <p className="text-sm text-muted-foreground">نفد من المخزون</p>
                <p className="text-2xl font-bold text-destructive">{products.filter(p => (p.stock || 0) === 0).length}</p>
              </div>
              <div className="rounded-xl border border-border bg-card p-5 text-center">
                <p className="text-sm text-muted-foreground">مخزون منخفض (≤5)</p>
                <p className="text-2xl font-bold text-accent">{lowStockProducts.length}</p>
              </div>
              <div className="rounded-xl border border-border bg-card p-5 text-center">
                <p className="text-sm text-muted-foreground">مخزون كافي</p>
                <p className="text-2xl font-bold text-green-400">{products.filter(p => (p.stock || 0) > 5).length}</p>
              </div>
            </div>
            <div className="rounded-xl border border-border bg-card overflow-x-auto">
              <table className="w-full">
                <thead><tr className="border-b border-border text-xs text-muted-foreground">
                  <th className="px-4 py-3 text-right">المنتج</th>
                  <th className="px-4 py-3 text-right">المتجر</th>
                  <th className="px-4 py-3 text-right">الكمية</th>
                  <th className="px-4 py-3 text-right">الحالة</th>
                </tr></thead>
                <tbody>{products.sort((a, b) => (a.stock || 0) - (b.stock || 0)).map(p => (
                  <tr key={p.id} className="border-b border-border/50 text-sm">
                    <td className="px-4 py-3 font-medium text-foreground">{p.name}</td>
                    <td className="px-4 py-3 text-muted-foreground">{p.stores?.name || "—"}</td>
                    <td className="px-4 py-3 font-bold">{p.stock || 0}</td>
                    <td className="px-4 py-3">
                      {(p.stock || 0) === 0 ? <Badge variant="destructive">نفد</Badge> :
                       (p.stock || 0) <= 5 ? <Badge className="bg-yellow-500/20 text-yellow-400 border-0">منخفض</Badge> :
                       <Badge className="bg-green-500/20 text-green-400 border-0">متوفر</Badge>}
                    </td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          </div>
        )}

        {/* Customers */}
        {activeTab === "customers" && <CustomersAdmin />}

        {/* Messages placeholder */}
        {activeTab === "messages" && (
          <div className="space-y-6">
            <h1 className="text-2xl font-display font-bold text-foreground">الرسائل</h1>
            <div className="rounded-xl border border-border bg-card p-12 text-center">
              <MessageSquare className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
              <p className="text-lg font-display font-bold text-foreground mb-2">لا توجد رسائل حالياً</p>
              <p className="text-sm text-muted-foreground">ستظهر هنا رسائل العملاء والاستفسارات</p>
            </div>
          </div>
        )}
      </main>
      <DashboardAIAssistant context="staff" onActionExecuted={fetchAll} />
    </div>
  );
};

export default StaffPanel;
