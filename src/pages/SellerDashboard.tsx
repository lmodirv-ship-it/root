import { useState, useEffect } from "react";
import { Package, Plus, BarChart3, ShoppingCart, Store, Settings, Trash2, Edit } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { useNavigate, Link } from "react-router-dom";
import logo from "@/assets/logo.jpeg";

const SellerDashboard = () => {
  const { user, isSeller, profile } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("overview");
  const [store, setStore] = useState<any>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [form, setForm] = useState({ name: "", description: "", price: "", original_price: "", category_id: "", image_url: "", stock: "0", colors: "", sizes: "" });
  const [categories, setCategories] = useState<any[]>([]);

  useEffect(() => {
    if (!user) { navigate("/login"); return; }
    fetchStore();
    fetchCategories();
  }, [user]);

  const fetchStore = async () => {
    if (!user) return;
    const { data } = await supabase.from("stores").select("*").eq("owner_id", user.id).single();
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
    const { data } = await supabase.from("orders").select("*, order_items(*, products(name))").eq("store_id", storeId).order("created_at", { ascending: false });
    setOrders(data || []);
  };

  const fetchCategories = async () => {
    const { data } = await supabase.from("categories").select("id, name").order("name");
    setCategories(data || []);
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!store) return;
    const { error } = await supabase.from("products").insert({
      store_id: store.id,
      name: form.name,
      description: form.description,
      price: parseFloat(form.price),
      original_price: form.original_price ? parseFloat(form.original_price) : null,
      category_id: form.category_id || null,
      image_url: form.image_url || "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400",
      stock: parseInt(form.stock) || 0,
      colors: form.colors ? form.colors.split(",").map(c => c.trim()) : [],
      sizes: form.sizes ? form.sizes.split(",").map(s => s.trim()) : [],
      on_sale: !!form.original_price,
    });
    if (error) toast({ title: "خطأ", description: error.message, variant: "destructive" });
    else {
      toast({ title: "تم إضافة المنتج بنجاح!" });
      setForm({ name: "", description: "", price: "", original_price: "", category_id: "", image_url: "", stock: "0", colors: "", sizes: "" });
      fetchProducts(store.id);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    await supabase.from("products").delete().eq("id", id);
    toast({ title: "تم حذف المنتج", variant: "destructive" });
    if (store) fetchProducts(store.id);
  };

  const navItems = [
    { id: "overview", label: "نظرة عامة", icon: BarChart3 },
    { id: "products", label: "المنتجات", icon: Package },
    { id: "orders", label: "الطلبات", icon: ShoppingCart },
    { id: "store", label: "إعدادات المتجر", icon: Store },
  ];

  if (!user) return null;

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <aside className="w-60 border-r border-border bg-card flex flex-col">
        <div className="p-4 flex items-center gap-2 border-b border-border">
          <Link to="/"><img src={logo} alt="Logo" className="h-9 w-9 rounded-full object-cover cursor-pointer hover:ring-2 hover:ring-primary/30 transition-all" /></Link>
          <span className="font-display font-bold text-gradient-gold">لوحة البائع</span>
        </div>
        <nav className="flex-1 p-2 space-y-1">
          {navItems.map(({ id, label, icon: Icon }) => (
            <button key={id} onClick={() => setActiveTab(id)} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${activeTab === id ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-secondary"}`}>
              <Icon className="h-4 w-4" />{label}
            </button>
          ))}
        </nav>
        <div className="p-3 border-t border-border">
          <Button variant="ghost" className="w-full text-sm" onClick={() => navigate("/")}>العودة للموقع</Button>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto p-6">
        {activeTab === "overview" && (
          <div className="space-y-6">
            <h1 className="text-2xl font-display font-bold text-foreground">مرحباً، {profile?.full_name || "بائع"}</h1>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-border bg-card p-5">
                <p className="text-sm text-muted-foreground">المنتجات</p>
                <p className="text-2xl font-bold font-display text-foreground">{products.length}</p>
              </div>
              <div className="rounded-xl border border-border bg-card p-5">
                <p className="text-sm text-muted-foreground">الطلبات</p>
                <p className="text-2xl font-bold font-display text-foreground">{orders.length}</p>
              </div>
              <div className="rounded-xl border border-border bg-card p-5">
                <p className="text-sm text-muted-foreground">الإيرادات</p>
                <p className="text-2xl font-bold font-display text-accent">${orders.reduce((s, o) => s + Number(o.total), 0).toFixed(2)}</p>
              </div>
            </div>
          </div>
        )}

        {activeTab === "products" && (
          <div className="space-y-6">
            <h1 className="text-2xl font-display font-bold text-foreground">المنتجات ({products.length})</h1>
            <form onSubmit={handleAddProduct} className="rounded-xl border border-border bg-card p-4 space-y-3">
              <h3 className="font-display font-semibold text-foreground flex items-center gap-2"><Plus className="h-4 w-4" />إضافة منتج جديد</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <div><Label>اسم المنتج</Label><Input value={form.name} onChange={e => setForm({...form, name: e.target.value})} required /></div>
                <div><Label>السعر</Label><Input type="number" step="0.01" value={form.price} onChange={e => setForm({...form, price: e.target.value})} required /></div>
                <div><Label>السعر الأصلي (اختياري)</Label><Input type="number" step="0.01" value={form.original_price} onChange={e => setForm({...form, original_price: e.target.value})} /></div>
                <div><Label>المخزون</Label><Input type="number" value={form.stock} onChange={e => setForm({...form, stock: e.target.value})} /></div>
                <div><Label>رابط الصورة</Label><Input value={form.image_url} onChange={e => setForm({...form, image_url: e.target.value})} placeholder="https://..." /></div>
                <div><Label>الفئة</Label>
                  <select className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-foreground" value={form.category_id} onChange={e => setForm({...form, category_id: e.target.value})}>
                    <option value="">اختر فئة</option>
                    {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div><Label>الألوان (مفصولة بفاصلة)</Label><Input value={form.colors} onChange={e => setForm({...form, colors: e.target.value})} placeholder="أحمر, أزرق, أسود" /></div>
                <div><Label>المقاسات (مفصولة بفاصلة)</Label><Input value={form.sizes} onChange={e => setForm({...form, sizes: e.target.value})} placeholder="S, M, L, XL" /></div>
              </div>
              <div><Label>الوصف</Label><Input value={form.description} onChange={e => setForm({...form, description: e.target.value})} /></div>
              <Button type="submit" className="gradient-blue text-primary-foreground"><Plus className="h-4 w-4 mr-1" />إضافة المنتج</Button>
            </form>
            <div className="rounded-xl border border-border bg-card overflow-x-auto">
              <table className="w-full">
                <thead><tr className="border-b border-border text-xs text-muted-foreground"><th className="px-4 py-3 text-left">صورة</th><th className="px-4 py-3 text-left">الاسم</th><th className="px-4 py-3 text-left">السعر</th><th className="px-4 py-3 text-left">المخزون</th><th className="px-4 py-3 text-left">إجراءات</th></tr></thead>
                <tbody>{products.map(p => (
                  <tr key={p.id} className="border-b border-border/50 text-sm">
                    <td className="px-4 py-2"><img src={p.image_url} alt="" className="h-10 w-10 rounded-lg object-cover" /></td>
                    <td className="px-4 py-2 font-medium text-foreground">{p.name}</td>
                    <td className="px-4 py-2 font-semibold text-accent">${Number(p.price).toFixed(2)}</td>
                    <td className="px-4 py-2">{p.stock}</td>
                    <td className="px-4 py-2"><Button variant="ghost" size="icon" className="text-destructive" onClick={() => handleDeleteProduct(p.id)}><Trash2 className="h-4 w-4" /></Button></td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === "orders" && (
          <div className="space-y-6">
            <h1 className="text-2xl font-display font-bold text-foreground">الطلبات ({orders.length})</h1>
            {orders.length === 0 ? (
              <div className="rounded-xl border border-border bg-card p-8 text-center text-muted-foreground">لا توجد طلبات بعد</div>
            ) : (
              <div className="rounded-xl border border-border bg-card overflow-x-auto">
                <table className="w-full">
                  <thead><tr className="border-b border-border text-xs text-muted-foreground"><th className="px-4 py-3 text-left">رقم الطلب</th><th className="px-4 py-3 text-left">المجموع</th><th className="px-4 py-3 text-left">الحالة</th><th className="px-4 py-3 text-left">التاريخ</th></tr></thead>
                  <tbody>{orders.map(o => (
                    <tr key={o.id} className="border-b border-border/50 text-sm">
                      <td className="px-4 py-3 font-mono text-primary">{o.order_number}</td>
                      <td className="px-4 py-3 font-semibold">${Number(o.total).toFixed(2)}</td>
                      <td className="px-4 py-3"><Badge className="bg-primary/10 text-primary border-0">{o.status}</Badge></td>
                      <td className="px-4 py-3 text-muted-foreground">{new Date(o.created_at).toLocaleDateString("ar")}</td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab === "store" && (
          <div className="space-y-6">
            <h1 className="text-2xl font-display font-bold text-foreground">إعدادات المتجر</h1>
            <div className="rounded-xl border border-border bg-card p-6 max-w-lg space-y-4">
              <div><Label>اسم المتجر</Label><Input defaultValue={store?.name || ""} /></div>
              <div><Label>الوصف</Label><Input defaultValue={store?.description || ""} /></div>
              <div><Label>التصنيف</Label><Input defaultValue={store?.category || ""} /></div>
              <Button className="gradient-blue text-primary-foreground" onClick={() => toast({ title: "تم حفظ الإعدادات" })}>حفظ</Button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default SellerDashboard;
