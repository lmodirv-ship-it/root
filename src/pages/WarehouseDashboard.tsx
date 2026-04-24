import { useState, useEffect } from "react";
import { Warehouse, Package, ShoppingCart, AlertTriangle, ArrowLeftRight, Plus, Trash2, Search, CheckCircle, Clock, Truck, PackageCheck, Eye, ChevronLeft } from "lucide-react";
import DashboardAIAssistant from "@/components/DashboardAIAssistant";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate, Link } from "react-router-dom";
import NotificationBell from "@/components/NotificationBell";
import logo from "@/assets/logo.jpeg";

const STAGES = [
  { key: "pending", label: "طلب جديد", icon: Clock, color: "bg-yellow-500/20 text-yellow-400" },
  { key: "preparing", label: "قيد التجهيز", icon: Package, color: "bg-blue-500/20 text-blue-400" },
  { key: "packed", label: "تم التعبئة", icon: PackageCheck, color: "bg-primary/20 text-primary" },
  { key: "ready_for_pickup", label: "جاهز للتوصيل", icon: Truck, color: "bg-accent/20 text-accent" },
  { key: "in_delivery", label: "قيد التوصيل", icon: ArrowLeftRight, color: "bg-purple-500/20 text-purple-400" },
  { key: "delivered", label: "تم التسليم", icon: CheckCircle, color: "bg-green-500/20 text-green-400" },
];

const navItems = [
  { icon: Warehouse, label: "نظرة عامة", id: "overview" },
  { icon: ShoppingCart, label: "تدفق الطلبات", id: "fulfillment" },
  { icon: Package, label: "المخزون", id: "inventory" },
  { icon: Warehouse, label: "المستودعات", id: "warehouses" },
  { icon: AlertTriangle, label: "تنبيهات المخزون", id: "alerts" },
];

const WarehouseDashboard = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("overview");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [orders, setOrders] = useState<any[]>([]);
  const [fulfillments, setFulfillments] = useState<any[]>([]);
  const [inventory, setInventory] = useState<any[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [newWarehouse, setNewWarehouse] = useState({ name: "", city: "", address: "", phone: "" });

  useEffect(() => {
    if (user) fetchAll();
  }, [user]);

  const fetchAll = async () => {
    const [ordRes, fulRes, invRes, whRes, prodRes] = await Promise.all([
      supabase.from("orders").select("*, order_items(*, products(name, image_url))").order("created_at", { ascending: false }),
      supabase.from("order_fulfillment").select("*").order("created_at", { ascending: false }),
      supabase.from("warehouse_inventory").select("*, products(name, image_url, stock), warehouses(name)").order("updated_at", { ascending: false }),
      supabase.from("warehouses").select("*").order("created_at", { ascending: false }),
      supabase.from("products").select("id, name, stock, image_url").order("name"),
    ]);
    setOrders(ordRes.data || []);
    setFulfillments(fulRes.data || []);
    setInventory(invRes.data || []);
    setWarehouses(whRes.data || []);
    setProducts(prodRes.data || []);
  };

  const getLatestStage = (orderId: string) => {
    const stages = fulfillments.filter(f => f.order_id === orderId).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    return stages[0]?.stage || "pending";
  };

  const handleAdvanceStage = async (orderId: string, nextStage: string, warehouseId?: string) => {
    await supabase.from("order_fulfillment").insert({
      order_id: orderId,
      stage: nextStage,
      handled_by: user?.id,
      warehouse_id: warehouseId || null,
    });

    // Update order status mapping
    const statusMap: Record<string, string> = {
      preparing: "processing",
      packed: "processing",
      ready_for_pickup: "shipped",
      in_delivery: "out_for_delivery",
      delivered: "delivered",
    };
    if (statusMap[nextStage]) {
      await supabase.from("orders").update({ status: statusMap[nextStage] }).eq("id", orderId);
    }

    toast({ title: `تم تحديث حالة الطلب إلى: ${STAGES.find(s => s.key === nextStage)?.label}` });
    fetchAll();
  };

  const handleAddWarehouse = async () => {
    if (!newWarehouse.name.trim()) return;
    const { error } = await supabase.from("warehouses").insert({
      ...newWarehouse,
      manager_id: user?.id,
    });
    if (error) {
      toast({ title: "خطأ", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "تم إضافة المستودع" });
      setNewWarehouse({ name: "", city: "", address: "", phone: "" });
      fetchAll();
    }
  };

  const handleDeleteWarehouse = async (id: string) => {
    await supabase.from("warehouses").delete().eq("id", id);
    toast({ title: "تم حذف المستودع" });
    fetchAll();
  };

  const handleUpdateInventory = async (warehouseId: string, productId: string, quantity: number) => {
    const { error } = await supabase.from("warehouse_inventory").upsert({
      warehouse_id: warehouseId,
      product_id: productId,
      quantity,
      updated_at: new Date().toISOString(),
    }, { onConflict: "warehouse_id,product_id" });
    if (error) {
      toast({ title: "خطأ", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "تم تحديث المخزون" });
      fetchAll();
    }
  };

  const lowStockItems = inventory.filter(i => i.quantity <= i.min_quantity);
  const stageCount = (stage: string) => orders.filter(o => getLatestStage(o.id) === stage).length;

  const getNextStage = (current: string) => {
    const idx = STAGES.findIndex(s => s.key === current);
    return idx < STAGES.length - 1 ? STAGES[idx + 1].key : null;
  };

  if (authLoading) return <div className="flex h-screen items-center justify-center bg-background"><div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" /></div>;

  return (
    <div dir="rtl" className="flex h-screen bg-background overflow-hidden">
      {/* Sidebar */}
      <aside className={`${sidebarCollapsed ? "w-16" : "w-60"} border-l border-border bg-card flex flex-col transition-all duration-300`}>
        <div className="p-4 flex items-center justify-between border-b border-border">
          <div className="flex items-center gap-3">
            <Link to="/"><img src={logo} alt="Logo" className="h-9 w-9 rounded-full object-cover cursor-pointer hover:ring-2 hover:ring-primary/30 transition-all" /></Link>
            {!sidebarCollapsed && <span className="font-display font-bold text-primary text-lg">المستودع</span>}
          </div>
          {!sidebarCollapsed && <NotificationBell />}
        </div>
        <nav className="flex-1 p-2 space-y-1">
          {navItems.map(({ icon: Icon, label, id }) => (
            <button key={id} onClick={() => setActiveTab(id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${activeTab === id ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-secondary hover:text-foreground"}`}>
              <Icon className="h-4 w-4 shrink-0" />{!sidebarCollapsed && label}
            </button>
          ))}
        </nav>
        <div className="p-2 border-t border-border">
          <button onClick={() => setSidebarCollapsed(!sidebarCollapsed)} className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-muted-foreground hover:bg-secondary">
            <Eye className="h-4 w-4" />{!sidebarCollapsed && "طي القائمة"}
          </button>
          <button onClick={() => navigate("/")} className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-muted-foreground hover:bg-secondary mt-1">
            <ChevronLeft className="h-4 w-4" />{!sidebarCollapsed && "الرجوع"}
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto p-6">
        {/* Overview */}
        {activeTab === "overview" && (
          <div className="space-y-6">
            <h1 className="text-2xl font-display font-bold text-foreground flex items-center gap-3">
              <Warehouse className="h-7 w-7 text-primary" /> نظام التخزين والتوصيل
            </h1>

            {/* Stage pipeline */}
            <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {STAGES.map(({ key, label, icon: Icon, color }) => (
                <div key={key} className="rounded-xl border border-border bg-card p-4 text-center">
                  <Icon className={`h-6 w-6 mx-auto mb-2 ${color.split(" ")[1]}`} />
                  <p className="text-xs text-muted-foreground mb-1">{label}</p>
                  <p className="text-2xl font-bold font-display text-foreground">{stageCount(key)}</p>
                </div>
              ))}
            </div>

            {/* Summary cards */}
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-border bg-card p-5">
                <p className="text-sm text-muted-foreground">المستودعات النشطة</p>
                <p className="text-2xl font-bold font-display text-foreground mt-1">{warehouses.filter(w => w.is_active).length}</p>
              </div>
              <div className="rounded-xl border border-border bg-card p-5">
                <p className="text-sm text-muted-foreground">إجمالي المنتجات المخزنة</p>
                <p className="text-2xl font-bold font-display text-foreground mt-1">{inventory.reduce((s, i) => s + i.quantity, 0)}</p>
              </div>
              <div className="rounded-xl border border-accent/30 bg-card p-5">
                <p className="text-sm text-destructive">تنبيهات نقص المخزون</p>
                <p className="text-2xl font-bold font-display text-destructive mt-1">{lowStockItems.length}</p>
              </div>
            </div>

            {/* Order flow diagram */}
            <div className="rounded-xl border border-border bg-card p-6">
              <h3 className="font-display font-bold text-foreground mb-4">تدفق الطلب</h3>
              <div className="flex items-center justify-between gap-2 overflow-x-auto pb-2">
                {STAGES.map((stage, i) => (
                  <div key={stage.key} className="flex items-center gap-2 shrink-0">
                    <div className={`rounded-lg px-4 py-3 text-center ${stage.color}`}>
                      <stage.icon className="h-5 w-5 mx-auto mb-1" />
                      <p className="text-xs font-medium">{stage.label}</p>
                    </div>
                    {i < STAGES.length - 1 && <span className="text-muted-foreground text-lg">←</span>}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Fulfillment - Order flow management */}
        {activeTab === "fulfillment" && (
          <div className="space-y-6">
            <h1 className="text-2xl font-display font-bold text-foreground">تدفق الطلبات</h1>
            
            {/* Stage filter tabs */}
            <div className="flex flex-wrap gap-2">
              {STAGES.map(({ key, label, color }) => (
                <button key={key} onClick={() => setSearchQuery(key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${searchQuery === key ? color : "bg-secondary text-muted-foreground"}`}>
                  {label} ({stageCount(key)})
                </button>
              ))}
              <button onClick={() => setSearchQuery("")}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium ${!searchQuery ? "bg-primary/10 text-primary" : "bg-secondary text-muted-foreground"}`}>
                الكل ({orders.length})
              </button>
            </div>

            {/* Orders list */}
            <div className="space-y-3">
              {orders
                .filter(o => !searchQuery || getLatestStage(o.id) === searchQuery)
                .map(order => {
                  const currentStage = getLatestStage(order.id);
                  const stageInfo = STAGES.find(s => s.key === currentStage) || STAGES[0];
                  const nextStage = getNextStage(currentStage);
                  const nextInfo = nextStage ? STAGES.find(s => s.key === nextStage) : null;
                  const orderStages = fulfillments.filter(f => f.order_id === order.id).sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());

                  return (
                    <div key={order.id} className="rounded-xl border border-border bg-card p-5">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-primary font-bold">{order.order_number}</span>
                          <Badge className={`${stageInfo.color} border-0 text-xs`}>{stageInfo.label}</Badge>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-foreground">${Number(order.total).toFixed(2)}</span>
                          <span className="text-xs text-muted-foreground">{new Date(order.created_at).toLocaleDateString("ar")}</span>
                        </div>
                      </div>

                      {/* Items */}
                      {order.order_items?.length > 0 && (
                        <div className="flex flex-wrap gap-2 mb-3">
                          {order.order_items.map((item: any) => (
                            <div key={item.id} className="flex items-center gap-2 rounded-lg bg-secondary/50 px-3 py-1.5">
                              <img src={item.products?.image_url || "/placeholder.svg"} alt="" className="h-6 w-6 rounded object-cover" />
                              <span className="text-xs text-foreground">{item.products?.name}</span>
                              <span className="text-xs text-muted-foreground">×{item.quantity}</span>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Stage timeline */}
                      {orderStages.length > 0 && (
                        <div className="flex flex-wrap gap-1 mb-3">
                          {orderStages.map((s, i) => {
                            const info = STAGES.find(st => st.key === s.stage);
                            return (
                              <span key={i} className={`text-[10px] px-2 py-0.5 rounded-full ${info?.color || "bg-secondary text-muted-foreground"}`}>
                                {info?.label} - {new Date(s.created_at).toLocaleTimeString("ar", { hour: "2-digit", minute: "2-digit" })}
                              </span>
                            );
                          })}
                        </div>
                      )}

                      {/* Action button */}
                      {nextStage && nextInfo && (
                        <Button size="sm" className="bg-gradient-to-r from-primary to-accent text-primary-foreground text-xs"
                          onClick={() => handleAdvanceStage(order.id, nextStage, warehouses[0]?.id)}>
                          {nextInfo.label} :نقل إلى
                        </Button>
                      )}
                      {!nextStage && currentStage === "delivered" && (
                        <Badge className="bg-green-500/20 text-green-400 border-0">✓ مكتمل</Badge>
                      )}
                    </div>
                  );
                })}
              {orders.length === 0 && <div className="rounded-xl border border-border bg-card p-8 text-center text-muted-foreground">لا توجد طلبات</div>}
            </div>
          </div>
        )}

        {/* Inventory */}
        {activeTab === "inventory" && (
          <div className="space-y-6">
            <h1 className="text-2xl font-display font-bold text-foreground">إدارة المخزون</h1>

            {warehouses.length === 0 ? (
              <div className="rounded-xl border border-border bg-card p-8 text-center text-muted-foreground">
                أضف مستودعاً أولاً من تبويب "المستودعات"
              </div>
            ) : (
              warehouses.map(wh => {
                const whInventory = inventory.filter(i => i.warehouse_id === wh.id);
                return (
                  <div key={wh.id} className="rounded-xl border border-border bg-card">
                    <div className="p-4 border-b border-border flex items-center justify-between">
                      <h3 className="font-display font-bold text-foreground">{wh.name} — {wh.city || ""}</h3>
                      <Badge variant="secondary">{whInventory.length} منتج</Badge>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead><tr className="border-b border-border text-xs text-muted-foreground">
                          <th className="px-4 py-3 text-right">المنتج</th>
                          <th className="px-4 py-3 text-right">الكمية</th>
                          <th className="px-4 py-3 text-right">الحد الأدنى</th>
                          <th className="px-4 py-3 text-right">الحالة</th>
                        </tr></thead>
                        <tbody>{whInventory.map(item => (
                          <tr key={item.id} className="border-b border-border/50 text-sm">
                            <td className="px-4 py-3 font-medium text-foreground">{item.products?.name || "—"}</td>
                            <td className="px-4 py-3">{item.quantity}</td>
                            <td className="px-4 py-3 text-muted-foreground">{item.min_quantity}</td>
                            <td className="px-4 py-3">
                              {item.quantity <= item.min_quantity
                                ? <Badge className="bg-destructive/20 text-destructive border-0 text-xs">نقص</Badge>
                                : <Badge className="bg-green-500/20 text-green-400 border-0 text-xs">متوفر</Badge>}
                            </td>
                          </tr>
                        ))}</tbody>
                      </table>
                      {whInventory.length === 0 && <div className="p-6 text-center text-muted-foreground text-sm">لا توجد منتجات في هذا المستودع</div>}
                    </div>

                    {/* Quick add product to warehouse */}
                    <div className="p-4 border-t border-border flex gap-2 items-end">
                      <div className="flex-1">
                        <Label className="text-xs">إضافة منتج</Label>
                        <select className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-foreground"
                          onChange={(e) => {
                            if (e.target.value) handleUpdateInventory(wh.id, e.target.value, 10);
                            e.target.value = "";
                          }}>
                          <option value="">اختر منتجاً...</option>
                          {products.filter(p => !whInventory.some(i => i.product_id === p.id)).map(p => (
                            <option key={p.id} value={p.id}>{p.name}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* Warehouses management */}
        {activeTab === "warehouses" && (
          <div className="space-y-6">
            <h1 className="text-2xl font-display font-bold text-foreground">إدارة المستودعات</h1>
            
            <div className="rounded-xl border border-border bg-card p-6">
              <h3 className="font-display font-bold text-foreground mb-4">إضافة مستودع جديد</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <div><Label>اسم المستودع *</Label><Input value={newWarehouse.name} onChange={e => setNewWarehouse(p => ({ ...p, name: e.target.value }))} placeholder="المستودع الرئيسي" /></div>
                <div><Label>المدينة</Label><Input value={newWarehouse.city} onChange={e => setNewWarehouse(p => ({ ...p, city: e.target.value }))} placeholder="تيجوسيجالبا" /></div>
                <div><Label>العنوان</Label><Input value={newWarehouse.address} onChange={e => setNewWarehouse(p => ({ ...p, address: e.target.value }))} placeholder="العنوان التفصيلي" /></div>
                <div><Label>الهاتف</Label><Input value={newWarehouse.phone} onChange={e => setNewWarehouse(p => ({ ...p, phone: e.target.value }))} placeholder="+504..." /></div>
              </div>
              <Button className="mt-4 bg-gradient-to-r from-primary to-accent text-primary-foreground" onClick={handleAddWarehouse}>
                <Plus className="h-4 w-4 ml-1" />إضافة مستودع
              </Button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {warehouses.map(wh => (
                <div key={wh.id} className="rounded-xl border border-border bg-card p-5">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-display font-bold text-foreground">{wh.name}</h3>
                    <Button size="sm" variant="ghost" className="text-destructive" onClick={() => handleDeleteWarehouse(wh.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                  <p className="text-sm text-muted-foreground">{wh.city || "—"} • {wh.address || "—"}</p>
                  <p className="text-sm text-muted-foreground">{wh.phone || "—"}</p>
                  <div className="mt-2">
                    {wh.is_active
                      ? <Badge className="bg-green-500/20 text-green-400 border-0">نشط</Badge>
                      : <Badge className="bg-destructive/20 text-destructive border-0">غير نشط</Badge>}
                  </div>
                </div>
              ))}
              {warehouses.length === 0 && <div className="col-span-2 rounded-xl border border-border bg-card p-8 text-center text-muted-foreground">لا توجد مستودعات</div>}
            </div>
          </div>
        )}

        {/* Low stock alerts */}
        {activeTab === "alerts" && (
          <div className="space-y-6">
            <h1 className="text-2xl font-display font-bold text-foreground flex items-center gap-2">
              <AlertTriangle className="h-6 w-6 text-destructive" /> تنبيهات نقص المخزون ({lowStockItems.length})
            </h1>
            {lowStockItems.length === 0 ? (
              <div className="rounded-xl border border-border bg-card p-8 text-center">
                <CheckCircle className="h-12 w-12 mx-auto text-green-400 mb-3" />
                <p className="text-foreground font-display font-bold">لا توجد تنبيهات</p>
                <p className="text-sm text-muted-foreground">كل المنتجات متوفرة بكميات كافية</p>
              </div>
            ) : (
              <div className="rounded-xl border border-destructive/30 bg-card overflow-x-auto">
                <table className="w-full">
                  <thead><tr className="border-b border-border text-xs text-muted-foreground">
                    <th className="px-4 py-3 text-right">المنتج</th>
                    <th className="px-4 py-3 text-right">المستودع</th>
                    <th className="px-4 py-3 text-right">الكمية المتبقية</th>
                    <th className="px-4 py-3 text-right">الحد الأدنى</th>
                  </tr></thead>
                  <tbody>{lowStockItems.map(item => (
                    <tr key={item.id} className="border-b border-border/50 text-sm">
                      <td className="px-4 py-3 font-medium text-foreground">{item.products?.name || "—"}</td>
                      <td className="px-4 py-3 text-muted-foreground">{item.warehouses?.name || "—"}</td>
                      <td className="px-4 py-3 text-destructive font-bold">{item.quantity}</td>
                      <td className="px-4 py-3 text-muted-foreground">{item.min_quantity}</td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </main>
      <DashboardAIAssistant context="warehouse" onActionExecuted={fetchAll} />
    </div>
  );
};

export default WarehouseDashboard;
