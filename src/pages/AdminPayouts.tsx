import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CheckCircle2, XCircle, DollarSign, Banknote } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";

interface Payout {
  id: string;
  seller_id: string;
  amount: number;
  currency: string;
  method: string;
  destination: string | null;
  status: string;
  admin_notes: string | null;
  created_at: string;
}

const AdminPayouts = () => {
  const { user, isAdmin, isSuperAdmin, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [payouts, setPayouts] = useState<Payout[]>([]);
  const [profiles, setProfiles] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const [notes, setNotes] = useState<Record<string, string>>({});

  useEffect(() => {
    if (authLoading) return;
    if (!user || (!isAdmin && !isSuperAdmin)) { navigate("/admin-login"); return; }
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, isAdmin, isSuperAdmin, authLoading]);

  const load = async () => {
    setLoading(true);
    const { data } = await supabase.from("payout_requests").select("*").order("created_at", { ascending: false });
    const list = (data as any[]) || [];
    setPayouts(list);
    const ids = [...new Set(list.map((p) => p.seller_id))];
    if (ids.length) {
      const { data: profs } = await supabase.from("profiles").select("user_id, full_name, email").in("user_id", ids);
      const map: Record<string, any> = {};
      (profs || []).forEach((p: any) => { map[p.user_id] = p; });
      setProfiles(map);
    }
    setLoading(false);
  };

  const update = async (id: string, status: string) => {
    const { error } = await supabase.from("payout_requests").update({
      status,
      admin_notes: notes[id] || null,
      processed_by: user!.id,
      processed_at: new Date().toISOString(),
    }).eq("id", id);
    if (error) { toast({ title: "خطأ", description: error.message, variant: "destructive" }); return; }

    if (status === "paid") {
      // Mark earnings as paid up to amount
      const payout = payouts.find((p) => p.id === id);
      if (payout) {
        const { data: avail } = await supabase
          .from("seller_earnings")
          .select("id, net_amount")
          .eq("seller_id", payout.seller_id)
          .eq("status", "available")
          .order("created_at");
        let remaining = Number(payout.amount);
        const toMark: string[] = [];
        for (const e of (avail as any[]) || []) {
          if (remaining <= 0) break;
          toMark.push(e.id);
          remaining -= Number(e.net_amount);
        }
        if (toMark.length) {
          await supabase.from("seller_earnings").update({ status: "paid", payout_id: id }).in("id", toMark);
        }
      }
    }
    toast({ title: "تم تحديث الطلب" });
    await load();
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar />
      <div className="container flex-1 py-8" dir="rtl">
        <h1 className="text-3xl font-display font-bold text-foreground mb-1">إدارة طلبات السحب</h1>
        <p className="text-muted-foreground mb-6">راجع وعالج طلبات سحب أرباح البائعين</p>

        {loading ? (
          <div className="text-center py-12 text-muted-foreground">جاري التحميل…</div>
        ) : payouts.length === 0 ? (
          <div className="rounded-xl border border-border bg-card p-12 text-center text-muted-foreground">لا توجد طلبات سحب</div>
        ) : (
          <div className="space-y-4">
            {payouts.map((p) => (
              <div key={p.id} className="rounded-xl border border-border bg-card p-5">
                <div className="flex flex-wrap items-start justify-between gap-4 mb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <DollarSign className="h-5 w-5 text-green-500" />
                      <span className="text-2xl font-bold text-foreground">${Number(p.amount).toFixed(2)}</span>
                      <StatusPill status={p.status} />
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">
                      البائع: {profiles[p.seller_id]?.full_name || p.seller_id} ({profiles[p.seller_id]?.email || "—"})
                    </p>
                    <p className="text-xs text-muted-foreground">
                      <Banknote className="inline h-3 w-3 mr-1" />
                      {p.method} → {p.destination}
                    </p>
                    <p className="text-xs text-muted-foreground">{new Date(p.created_at).toLocaleString("ar")}</p>
                  </div>
                </div>

                {p.status === "pending" && (
                  <>
                    <Textarea
                      placeholder="ملاحظات الأدمن (اختياري)"
                      value={notes[p.id] || ""}
                      onChange={(e) => setNotes({ ...notes, [p.id]: e.target.value })}
                      className="mb-3"
                    />
                    <div className="flex gap-2">
                      <Button onClick={() => update(p.id, "approved")} className="bg-blue-600 text-white hover:bg-blue-700">
                        <CheckCircle2 className="h-4 w-4 mr-1" /> موافقة
                      </Button>
                      <Button onClick={() => update(p.id, "paid")} className="bg-green-600 text-white hover:bg-green-700">
                        <DollarSign className="h-4 w-4 mr-1" /> دفعت — تأكيد
                      </Button>
                      <Button onClick={() => update(p.id, "rejected")} variant="destructive">
                        <XCircle className="h-4 w-4 mr-1" /> رفض
                      </Button>
                    </div>
                  </>
                )}
                {p.status === "approved" && (
                  <Button onClick={() => update(p.id, "paid")} className="bg-green-600 text-white hover:bg-green-700">
                    <DollarSign className="h-4 w-4 mr-1" /> تأكيد الدفع
                  </Button>
                )}
                {p.admin_notes && (
                  <p className="mt-3 rounded-lg bg-secondary/50 p-3 text-sm text-muted-foreground">{p.admin_notes}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
      <Footer />
    </div>
  );
};

const StatusPill = ({ status }: { status: string }) => {
  const map: Record<string, string> = {
    pending: "bg-yellow-500/10 text-yellow-500",
    approved: "bg-blue-500/10 text-blue-500",
    paid: "bg-green-500/10 text-green-500",
    rejected: "bg-red-500/10 text-red-500",
  };
  const labels: Record<string, string> = { pending: "قيد المراجعة", approved: "موافق عليه", paid: "مدفوع", rejected: "مرفوض" };
  return <span className={`rounded-full px-3 py-1 text-xs font-semibold ${map[status] || "bg-secondary"}`}>{labels[status] || status}</span>;
};

export default AdminPayouts;
