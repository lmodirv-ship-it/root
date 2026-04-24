import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { DollarSign, TrendingUp, Wallet, Clock, CheckCircle2, XCircle, Send } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";

interface Earning {
  id: string;
  order_id: string;
  gross_amount: number;
  commission_amount: number;
  net_amount: number;
  currency: string;
  status: string;
  created_at: string;
}

interface Payout {
  id: string;
  amount: number;
  currency: string;
  method: string;
  destination: string | null;
  status: string;
  admin_notes: string | null;
  created_at: string;
  processed_at: string | null;
}

const SellerEarnings = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [earnings, setEarnings] = useState<Earning[]>([]);
  const [payouts, setPayouts] = useState<Payout[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ amount: "", method: "paypal", destination: "" });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    if (!user) { navigate("/login"); return; }
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, authLoading]);

  const load = async () => {
    setLoading(true);
    const [e, p] = await Promise.all([
      supabase.from("seller_earnings").select("*").eq("seller_id", user!.id).order("created_at", { ascending: false }),
      supabase.from("payout_requests").select("*").eq("seller_id", user!.id).order("created_at", { ascending: false }),
    ]);
    setEarnings((e.data as any[]) || []);
    setPayouts((p.data as any[]) || []);
    setLoading(false);
  };

  const totals = earnings.reduce(
    (acc, e) => {
      acc.gross += Number(e.gross_amount);
      acc.commission += Number(e.commission_amount);
      acc.net += Number(e.net_amount);
      if (e.status === "available") acc.available += Number(e.net_amount);
      if (e.status === "paid") acc.paid += Number(e.net_amount);
      if (e.status === "reserved") acc.reserved += Number(e.net_amount);
      return acc;
    },
    { gross: 0, commission: 0, net: 0, available: 0, paid: 0, reserved: 0 },
  );

  const submitPayout = async () => {
    const amt = Number(form.amount);
    if (!amt || amt <= 0) {
      toast({ title: "أدخل مبلغاً صحيحاً", variant: "destructive" });
      return;
    }
    if (amt > totals.available) {
      toast({ title: "المبلغ يتجاوز الرصيد المتاح", variant: "destructive" });
      return;
    }
    if (!form.destination.trim()) {
      toast({ title: "أدخل بيانات الاستلام", variant: "destructive" });
      return;
    }
    setSubmitting(true);
    const { error } = await supabase.from("payout_requests").insert({
      seller_id: user!.id,
      amount: amt,
      method: form.method,
      destination: form.destination,
      currency: "usd",
    });
    setSubmitting(false);
    if (error) {
      toast({ title: "خطأ", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "تم إرسال طلب السحب", description: "سيتم مراجعته خلال 24-48 ساعة" });
    setForm({ amount: "", method: "paypal", destination: "" });
    setOpen(false);
    await load();
  };

  const statusBadge = (s: string) => {
    const map: Record<string, { label: string; cls: string; Icon: any }> = {
      pending: { label: "قيد المراجعة", cls: "bg-yellow-500/10 text-yellow-500", Icon: Clock },
      approved: { label: "تمت الموافقة", cls: "bg-blue-500/10 text-blue-500", Icon: CheckCircle2 },
      paid: { label: "مدفوع", cls: "bg-green-500/10 text-green-500", Icon: CheckCircle2 },
      rejected: { label: "مرفوض", cls: "bg-red-500/10 text-red-500", Icon: XCircle },
      available: { label: "متاح", cls: "bg-green-500/10 text-green-500", Icon: CheckCircle2 },
      reserved: { label: "محجوز", cls: "bg-yellow-500/10 text-yellow-500", Icon: Clock },
    };
    const x = map[s] || { label: s, cls: "bg-secondary text-foreground", Icon: Clock };
    return (
      <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${x.cls}`}>
        <x.Icon className="h-3 w-3" /> {x.label}
      </span>
    );
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar />
      <div className="container flex-1 py-8" dir="rtl">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-display font-bold text-foreground">أرباحي</h1>
            <p className="text-muted-foreground mt-1">سجل كامل لأرباحك وطلبات السحب</p>
          </div>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="gradient-blue text-primary-foreground">
                <Send className="h-4 w-4 mr-2" /> طلب سحب أرباح
              </Button>
            </DialogTrigger>
            <DialogContent dir="rtl">
              <DialogHeader>
                <DialogTitle>طلب سحب أرباح</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label>المبلغ (USD)</Label>
                  <Input type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} placeholder={`الرصيد المتاح: $${totals.available.toFixed(2)}`} />
                </div>
                <div>
                  <Label>طريقة الاستلام</Label>
                  <Select value={form.method} onValueChange={(v) => setForm({ ...form, method: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="paypal">PayPal</SelectItem>
                      <SelectItem value="bank">تحويل بنكي</SelectItem>
                      <SelectItem value="stripe">Stripe</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>{form.method === "bank" ? "IBAN / رقم الحساب" : "البريد الإلكتروني / المعرف"}</Label>
                  <Input value={form.destination} onChange={(e) => setForm({ ...form, destination: e.target.value })} />
                </div>
              </div>
              <DialogFooter>
                <Button onClick={submitPayout} disabled={submitting} className="gradient-blue text-primary-foreground">
                  {submitting ? "جاري الإرسال…" : "إرسال الطلب"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8">
          <Card title="الرصيد المتاح" value={`$${totals.available.toFixed(2)}`} Icon={Wallet} accent="text-green-500" />
          <Card title="إجمالي الأرباح" value={`$${totals.net.toFixed(2)}`} Icon={TrendingUp} accent="text-primary" />
          <Card title="عمولة المنصة" value={`$${totals.commission.toFixed(2)}`} Icon={DollarSign} accent="text-yellow-500" />
          <Card title="المسحوب" value={`$${totals.paid.toFixed(2)}`} Icon={CheckCircle2} accent="text-blue-500" />
        </div>

        <section className="mb-8">
          <h2 className="text-xl font-bold text-foreground mb-3">طلبات السحب</h2>
          <div className="rounded-xl border border-border bg-card overflow-hidden">
            {loading ? (
              <div className="p-8 text-center text-muted-foreground">جاري التحميل…</div>
            ) : payouts.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground">لا توجد طلبات سحب بعد</div>
            ) : (
              <table className="w-full text-sm">
                <thead className="bg-secondary/50">
                  <tr className="text-right">
                    <th className="p-3">التاريخ</th>
                    <th className="p-3">المبلغ</th>
                    <th className="p-3">الطريقة</th>
                    <th className="p-3">الوجهة</th>
                    <th className="p-3">الحالة</th>
                  </tr>
                </thead>
                <tbody>
                  {payouts.map((p) => (
                    <tr key={p.id} className="border-t border-border">
                      <td className="p-3 text-muted-foreground">{new Date(p.created_at).toLocaleDateString("ar")}</td>
                      <td className="p-3 font-bold text-foreground">${Number(p.amount).toFixed(2)}</td>
                      <td className="p-3 text-foreground">{p.method}</td>
                      <td className="p-3 text-muted-foreground text-xs">{p.destination}</td>
                      <td className="p-3">{statusBadge(p.status)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>

        <section>
          <h2 className="text-xl font-bold text-foreground mb-3">سجل الأرباح</h2>
          <div className="rounded-xl border border-border bg-card overflow-hidden">
            {loading ? (
              <div className="p-8 text-center text-muted-foreground">جاري التحميل…</div>
            ) : earnings.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground">لم تحقق أي أرباح بعد. تتولد الأرباح تلقائياً عند تسليم طلباتك.</div>
            ) : (
              <table className="w-full text-sm">
                <thead className="bg-secondary/50">
                  <tr className="text-right">
                    <th className="p-3">التاريخ</th>
                    <th className="p-3">إجمالي الطلب</th>
                    <th className="p-3">العمولة</th>
                    <th className="p-3">صافي الربح</th>
                    <th className="p-3">الحالة</th>
                  </tr>
                </thead>
                <tbody>
                  {earnings.map((e) => (
                    <tr key={e.id} className="border-t border-border">
                      <td className="p-3 text-muted-foreground">{new Date(e.created_at).toLocaleDateString("ar")}</td>
                      <td className="p-3 text-foreground">${Number(e.gross_amount).toFixed(2)}</td>
                      <td className="p-3 text-yellow-500">-${Number(e.commission_amount).toFixed(2)}</td>
                      <td className="p-3 font-bold text-green-500">${Number(e.net_amount).toFixed(2)}</td>
                      <td className="p-3">{statusBadge(e.status)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>
      </div>
      <Footer />
    </div>
  );
};

const Card = ({ title, value, Icon, accent }: any) => (
  <div className="rounded-xl border border-border bg-card p-5">
    <div className="flex items-center justify-between mb-2">
      <span className="text-sm text-muted-foreground">{title}</span>
      <Icon className={`h-5 w-5 ${accent}`} />
    </div>
    <div className={`text-2xl font-bold ${accent}`}>{value}</div>
  </div>
);

export default SellerEarnings;
