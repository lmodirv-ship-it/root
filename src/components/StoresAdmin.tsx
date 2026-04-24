import { useState, useEffect } from "react";
import { Plus, Search, Trash2, Edit2, Check, X, Store } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

interface StoreItem {
  id: string;
  name: string;
  description: string | null;
  category: string | null;
  logo_url: string | null;
  verified: boolean;
  rating: number | null;
  owner_id: string;
  created_at: string;
}

interface StoresAdminProps {
  products?: any[];
  orders?: any[];
  users?: any[];
}

const StoresAdmin = ({ products = [], orders = [], users = [] }: StoresAdminProps) => {
  const [stores, setStores] = useState<StoreItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingStore, setEditingStore] = useState<StoreItem | null>(null);
  const [form, setForm] = useState({ name: "", description: "", category: "" });

  const fetchStores = async () => {
    const { data } = await supabase.from("stores").select("*").order("created_at", { ascending: false });
    setStores((data as StoreItem[]) || []);
  };

  useEffect(() => { fetchStores(); }, []);

  const getOwnerName = (ownerId: string) => {
    const u = users.find((u: any) => u.user_id === ownerId);
    return u?.full_name || "—";
  };

  const filtered = stores.filter(s =>
    s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (s.category || "").toLowerCase().includes(searchQuery.toLowerCase())
  );

  const openAdd = () => {
    setEditingStore(null);
    setForm({ name: "", description: "", category: "" });
    setDialogOpen(true);
  };

  const openEdit = (s: StoreItem) => {
    setEditingStore(s);
    setForm({ name: s.name, description: s.description || "", category: s.category || "" });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!form.name.trim()) {
      toast({ title: "اسم المتجر مطلوب", variant: "destructive" });
      return;
    }

    if (editingStore) {
      const { error } = await supabase.from("stores").update({
        name: form.name.trim(),
        description: form.description.trim() || null,
        category: form.category.trim() || null,
      }).eq("id", editingStore.id);
      if (error) { toast({ title: "خطأ", description: error.message, variant: "destructive" }); return; }
      toast({ title: "تم تحديث المتجر ✅" });
    } else {
      const { data: me } = await supabase.auth.getUser();
      const { error } = await supabase.from("stores").insert({
        name: form.name.trim(),
        description: form.description.trim() || null,
        category: form.category.trim() || null,
        owner_id: me.user?.id || "",
        verified: true,
      });
      if (error) { toast({ title: "خطأ", description: error.message, variant: "destructive" }); return; }
      toast({ title: "تم إضافة المتجر ✅" });
    }
    setDialogOpen(false);
    fetchStores();
  };

  const handleDelete = async (id: string) => {
    const storeProducts = products.filter(p => p.store_id === id).length;
    if (storeProducts > 0) {
      toast({ title: "لا يمكن حذف متجر يحتوي على منتجات", description: `يحتوي على ${storeProducts} منتج`, variant: "destructive" });
      return;
    }
    const { error } = await supabase.from("stores").delete().eq("id", id);
    if (error) { toast({ title: "خطأ في الحذف", description: error.message, variant: "destructive" }); return; }
    toast({ title: "تم حذف المتجر ✅" });
    fetchStores();
  };

  const toggleVerified = async (s: StoreItem) => {
    await supabase.from("stores").update({ verified: !s.verified }).eq("id", s.id);
    fetchStores();
    toast({ title: s.verified ? "تم إلغاء التوثيق" : "تم التوثيق ✅" });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <h1 className="text-2xl font-display font-bold text-foreground">إدارة المتاجر ({stores.length})</h1>
        <div className="flex gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="بحث عن متجر..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="pr-9" />
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gradient-blue text-primary-foreground" onClick={openAdd}>
                <Plus className="h-4 w-4 ml-1" /> إضافة متجر
              </Button>
            </DialogTrigger>
            <DialogContent dir="rtl">
              <DialogHeader>
                <DialogTitle>{editingStore ? "تعديل المتجر" : "إضافة متجر جديد"}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label>اسم المتجر *</Label>
                  <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="مثال: متجر الإلكترونيات" />
                </div>
                <div className="space-y-2">
                  <Label>التصنيف</Label>
                  <Input value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))} placeholder="مثال: electronics, fashion, grocery" />
                </div>
                <div className="space-y-2">
                  <Label>الوصف</Label>
                  <Textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="وصف المتجر..." rows={3} />
                </div>
                <Button className="w-full" onClick={handleSave}>
                  {editingStore ? "حفظ التعديلات" : "إضافة المتجر"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="rounded-xl border border-border bg-card p-4 text-center">
          <p className="text-2xl font-bold text-foreground">{stores.length}</p>
          <p className="text-xs text-muted-foreground">إجمالي المتاجر</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 text-center">
          <p className="text-2xl font-bold text-green-500">{stores.filter(s => s.verified).length}</p>
          <p className="text-xs text-muted-foreground">متاجر موثقة</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 text-center">
          <p className="text-2xl font-bold text-yellow-500">{stores.filter(s => !s.verified).length}</p>
          <p className="text-xs text-muted-foreground">غير موثقة</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 text-center">
          <p className="text-2xl font-bold text-primary">{products.length}</p>
          <p className="text-xs text-muted-foreground">إجمالي المنتجات</p>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-border bg-card overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-border text-xs text-muted-foreground">
              <th className="px-4 py-3 text-right">المتجر</th>
              <th className="px-4 py-3 text-right">صاحب المتجر</th>
              <th className="px-4 py-3 text-right">التصنيف</th>
              <th className="px-4 py-3 text-right">المنتجات</th>
              <th className="px-4 py-3 text-right">الطلبات</th>
              <th className="px-4 py-3 text-right">التقييم</th>
              <th className="px-4 py-3 text-right">الحالة</th>
              <th className="px-4 py-3 text-right">إجراءات</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(s => {
              const storeProducts = products.filter(p => p.store_id === s.id).length;
              const storeOrders = orders.filter(o => o.store_id === s.id).length;
              return (
                <tr key={s.id} className="border-b border-border/50 text-sm hover:bg-muted/30 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      {s.logo_url ? (
                        <img src={s.logo_url} alt="" className="h-8 w-8 rounded-lg object-cover" />
                      ) : (
                        <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
                          <Store className="h-4 w-4 text-primary" />
                        </div>
                      )}
                      <span className="font-medium text-foreground">{s.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{getOwnerName(s.owner_id)}</td>
                  <td className="px-4 py-3 text-muted-foreground">{s.category || "—"}</td>
                  <td className="px-4 py-3"><Badge variant="secondary">{storeProducts}</Badge></td>
                  <td className="px-4 py-3"><Badge variant="secondary">{storeOrders}</Badge></td>
                  <td className="px-4 py-3 text-muted-foreground">⭐ {Number(s.rating || 0).toFixed(1)}</td>
                  <td className="px-4 py-3">
                    <button onClick={() => toggleVerified(s)}>
                      {s.verified
                        ? <Badge className="bg-green-500/20 text-green-400 border-0 cursor-pointer hover:bg-green-500/30">موثق</Badge>
                        : <Badge className="bg-yellow-500/20 text-yellow-400 border-0 cursor-pointer hover:bg-yellow-500/30">غير موثق</Badge>
                      }
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(s)}>
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => handleDelete(s.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 && (
              <tr><td colSpan={8} className="px-4 py-8 text-center text-muted-foreground">لا توجد متاجر</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default StoresAdmin;
