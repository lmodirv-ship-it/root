import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/hooks/use-toast";
import {
  DollarSign, TrendingUp, Store, ShoppingCart, Search,
  CheckCircle, Clock, PieChart, BarChart3, Settings, ArrowUpRight
} from "lucide-react";

interface CommissionTransaction {
  id: string;
  order_id: string;
  store_id: string | null;
  order_total: number;
  commission_rate: number;
  commission_amount: number;
  store_earning: number;
  status: string;
  paid_at: string | null;
  created_at: string;
}

interface CommissionSetting {
  id: string;
  store_id: string | null;
  commission_rate: number;
  min_commission: number;
  is_active: boolean;
  notes: string | null;
}

const subTabs = [
  { id: "overview", label: "نظرة عامة", icon: PieChart },
  { id: "transactions", label: "المعاملات", icon: BarChart3 },
  { id: "stores", label: "عمولات المتاجر", icon: Store },
  { id: "settings", label: "إعدادات العمولة", icon: Settings },
];

const FinanceDashboard = () => {
  const [tab, setTab] = useState("overview");
  const [search, setSearch] = useState("");
  const [transactions, setTransactions] = useState<CommissionTransaction[]>([]);
  const [settings, setSettings] = useState<CommissionSetting[]>([]);
  const [stores, setStores] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [defaultRate, setDefaultRate] = useState("10");
  const [storeRateForm, setStoreRateForm] = useState({ storeId: "", rate: "10" });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    const [txRes, setRes, storeRes, ordRes] = await Promise.all([
      supabase.from("commission_transactions").select("*").order("created_at", { ascending: false }),
      supabase.from("commission_settings").select("*").order("created_at", { ascending: false }),
      supabase.from("stores").select("id, name, owner_id, verified").order("name"),
      supabase.from("orders").select("id, order_number, total, status, store_id, customer_id, created_at").order("created_at", { ascending: false }),
    ]);
    setTransactions(txRes.data as CommissionTransaction[] || []);
    setSettings(setRes.data as CommissionSetting[] || []);
    setStores(storeRes.data || []);
    setOrders(ordRes.data || []);

    const platformSetting = (setRes.data as CommissionSetting[] || []).find(s => !s.store_id);
    if (platformSetting) setDefaultRate(String(platformSetting.commission_rate));
  };

  // Stats
  const totalCommission = transactions.reduce((s, t) => s + Number(t.commission_amount), 0);
  const totalStoreEarnings = transactions.reduce((s, t) => s + Number(t.store_earning), 0);
  const totalOrdersValue = transactions.reduce((s, t) => s + Number(t.order_total), 0);
  const pendingCommissions = transactions.filter(t => t.status === "pending");
  const paidCommissions = transactions.filter(t => t.status === "paid");
  const deliveredOrders = orders.filter(o => o.status === "delivered").length;

  // Per-store commission summary
  const storeCommissions = stores.map(store => {
    const storeTxs = transactions.filter(t => t.store_id === store.id);
    const storeSetting = settings.find(s => s.store_id === store.id);
    const platformDefault = settings.find(s => !s.store_id);
    return {
      ...store,
      totalCommission: storeTxs.reduce((s, t) => s + Number(t.commission_amount), 0),
      totalEarning: storeTxs.reduce((s, t) => s + Number(t.store_earning), 0),
      totalOrders: storeTxs.length,
      rate: storeSetting?.commission_rate ?? platformDefault?.commission_rate ?? 10,
      hasCustomRate: !!storeSetting,
    };
  }).sort((a, b) => b.totalCommission - a.totalCommission);

  const getStoreName = (storeId: string | null) => {
    if (!storeId) return "—";
    return stores.find(s => s.id === storeId)?.name || "—";
  };

  const getOrderNumber = (orderId: string) => {
    return orders.find(o => o.id === orderId)?.order_number || orderId.slice(0, 8);
  };

  const handleUpdateDefaultRate = async () => {
    const rate = parseFloat(defaultRate);
    if (isNaN(rate) || rate < 0 || rate > 100) {
      toast({ title: "خطأ", description: "أدخل نسبة صحيحة بين 0 و 100", variant: "destructive" });
      return;
    }
    const platformSetting = settings.find(s => !s.store_id);
    if (platformSetting) {
      await supabase.from("commission_settings").update({ commission_rate: rate }).eq("id", platformSetting.id);
    } else {
      await supabase.from("commission_settings").insert({ store_id: null, commission_rate: rate, notes: "النسبة الافتراضية" } as any);
    }
    toast({ title: "تم تحديث النسبة الافتراضية" });
    fetchData();
  };

  const handleSetStoreRate = async () => {
    if (!storeRateForm.storeId) return;
    const rate = parseFloat(storeRateForm.rate);
    if (isNaN(rate) || rate < 0 || rate > 100) {
      toast({ title: "خطأ", description: "أدخل نسبة صحيحة", variant: "destructive" });
      return;
    }
    const existing = settings.find(s => s.store_id === storeRateForm.storeId);
    if (existing) {
      await supabase.from("commission_settings").update({ commission_rate: rate }).eq("id", existing.id);
    } else {
      await supabase.from("commission_settings").insert({ store_id: storeRateForm.storeId, commission_rate: rate } as any);
    }
    toast({ title: "تم تحديث نسبة المتجر" });
    setStoreRateForm({ storeId: "", rate: "10" });
    fetchData();
  };

  const handleMarkPaid = async (txId: string) => {
    await supabase.from("commission_transactions").update({ status: "paid", paid_at: new Date().toISOString() }).eq("id", txId);
    toast({ title: "تم تحديث حالة الدفع" });
    fetchData();
  };

  const handleMarkAllPaidForStore = async (storeId: string) => {
    await supabase.from("commission_transactions")
      .update({ status: "paid", paid_at: new Date().toISOString() })
      .eq("store_id", storeId)
      .eq("status", "pending");
    toast({ title: "تم تسوية جميع العمولات المعلقة" });
    fetchData();
  };

  const statusAr: Record<string, string> = {
    pending: "معلق", paid: "مدفوع",
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <DollarSign className="h-7 w-7 text-accent" />
        <h1 className="text-2xl font-display font-bold text-foreground">المحاسبة والعمولات</h1>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-muted-foreground">إيرادات المنصة</span>
            <DollarSign className="h-5 w-5 text-accent" />
          </div>
          <p className="text-2xl font-bold font-display text-foreground">${totalCommission.toFixed(2)}</p>
          <p className="text-xs text-muted-foreground mt-1">{transactions.length} معاملة</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-muted-foreground">أرباح المتاجر</span>
            <Store className="h-5 w-5 text-primary" />
          </div>
          <p className="text-2xl font-bold font-display text-foreground">${totalStoreEarnings.toFixed(2)}</p>
          <p className="text-xs text-muted-foreground mt-1">{storeCommissions.filter(s => s.totalOrders > 0).length} متجر نشط</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-muted-foreground">عمولات معلقة</span>
            <Clock className="h-5 w-5 text-yellow-500" />
          </div>
          <p className="text-2xl font-bold font-display text-foreground">${pendingCommissions.reduce((s, t) => s + Number(t.commission_amount), 0).toFixed(2)}</p>
          <p className="text-xs text-muted-foreground mt-1">{pendingCommissions.length} معاملة معلقة</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-muted-foreground">إجمالي المبيعات</span>
            <TrendingUp className="h-5 w-5 text-green-500" />
          </div>
          <p className="text-2xl font-bold font-display text-foreground">${totalOrdersValue.toFixed(2)}</p>
          <p className="text-xs text-muted-foreground mt-1">{deliveredOrders} طلب مكتمل</p>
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

      {/* Overview Tab */}
      {tab === "overview" && (
        <div className="space-y-6">
          {/* Commission breakdown chart-like display */}
          <div className="rounded-xl border border-border bg-card p-6">
            <h3 className="font-display font-bold text-foreground mb-4">توزيع الإيرادات</h3>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-muted-foreground">حصة المنصة</span>
                  <span className="font-semibold text-accent">${totalCommission.toFixed(2)}</span>
                </div>
                <div className="h-3 bg-secondary rounded-full overflow-hidden">
                  <div className="h-full bg-accent rounded-full transition-all" style={{ width: `${totalOrdersValue > 0 ? (totalCommission / totalOrdersValue * 100) : 0}%` }} />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-muted-foreground">حصة المتاجر</span>
                  <span className="font-semibold text-primary">${totalStoreEarnings.toFixed(2)}</span>
                </div>
                <div className="h-3 bg-secondary rounded-full overflow-hidden">
                  <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${totalOrdersValue > 0 ? (totalStoreEarnings / totalOrdersValue * 100) : 0}%` }} />
                </div>
              </div>
            </div>
          </div>

          {/* Top stores */}
          <div className="rounded-xl border border-border bg-card overflow-x-auto">
            <div className="p-4 border-b border-border"><h3 className="font-display font-bold text-foreground">أعلى المتاجر إيراداً</h3></div>
            <table className="w-full">
              <thead><tr className="border-b border-border text-xs text-muted-foreground">
                <th className="px-4 py-3 text-right">المتجر</th>
                <th className="px-4 py-3 text-right">الطلبات</th>
                <th className="px-4 py-3 text-right">نسبة العمولة</th>
                <th className="px-4 py-3 text-right">عمولة المنصة</th>
                <th className="px-4 py-3 text-right">أرباح المتجر</th>
              </tr></thead>
              <tbody>{storeCommissions.filter(s => s.totalOrders > 0).slice(0, 10).map(s => (
                <tr key={s.id} className="border-b border-border/50 text-sm">
                  <td className="px-4 py-3 font-medium text-foreground">{s.name}</td>
                  <td className="px-4 py-3"><Badge variant="secondary">{s.totalOrders}</Badge></td>
                  <td className="px-4 py-3 text-muted-foreground">{s.rate}%{s.hasCustomRate && <span className="text-accent text-xs mr-1">(مخصصة)</span>}</td>
                  <td className="px-4 py-3 font-semibold text-accent">${s.totalCommission.toFixed(2)}</td>
                  <td className="px-4 py-3 font-semibold text-primary">${s.totalEarning.toFixed(2)}</td>
                </tr>
              ))}</tbody>
            </table>
            {storeCommissions.filter(s => s.totalOrders > 0).length === 0 && (
              <div className="p-8 text-center text-muted-foreground">لا توجد معاملات بعد. ستظهر هنا عند تسليم الطلبات.</div>
            )}
          </div>
        </div>
      )}

      {/* Transactions Tab */}
      {tab === "transactions" && (
        <div className="space-y-4">
          <div className="relative max-w-md">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="بحث بالمتجر أو رقم الطلب..." value={search} onChange={e => setSearch(e.target.value)} className="pr-10" />
          </div>

          <div className="rounded-xl border border-border bg-card overflow-x-auto">
            <table className="w-full">
              <thead><tr className="border-b border-border text-xs text-muted-foreground">
                <th className="px-4 py-3 text-right">رقم الطلب</th>
                <th className="px-4 py-3 text-right">المتجر</th>
                <th className="px-4 py-3 text-right">قيمة الطلب</th>
                <th className="px-4 py-3 text-right">النسبة</th>
                <th className="px-4 py-3 text-right">عمولة المنصة</th>
                <th className="px-4 py-3 text-right">أرباح المتجر</th>
                <th className="px-4 py-3 text-right">الحالة</th>
                <th className="px-4 py-3 text-right">التاريخ</th>
                <th className="px-4 py-3 text-right">إجراءات</th>
              </tr></thead>
              <tbody>{transactions
                .filter(t => !search || getStoreName(t.store_id).includes(search) || getOrderNumber(t.order_id).includes(search))
                .map(t => (
                <tr key={t.id} className="border-b border-border/50 text-sm">
                  <td className="px-4 py-3 font-mono text-primary">{getOrderNumber(t.order_id)}</td>
                  <td className="px-4 py-3 text-foreground">{getStoreName(t.store_id)}</td>
                  <td className="px-4 py-3 font-semibold">${Number(t.order_total).toFixed(2)}</td>
                  <td className="px-4 py-3 text-muted-foreground">{t.commission_rate}%</td>
                  <td className="px-4 py-3 font-semibold text-accent">${Number(t.commission_amount).toFixed(2)}</td>
                  <td className="px-4 py-3 font-semibold text-primary">${Number(t.store_earning).toFixed(2)}</td>
                  <td className="px-4 py-3">
                    <Badge className={t.status === "paid" ? "bg-green-500/20 text-green-400 border-0" : "bg-yellow-500/20 text-yellow-400 border-0"}>
                      {statusAr[t.status] || t.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{new Date(t.created_at).toLocaleDateString("ar")}</td>
                  <td className="px-4 py-3">
                    {t.status === "pending" && (
                      <Button size="sm" variant="outline" className="text-xs" onClick={() => handleMarkPaid(t.id)}>
                        <CheckCircle className="h-3 w-3 ml-1" />تم الدفع
                      </Button>
                    )}
                  </td>
                </tr>
              ))}</tbody>
            </table>
            {transactions.length === 0 && <div className="p-8 text-center text-muted-foreground">لا توجد معاملات بعد</div>}
          </div>
        </div>
      )}

      {/* Stores Commission Tab */}
      {tab === "stores" && (
        <div className="space-y-4">
          <div className="rounded-xl border border-border bg-card overflow-x-auto">
            <div className="p-4 border-b border-border"><h3 className="font-display font-bold text-foreground">عمولات المتاجر التفصيلية</h3></div>
            <table className="w-full">
              <thead><tr className="border-b border-border text-xs text-muted-foreground">
                <th className="px-4 py-3 text-right">المتجر</th>
                <th className="px-4 py-3 text-right">النسبة</th>
                <th className="px-4 py-3 text-right">الطلبات المكتملة</th>
                <th className="px-4 py-3 text-right">عمولة المنصة</th>
                <th className="px-4 py-3 text-right">أرباح المتجر</th>
                <th className="px-4 py-3 text-right">معلق</th>
                <th className="px-4 py-3 text-right">إجراءات</th>
              </tr></thead>
              <tbody>{storeCommissions.map(s => {
                const pendingAmount = transactions
                  .filter(t => t.store_id === s.id && t.status === "pending")
                  .reduce((sum, t) => sum + Number(t.store_earning), 0);
                return (
                  <tr key={s.id} className="border-b border-border/50 text-sm">
                    <td className="px-4 py-3 font-medium text-foreground">{s.name}</td>
                    <td className="px-4 py-3">
                      <Badge variant="secondary">{s.rate}%</Badge>
                      {s.hasCustomRate && <span className="text-accent text-xs mr-1">مخصصة</span>}
                    </td>
                    <td className="px-4 py-3"><Badge variant="secondary">{s.totalOrders}</Badge></td>
                    <td className="px-4 py-3 font-semibold text-accent">${s.totalCommission.toFixed(2)}</td>
                    <td className="px-4 py-3 font-semibold text-primary">${s.totalEarning.toFixed(2)}</td>
                    <td className="px-4 py-3">
                      {pendingAmount > 0 ? (
                        <span className="text-yellow-400 font-semibold">${pendingAmount.toFixed(2)}</span>
                      ) : <span className="text-muted-foreground">—</span>}
                    </td>
                    <td className="px-4 py-3">
                      {pendingAmount > 0 && (
                        <Button size="sm" variant="outline" className="text-xs" onClick={() => handleMarkAllPaidForStore(s.id)}>
                          <CheckCircle className="h-3 w-3 ml-1" />تسوية الكل
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })}</tbody>
            </table>
          </div>
        </div>
      )}

      {/* Settings Tab */}
      {tab === "settings" && (
        <div className="space-y-6">
          {/* Default platform rate */}
          <div className="rounded-xl border border-border bg-card p-6 max-w-lg">
            <h3 className="font-display font-bold text-foreground mb-4">النسبة الافتراضية للمنصة</h3>
            <p className="text-sm text-muted-foreground mb-4">تُطبق على جميع المتاجر التي لم يتم تحديد نسبة خاصة لها</p>
            <div className="flex gap-3 items-end">
              <div className="flex-1">
                <Label>النسبة (%)</Label>
                <Input type="number" min="0" max="100" step="0.5" value={defaultRate} onChange={e => setDefaultRate(e.target.value)} />
              </div>
              <Button onClick={handleUpdateDefaultRate} className="bg-accent text-accent-foreground">
                <ArrowUpRight className="h-4 w-4 ml-1" />حفظ
              </Button>
            </div>
          </div>

          {/* Per-store rate */}
          <div className="rounded-xl border border-border bg-card p-6 max-w-lg">
            <h3 className="font-display font-bold text-foreground mb-4">نسبة مخصصة لمتجر</h3>
            <div className="space-y-3">
              <div>
                <Label>المتجر</Label>
                <select className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-foreground"
                  value={storeRateForm.storeId} onChange={e => setStoreRateForm(f => ({ ...f, storeId: e.target.value }))}>
                  <option value="">اختر متجراً</option>
                  {stores.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
              <div>
                <Label>النسبة (%)</Label>
                <Input type="number" min="0" max="100" step="0.5" value={storeRateForm.rate} onChange={e => setStoreRateForm(f => ({ ...f, rate: e.target.value }))} />
              </div>
              <Button onClick={handleSetStoreRate} className="bg-primary text-primary-foreground">حفظ النسبة المخصصة</Button>
            </div>
          </div>

          {/* Current settings list */}
          <div className="rounded-xl border border-border bg-card overflow-x-auto">
            <div className="p-4 border-b border-border"><h3 className="font-display font-bold text-foreground">الإعدادات الحالية</h3></div>
            <table className="w-full">
              <thead><tr className="border-b border-border text-xs text-muted-foreground">
                <th className="px-4 py-3 text-right">المتجر</th>
                <th className="px-4 py-3 text-right">النسبة</th>
                <th className="px-4 py-3 text-right">الحالة</th>
                <th className="px-4 py-3 text-right">ملاحظات</th>
              </tr></thead>
              <tbody>{settings.map(s => (
                <tr key={s.id} className="border-b border-border/50 text-sm">
                  <td className="px-4 py-3 font-medium text-foreground">{s.store_id ? getStoreName(s.store_id) : "🌐 النسبة الافتراضية"}</td>
                  <td className="px-4 py-3 font-semibold text-accent">{s.commission_rate}%</td>
                  <td className="px-4 py-3">{s.is_active ? <Badge className="bg-green-500/20 text-green-400 border-0">فعّال</Badge> : <Badge variant="secondary">معطل</Badge>}</td>
                  <td className="px-4 py-3 text-muted-foreground">{s.notes || "—"}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default FinanceDashboard;
