import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, ShoppingCart, Heart, Star, LogIn, Bell, ClipboardList, Download } from "lucide-react";

const subTabs = [
  { id: "profiles", label: "العملاء", icon: ClipboardList },
  { id: "orders", label: "الطلبات", icon: ShoppingCart },
  { id: "cart", label: "السلة", icon: ShoppingCart },
  { id: "wishlist", label: "المفضلة", icon: Heart },
  { id: "reviews", label: "التقييمات", icon: Star },
  { id: "logins", label: "سجل الدخول", icon: LogIn },
  { id: "notifications", label: "الإشعارات", icon: Bell },
];

const CustomersAdmin = () => {
  const [tab, setTab] = useState("profiles");
  const [search, setSearch] = useState("");
  const [customers, setCustomers] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [cartItems, setCartItems] = useState<any[]>([]);
  const [wishlists, setWishlists] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [logins, setLogins] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    const [custRes, ordRes, cartRes, wishRes, revRes, loginRes, notifRes] = await Promise.all([
      supabase.from("profiles").select("*, user_roles(role)").order("created_at", { ascending: false }),
      supabase.from("orders").select("*").order("created_at", { ascending: false }),
      supabase.from("cart_items").select("*, products(name, price, image_url)").order("created_at", { ascending: false }),
      supabase.from("wishlists").select("*, products(name, price, image_url)").order("created_at", { ascending: false }),
      supabase.from("reviews").select("*, products(name)").order("created_at", { ascending: false }),
      supabase.from("login_history").select("*").order("login_at", { ascending: false }).limit(200),
      supabase.from("notifications").select("*").order("created_at", { ascending: false }).limit(200),
    ]);
    setCustomers((custRes.data || []).filter((u: any) => u.user_roles?.some((r: any) => r.role === "customer")));
    setOrders(ordRes.data || []);
    setCartItems(cartRes.data || []);
    setWishlists(wishRes.data || []);
    setReviews(revRes.data || []);
    setLogins(loginRes.data || []);
    setNotifications(notifRes.data || []);
  };

  const getCustomerName = (userId: string) => {
    const c = customers.find(c => c.user_id === userId);
    return c?.full_name || "—";
  };

  const statusAr: Record<string, string> = {
    pending: "قيد الانتظار", processing: "قيد المعالجة", shipped: "تم الشحن",
    delivered: "تم التسليم", cancelled: "ملغي", out_for_delivery: "في الطريق",
  };

  const exportCSV = () => {
    const headers = ["الاسم", "البريد الإلكتروني", "الهاتف", "المدينة", "العنوان", "تاريخ التسجيل"];
    const rows = customers.map(u => [
      u.full_name || "",
      u.email || "",
      u.phone || "",
      u.city || "",
      u.address || "",
      new Date(u.created_at).toLocaleDateString("ar"),
    ]);
    const BOM = "\uFEFF";
    const csv = BOM + [headers.join(","), ...rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `customers_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-display font-bold text-foreground">إدارة العملاء</h1>
        <Button onClick={exportCSV} variant="outline" className="gap-2">
          <Download className="h-4 w-4" /> تصدير CSV
        </Button>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-4 text-center">
          <p className="text-xs text-muted-foreground mb-1">العملاء</p>
          <p className="text-xl font-bold font-display text-foreground">{customers.length}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 text-center">
          <p className="text-xs text-muted-foreground mb-1">الطلبات</p>
          <p className="text-xl font-bold font-display text-foreground">{orders.length}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 text-center">
          <p className="text-xs text-muted-foreground mb-1">التقييمات</p>
          <p className="text-xl font-bold font-display text-foreground">{reviews.length}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 text-center">
          <p className="text-xs text-muted-foreground mb-1">عمليات الدخول</p>
          <p className="text-xl font-bold font-display text-foreground">{logins.length}</p>
        </div>
      </div>

      {/* Sub tabs */}
      <div className="flex flex-wrap gap-2">
        {subTabs.map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => setTab(id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${tab === id ? "bg-primary/10 text-primary" : "bg-secondary text-muted-foreground hover:text-foreground"}`}>
            <Icon className="h-4 w-4" />{label}
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input placeholder="بحث..." value={search} onChange={e => setSearch(e.target.value)} className="pr-10" />
      </div>

      {/* Profiles Table */}
      {tab === "profiles" && (
        <div className="rounded-xl border border-border bg-card overflow-x-auto">
          <table className="w-full">
            <thead><tr className="border-b border-border text-xs text-muted-foreground">
              <th className="px-4 py-3 text-right">الاسم</th>
              <th className="px-4 py-3 text-right">البريد الإلكتروني</th>
              <th className="px-4 py-3 text-right">الهاتف</th>
              <th className="px-4 py-3 text-right">المدينة</th>
              <th className="px-4 py-3 text-right">العنوان</th>
              <th className="px-4 py-3 text-right">تاريخ التسجيل</th>
            </tr></thead>
            <tbody>{customers
              .filter(u => !search || (u.full_name || "").includes(search) || (u.phone || "").includes(search) || (u.city || "").includes(search) || (u.email || "").includes(search))
              .map(u => (
              <tr key={u.id} className="border-b border-border/50 text-sm">
                <td className="px-4 py-3 font-medium text-foreground">{u.full_name || "—"}</td>
                <td className="px-4 py-3 text-muted-foreground">{u.email || "—"}</td>
                <td className="px-4 py-3 text-muted-foreground">{u.phone || "—"}</td>
                <td className="px-4 py-3 text-muted-foreground">{u.city || "—"}</td>
                <td className="px-4 py-3 text-muted-foreground max-w-[200px] truncate">{u.address || "—"}</td>
                <td className="px-4 py-3 text-muted-foreground">{new Date(u.created_at).toLocaleDateString("ar")}</td>
              </tr>
            ))}</tbody>
          </table>
          {customers.length === 0 && <div className="p-8 text-center text-muted-foreground">لا يوجد عملاء</div>}
        </div>
      )}

      {/* Orders Table */}
      {tab === "orders" && (
        <div className="rounded-xl border border-border bg-card overflow-x-auto">
          <table className="w-full">
            <thead><tr className="border-b border-border text-xs text-muted-foreground">
              <th className="px-4 py-3 text-right">رقم الطلب</th>
              <th className="px-4 py-3 text-right">العميل</th>
              <th className="px-4 py-3 text-right">المجموع</th>
              <th className="px-4 py-3 text-right">الحالة</th>
              <th className="px-4 py-3 text-right">طريقة الدفع</th>
              <th className="px-4 py-3 text-right">المدينة</th>
              <th className="px-4 py-3 text-right">التاريخ</th>
            </tr></thead>
            <tbody>{orders
              .filter(o => !search || o.order_number?.includes(search) || getCustomerName(o.customer_id).includes(search))
              .map(o => (
              <tr key={o.id} className="border-b border-border/50 text-sm">
                <td className="px-4 py-3 font-mono text-primary">{o.order_number}</td>
                <td className="px-4 py-3 font-medium text-foreground">{getCustomerName(o.customer_id)}</td>
                <td className="px-4 py-3 font-semibold">${Number(o.total).toFixed(2)}</td>
                <td className="px-4 py-3"><Badge variant="secondary" className="text-xs">{statusAr[o.status] || o.status}</Badge></td>
                <td className="px-4 py-3 text-muted-foreground">{o.payment_method || "—"}</td>
                <td className="px-4 py-3 text-muted-foreground">{o.shipping_city || "—"}</td>
                <td className="px-4 py-3 text-muted-foreground">{new Date(o.created_at).toLocaleDateString("ar")}</td>
              </tr>
            ))}</tbody>
          </table>
          {orders.length === 0 && <div className="p-8 text-center text-muted-foreground">لا توجد طلبات</div>}
        </div>
      )}

      {/* Cart Table */}
      {tab === "cart" && (
        <div className="rounded-xl border border-border bg-card overflow-x-auto">
          <table className="w-full">
            <thead><tr className="border-b border-border text-xs text-muted-foreground">
              <th className="px-4 py-3 text-right">العميل</th>
              <th className="px-4 py-3 text-right">المنتج</th>
              <th className="px-4 py-3 text-right">الكمية</th>
              <th className="px-4 py-3 text-right">المقاس</th>
              <th className="px-4 py-3 text-right">اللون</th>
              <th className="px-4 py-3 text-right">السعر</th>
              <th className="px-4 py-3 text-right">التاريخ</th>
            </tr></thead>
            <tbody>{cartItems
              .filter(c => !search || getCustomerName(c.user_id).includes(search) || (c.products?.name || "").includes(search))
              .map(c => (
              <tr key={c.id} className="border-b border-border/50 text-sm">
                <td className="px-4 py-3 font-medium text-foreground">{getCustomerName(c.user_id)}</td>
                <td className="px-4 py-3 text-foreground">{c.products?.name || "—"}</td>
                <td className="px-4 py-3 text-muted-foreground">{c.quantity}</td>
                <td className="px-4 py-3 text-muted-foreground">{c.selected_size || "—"}</td>
                <td className="px-4 py-3 text-muted-foreground">{c.selected_color || "—"}</td>
                <td className="px-4 py-3 font-semibold">${Number(c.products?.price || 0).toFixed(2)}</td>
                <td className="px-4 py-3 text-muted-foreground">{new Date(c.created_at).toLocaleDateString("ar")}</td>
              </tr>
            ))}</tbody>
          </table>
          {cartItems.length === 0 && <div className="p-8 text-center text-muted-foreground">لا توجد عناصر في السلات</div>}
        </div>
      )}

      {/* Wishlist Table */}
      {tab === "wishlist" && (
        <div className="rounded-xl border border-border bg-card overflow-x-auto">
          <table className="w-full">
            <thead><tr className="border-b border-border text-xs text-muted-foreground">
              <th className="px-4 py-3 text-right">العميل</th>
              <th className="px-4 py-3 text-right">المنتج</th>
              <th className="px-4 py-3 text-right">السعر</th>
              <th className="px-4 py-3 text-right">التاريخ</th>
            </tr></thead>
            <tbody>{wishlists
              .filter(w => !search || getCustomerName(w.user_id).includes(search) || (w.products?.name || "").includes(search))
              .map(w => (
              <tr key={w.id} className="border-b border-border/50 text-sm">
                <td className="px-4 py-3 font-medium text-foreground">{getCustomerName(w.user_id)}</td>
                <td className="px-4 py-3 text-foreground">{w.products?.name || "—"}</td>
                <td className="px-4 py-3 font-semibold">${Number(w.products?.price || 0).toFixed(2)}</td>
                <td className="px-4 py-3 text-muted-foreground">{new Date(w.created_at).toLocaleDateString("ar")}</td>
              </tr>
            ))}</tbody>
          </table>
          {wishlists.length === 0 && <div className="p-8 text-center text-muted-foreground">لا توجد عناصر مفضلة</div>}
        </div>
      )}

      {/* Reviews Table */}
      {tab === "reviews" && (
        <div className="rounded-xl border border-border bg-card overflow-x-auto">
          <table className="w-full">
            <thead><tr className="border-b border-border text-xs text-muted-foreground">
              <th className="px-4 py-3 text-right">العميل</th>
              <th className="px-4 py-3 text-right">المنتج</th>
              <th className="px-4 py-3 text-right">التقييم</th>
              <th className="px-4 py-3 text-right">التعليق</th>
              <th className="px-4 py-3 text-right">التاريخ</th>
            </tr></thead>
            <tbody>{reviews
              .filter(r => !search || getCustomerName(r.user_id).includes(search) || (r.products?.name || "").includes(search))
              .map(r => (
              <tr key={r.id} className="border-b border-border/50 text-sm">
                <td className="px-4 py-3 font-medium text-foreground">{getCustomerName(r.user_id)}</td>
                <td className="px-4 py-3 text-foreground">{r.products?.name || "—"}</td>
                <td className="px-4 py-3">
                  <span className="text-accent">{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</span>
                </td>
                <td className="px-4 py-3 text-muted-foreground max-w-[300px] truncate">{r.comment || "—"}</td>
                <td className="px-4 py-3 text-muted-foreground">{new Date(r.created_at).toLocaleDateString("ar")}</td>
              </tr>
            ))}</tbody>
          </table>
          {reviews.length === 0 && <div className="p-8 text-center text-muted-foreground">لا توجد تقييمات</div>}
        </div>
      )}

      {/* Login History Table */}
      {tab === "logins" && (
        <div className="rounded-xl border border-border bg-card overflow-x-auto">
          <table className="w-full">
            <thead><tr className="border-b border-border text-xs text-muted-foreground">
              <th className="px-4 py-3 text-right">العميل</th>
              <th className="px-4 py-3 text-right">وقت الدخول</th>
              <th className="px-4 py-3 text-right">المتصفح</th>
            </tr></thead>
            <tbody>{logins
              .filter(l => !search || getCustomerName(l.user_id).includes(search))
              .map(l => (
              <tr key={l.id} className="border-b border-border/50 text-sm">
                <td className="px-4 py-3 font-medium text-foreground">{getCustomerName(l.user_id)}</td>
                <td className="px-4 py-3 text-muted-foreground">{new Date(l.login_at).toLocaleString("ar")}</td>
                <td className="px-4 py-3 text-muted-foreground text-xs max-w-[300px] truncate">{l.user_agent || "—"}</td>
              </tr>
            ))}</tbody>
          </table>
          {logins.length === 0 && <div className="p-8 text-center text-muted-foreground">لا يوجد سجل دخول</div>}
        </div>
      )}

      {/* Notifications Table */}
      {tab === "notifications" && (
        <div className="rounded-xl border border-border bg-card overflow-x-auto">
          <table className="w-full">
            <thead><tr className="border-b border-border text-xs text-muted-foreground">
              <th className="px-4 py-3 text-right">المستخدم</th>
              <th className="px-4 py-3 text-right">العنوان</th>
              <th className="px-4 py-3 text-right">الرسالة</th>
              <th className="px-4 py-3 text-right">النوع</th>
              <th className="px-4 py-3 text-right">مقروء</th>
              <th className="px-4 py-3 text-right">التاريخ</th>
            </tr></thead>
            <tbody>{notifications
              .filter(n => !search || getCustomerName(n.user_id).includes(search) || n.title?.includes(search))
              .map(n => (
              <tr key={n.id} className="border-b border-border/50 text-sm">
                <td className="px-4 py-3 font-medium text-foreground">{getCustomerName(n.user_id)}</td>
                <td className="px-4 py-3 text-foreground">{n.title}</td>
                <td className="px-4 py-3 text-muted-foreground max-w-[250px] truncate">{n.message}</td>
                <td className="px-4 py-3"><Badge variant="secondary" className="text-xs">{n.type}</Badge></td>
                <td className="px-4 py-3">{n.read ? <span className="text-primary">✓</span> : <span className="text-muted-foreground">✗</span>}</td>
                <td className="px-4 py-3 text-muted-foreground">{new Date(n.created_at).toLocaleDateString("ar")}</td>
              </tr>
            ))}</tbody>
          </table>
          {notifications.length === 0 && <div className="p-8 text-center text-muted-foreground">لا توجد إشعارات</div>}
        </div>
      )}
    </div>
  );
};

export default CustomersAdmin;
