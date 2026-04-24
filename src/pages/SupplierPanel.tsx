import { useState, useEffect } from "react";
import { Package, ShoppingCart, BarChart3, DollarSign, Eye, TrendingUp, Archive } from "lucide-react";
import DashboardAIAssistant from "@/components/DashboardAIAssistant";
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

const navItems = [
  { icon: BarChart3, label: "نظرة عامة", id: "overview" },
  { icon: Package, label: "منتجاتي", id: "products" },
  { icon: ShoppingCart, label: "الطلبات", id: "orders" },
  { icon: Archive, label: "المخزون", id: "inventory" },
  { icon: DollarSign, label: "الأرباح", id: "earnings" },
];

const SupplierPanel = () => {
  const { user, roles, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("overview");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [store, setStore] = useState<any>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [productForm, setProductForm] = useState({ name: "", price: "", stock: "", description: "", category_id: "" });

  // Auth guard handled by ProtectedRoute

  useEffect(() => {
    if (user && roles.includes("supplier")) {
      fetchStore();
      fetchCategories();
    }
  }, [user, roles]);

  const fetchStore = async () => {
    const { data } = await supabase.from("stores").select("*").eq("owner_id", user!.id).single();
    if (data) {
      setStore(data);
      fetchProducts(data.id);
      fetchOrders(data.id);
    }
  };

  const fetchProducts = async (storeId: string) => {
    const { data } = await supabase.from("products").select("*, categories(name)").eq("store_id", storeId).order("created_at", { ascending: false });
    setProducts(data || []);
  };

  const fetchOrders = async (storeId: string) => {
    const { data } = await supabase.from("orders").select("*, order_items(*, products(name, price))").eq("store_id", storeId).order("created_at", { ascending: false });
    setOrders(data || []);
  };

  const fetchCategories = async () => {
    const { data } = await supabase.from("categories").select("*").order("name");
    setCategories(data || []);
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!store) return toast({ title: "لا يوجد متجر مرتبط بحسابك", variant: "destructive" });
    const { error } = await supabase.from("products").insert({
      name: productForm.name,
      price: parseFloat(productForm.price),
      stock: parseInt(productForm.stock) || 0,
      description: productForm.description,
      category_id: productForm.category_id || null,
      store_id: store.id,
    });
    if (error) {
      toast({ title: "خطأ في إضافة المنتج", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "تم إضافة المنتج بنجاح" });
      setProductForm({ name: "", price: "", stock: "", description: "", category_id: "" });
      fetchProducts(store.id);
    }
  };

  const handleUpdateStock = async (productId: string, newStock: number) => {
    await supabase.from("products").update({ stock: newStock }).eq("id", productId);
    toast({ title: "تم تحديث المخزون" });
    if (store) fetchProducts(store.id);
  };

  const statusAr: Record<string, string> = {
    pending: "قيد الانتظار", processing: "قيد المعالجة", shipped: "تم الشحن",
    out_for_delivery: "في الطريق", delivered: "تم التسليم", cancelled: "ملغي",
  };

  const statusColor = (status: string) => {
    const map: Record<string, string> = {
      delivered: "bg-green-500/20 text-green-400",
      shipped: "bg-primary/20 text-primary",
      pending: "bg-yellow-500/20 text-yellow-400",
      cancelled: "bg-destructive/20 text-destructive",
    };
    return map[status] || "bg-secondary text-muted-foreground";
  };

  const totalEarnings = orders.filter(o => o.status === "delivered").reduce((s, o) => s + Number(o.total || 0), 0);
  const totalProducts = products.length;
  const lowStock = products.filter(p => (p.stock || 0) <= 5).length;

  if (authLoading) return <div className="flex h-screen items-center justify-center bg-background"><div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" /></div>;

  return (
    <div dir="rtl" className="flex h-screen bg-background overflow-hidden">
      {/* Sidebar */}
      <aside className={`${sidebarCollapsed ? "w-16" : "w-60"} border-l border-border bg-card flex flex-col transition-all duration-300`}>
        <div className="p-4 flex items-center justify-between border-b border-border">
          <div className="flex items-center gap-3">
            <Link to="/"><img src={logo} alt="Logo" className="h-9 w-9 rounded-full object-cover cursor-pointer hover:ring-2 hover:ring-primary/30 transition-all" /></Link>
            {!sidebarCollapsed && <span className="font-display font-bold text-gradient-gold text-lg">لوحة الموزع</span>}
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
        {/* Overview */}
        {activeTab === "overview" && (
          <div className="space-y-6">
            <h1 className="text-2xl font-display font-bold text-foreground">مرحباً، {store?.name || "الموزع"}</h1>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: "إجمالي المنتجات", value: totalProducts, icon: Package, color: "text-primary" },
                { label: "الطلبات", value: orders.length, icon: ShoppingCart, color: "text-accent" },
                { label: "الأرباح", value: `$${totalEarnings.toFixed(0)}`, icon: DollarSign, color: "text-green-400" },
                { label: "مخزون منخفض", value: lowStock, icon: Archive, color: "text-destructive" },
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

            {/* Recent orders */}
            <div className="rounded-xl border border-border bg-card overflow-x-auto">
              <div className="p-4 border-b border-border"><h2 className="font-display font-bold text-foreground">آخر الطلبات</h2></div>
              <table className="w-full">
                <thead><tr className="border-b border-border text-xs text-muted-foreground">
                  <th className="px-4 py-3 text-right">رقم الطلب</th>
                  <th className="px-4 py-3 text-right">المجموع</th>
                  <th className="px-4 py-3 text-right">الحالة</th>
                  <th className="px-4 py-3 text-right">التاريخ</th>
                </tr></thead>
                <tbody>{orders.slice(0, 5).map(o => (
                  <tr key={o.id} className="border-b border-border/50 text-sm">
                    <td className="px-4 py-3 font-mono text-primary">{o.order_number}</td>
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
            <h1 className="text-2xl font-display font-bold text-foreground">منتجاتي ({products.length})</h1>
            
            {/* Add Product Form */}
            <form onSubmit={handleAddProduct} className="rounded-xl border border-border bg-card p-6 space-y-4">
              <h3 className="font-display font-bold text-foreground">إضافة منتج جديد</h3>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div><Label>اسم المنتج</Label><Input value={productForm.name} onChange={e => setProductForm(f => ({ ...f, name: e.target.value }))} required /></div>
                <div><Label>السعر</Label><Input type="number" step="0.01" value={productForm.price} onChange={e => setProductForm(f => ({ ...f, price: e.target.value }))} required /></div>
                <div><Label>الكمية</Label><Input type="number" value={productForm.stock} onChange={e => setProductForm(f => ({ ...f, stock: e.target.value }))} /></div>
                <div>
                  <Label>الفئة</Label>
                  <select className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-foreground" value={productForm.category_id} onChange={e => setProductForm(f => ({ ...f, category_id: e.target.value }))}>
                    <option value="">بدون فئة</option>
                    {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
              </div>
              <div><Label>الوصف</Label><Input value={productForm.description} onChange={e => setProductForm(f => ({ ...f, description: e.target.value }))} /></div>
              <Button type="submit" className="gradient-blue text-primary-foreground">إضافة المنتج</Button>
            </form>

            {/* Products table */}
            <div className="rounded-xl border border-border bg-card overflow-x-auto">
              <table className="w-full">
                <thead><tr className="border-b border-border text-xs text-muted-foreground">
                  <th className="px-4 py-3 text-right">المنتج</th>
                  <th className="px-4 py-3 text-right">الفئة</th>
                  <th className="px-4 py-3 text-right">السعر</th>
                  <th className="px-4 py-3 text-right">المخزون</th>
                  <th className="px-4 py-3 text-right">الحالة</th>
                </tr></thead>
                <tbody>{products.map(p => (
                  <tr key={p.id} className="border-b border-border/50 text-sm">
                    <td className="px-4 py-3 font-medium text-foreground">{p.name}</td>
                    <td className="px-4 py-3 text-muted-foreground">{p.categories?.name || "—"}</td>
                    <td className="px-4 py-3 font-semibold text-accent">${Number(p.price).toFixed(2)}</td>
                    <td className="px-4 py-3"><span className={`font-bold ${(p.stock || 0) <= 5 ? "text-destructive" : "text-foreground"}`}>{p.stock || 0}</span></td>
                    <td className="px-4 py-3"><Badge variant={p.status === "active" ? "default" : "secondary"}>{p.status === "active" ? "نشط" : "معطل"}</Badge></td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          </div>
        )}

        {/* Orders */}
        {activeTab === "orders" && (
          <div className="space-y-6">
            <h1 className="text-2xl font-display font-bold text-foreground">طلبات منتجاتي ({orders.length})</h1>
            <div className="rounded-xl border border-border bg-card overflow-x-auto">
              <table className="w-full">
                <thead><tr className="border-b border-border text-xs text-muted-foreground">
                  <th className="px-4 py-3 text-right">رقم الطلب</th>
                  <th className="px-4 py-3 text-right">المنتجات</th>
                  <th className="px-4 py-3 text-right">المجموع</th>
                  <th className="px-4 py-3 text-right">الحالة</th>
                  <th className="px-4 py-3 text-right">التاريخ</th>
                </tr></thead>
                <tbody>{orders.map(o => (
                  <tr key={o.id} className="border-b border-border/50 text-sm">
                    <td className="px-4 py-3 font-mono text-primary">{o.order_number}</td>
                    <td className="px-4 py-3 text-muted-foreground text-xs">
                      {o.order_items?.map((i: any) => i.products?.name).filter(Boolean).join(", ") || "—"}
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

        {/* Inventory */}
        {activeTab === "inventory" && (
          <div className="space-y-6">
            <h1 className="text-2xl font-display font-bold text-foreground">إدارة المخزون</h1>
            <div className="rounded-xl border border-border bg-card overflow-x-auto">
              <table className="w-full">
                <thead><tr className="border-b border-border text-xs text-muted-foreground">
                  <th className="px-4 py-3 text-right">المنتج</th>
                  <th className="px-4 py-3 text-right">الكمية الحالية</th>
                  <th className="px-4 py-3 text-right">الحالة</th>
                  <th className="px-4 py-3 text-right">تحديث</th>
                </tr></thead>
                <tbody>{products.map(p => (
                  <tr key={p.id} className="border-b border-border/50 text-sm">
                    <td className="px-4 py-3 font-medium text-foreground">{p.name}</td>
                    <td className="px-4 py-3 font-bold">{p.stock || 0}</td>
                    <td className="px-4 py-3">
                      {(p.stock || 0) === 0 ? <Badge variant="destructive">نفد</Badge> :
                       (p.stock || 0) <= 5 ? <Badge className="bg-yellow-500/20 text-yellow-400 border-0">منخفض</Badge> :
                       <Badge className="bg-green-500/20 text-green-400 border-0">متوفر</Badge>}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Input type="number" defaultValue={p.stock || 0} className="w-20 h-8 text-xs" id={`stock-${p.id}`} />
                        <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => {
                          const val = parseInt((document.getElementById(`stock-${p.id}`) as HTMLInputElement)?.value || "0");
                          handleUpdateStock(p.id, val);
                        }}>تحديث</Button>
                      </div>
                    </td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          </div>
        )}

        {/* Earnings */}
        {activeTab === "earnings" && (
          <div className="space-y-6">
            <h1 className="text-2xl font-display font-bold text-foreground">الأرباح</h1>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-border bg-card p-6 text-center">
                <DollarSign className="h-8 w-8 mx-auto text-green-400 mb-2" />
                <p className="text-sm text-muted-foreground mb-1">إجمالي الأرباح</p>
                <p className="text-3xl font-bold font-display text-foreground">${totalEarnings.toFixed(2)}</p>
              </div>
              <div className="rounded-xl border border-border bg-card p-6 text-center">
                <ShoppingCart className="h-8 w-8 mx-auto text-primary mb-2" />
                <p className="text-sm text-muted-foreground mb-1">الطلبات المكتملة</p>
                <p className="text-3xl font-bold font-display text-foreground">{orders.filter(o => o.status === "delivered").length}</p>
              </div>
              <div className="rounded-xl border border-border bg-card p-6 text-center">
                <TrendingUp className="h-8 w-8 mx-auto text-accent mb-2" />
                <p className="text-sm text-muted-foreground mb-1">متوسط قيمة الطلب</p>
                <p className="text-3xl font-bold font-display text-foreground">
                  ${orders.length > 0 ? (totalEarnings / Math.max(orders.filter(o => o.status === "delivered").length, 1)).toFixed(2) : "0.00"}
                </p>
              </div>
            </div>

            {/* Earnings per order */}
            <div className="rounded-xl border border-border bg-card overflow-x-auto">
              <div className="p-4 border-b border-border"><h2 className="font-display font-bold text-foreground">تفاصيل الأرباح</h2></div>
              <table className="w-full">
                <thead><tr className="border-b border-border text-xs text-muted-foreground">
                  <th className="px-4 py-3 text-right">رقم الطلب</th>
                  <th className="px-4 py-3 text-right">المبلغ</th>
                  <th className="px-4 py-3 text-right">الحالة</th>
                  <th className="px-4 py-3 text-right">التاريخ</th>
                </tr></thead>
                <tbody>{orders.filter(o => o.status === "delivered").map(o => (
                  <tr key={o.id} className="border-b border-border/50 text-sm">
                    <td className="px-4 py-3 font-mono text-primary">{o.order_number}</td>
                    <td className="px-4 py-3 font-semibold text-green-400">${Number(o.total).toFixed(2)}</td>
                    <td className="px-4 py-3"><Badge className="bg-green-500/20 text-green-400 border-0">مكتمل</Badge></td>
                    <td className="px-4 py-3 text-muted-foreground">{new Date(o.created_at).toLocaleDateString("ar")}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          </div>
        )}
      </main>
      <DashboardAIAssistant context="supplier" />
    </div>
  );
};

export default SupplierPanel;
