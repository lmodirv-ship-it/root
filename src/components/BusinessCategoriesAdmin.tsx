import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/hooks/use-toast";
import { Plus, Trash2, Search, Edit2, ChevronDown, ChevronLeft, ArrowUp, ArrowDown, X } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";

type BusinessCategory = {
  id: string;
  name_ar: string;
  name_en: string;
  slug: string;
  parent_id: string | null;
  icon: string | null;
  description: string | null;
  type_mode: string;
  is_active: boolean;
  sort_order: number;
  created_at: string;
};

const typeModeAr: Record<string, string> = {
  products: "منتجات",
  services: "خدمات",
  both: "منتجات وخدمات",
};

const BusinessCategoriesAdmin = () => {
  const [categories, setCategories] = useState<BusinessCategory[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
  const [editingCat, setEditingCat] = useState<BusinessCategory | null>(null);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [newCat, setNewCat] = useState({ name_ar: "", name_en: "", slug: "", parent_id: "", icon: "", description: "", type_mode: "both" });
  const [filterParent, setFilterParent] = useState<string>("all");

  useEffect(() => { fetchCategories(); }, []);

  const fetchCategories = async () => {
    const { data } = await supabase
      .from("business_categories")
      .select("*")
      .order("sort_order", { ascending: true });
    setCategories((data as any as BusinessCategory[]) || []);
  };

  const parentCategories = categories.filter(c => !c.parent_id);
  const getChildren = (parentId: string) => categories.filter(c => c.parent_id === parentId);

  const toggleGroup = (id: string) => {
    const next = new Set(expandedGroups);
    next.has(id) ? next.delete(id) : next.add(id);
    setExpandedGroups(next);
  };

  const handleToggleActive = async (cat: BusinessCategory) => {
    await supabase.from("business_categories").update({ is_active: !cat.is_active }).eq("id", cat.id);
    toast({ title: cat.is_active ? "تم إيقاف القسم" : "تم تفعيل القسم" });
    fetchCategories();
  };

  const handleDelete = async (id: string) => {
    await supabase.from("business_categories").delete().eq("id", id);
    toast({ title: "تم حذف القسم" });
    fetchCategories();
  };

  const handleSaveEdit = async () => {
    if (!editingCat) return;
    await supabase.from("business_categories").update({
      name_ar: editingCat.name_ar,
      name_en: editingCat.name_en,
      slug: editingCat.slug,
      icon: editingCat.icon,
      description: editingCat.description,
      type_mode: editingCat.type_mode as any,
      parent_id: editingCat.parent_id || null,
      sort_order: editingCat.sort_order,
    }).eq("id", editingCat.id);
    toast({ title: "تم تحديث القسم" });
    setEditingCat(null);
    fetchCategories();
  };

  const handleAdd = async () => {
    if (!newCat.name_ar.trim() || !newCat.name_en.trim()) {
      toast({ title: "الرجاء إدخال الاسم", variant: "destructive" });
      return;
    }
    const slug = newCat.slug || newCat.name_en.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");
    const maxSort = categories.filter(c => c.parent_id === (newCat.parent_id || null)).reduce((m, c) => Math.max(m, c.sort_order), 0);
    await supabase.from("business_categories").insert({
      name_ar: newCat.name_ar.trim(),
      name_en: newCat.name_en.trim(),
      slug,
      parent_id: newCat.parent_id || null,
      icon: newCat.icon || null,
      description: newCat.description || null,
      type_mode: newCat.type_mode as any,
      sort_order: maxSort + 1,
    });
    toast({ title: "تم إضافة القسم" });
    setNewCat({ name_ar: "", name_en: "", slug: "", parent_id: "", icon: "", description: "", type_mode: "both" });
    setShowAddDialog(false);
    fetchCategories();
  };

  const handleReorder = async (cat: BusinessCategory, direction: "up" | "down") => {
    const siblings = categories.filter(c => c.parent_id === cat.parent_id).sort((a, b) => a.sort_order - b.sort_order);
    const idx = siblings.findIndex(s => s.id === cat.id);
    const swapIdx = direction === "up" ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= siblings.length) return;
    const other = siblings[swapIdx];
    await Promise.all([
      supabase.from("business_categories").update({ sort_order: other.sort_order }).eq("id", cat.id),
      supabase.from("business_categories").update({ sort_order: cat.sort_order }).eq("id", other.id),
    ]);
    fetchCategories();
  };

  const filteredParents = filterParent === "all" ? parentCategories : parentCategories.filter(p => p.id === filterParent);

  const searchResults = searchQuery
    ? categories.filter(c => c.name_ar.includes(searchQuery) || c.name_en.toLowerCase().includes(searchQuery.toLowerCase()))
    : [];

  const totalActive = categories.filter(c => c.is_active).length;
  const totalInactive = categories.filter(c => !c.is_active).length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground">أنواع الأنشطة</h1>
          <p className="text-sm text-muted-foreground">{categories.length} قسم • {totalActive} نشط • {totalInactive} متوقف • {parentCategories.length} مجموعة رئيسية</p>
        </div>
        <Button className="gradient-blue text-primary-foreground" onClick={() => setShowAddDialog(true)}>
          <Plus className="h-4 w-4 ml-1" />إضافة قسم
        </Button>
      </div>

      {/* Search & Filter */}
      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px] max-w-md">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="البحث في الأقسام..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="pr-10" />
        </div>
        <Select value={filterParent} onValueChange={setFilterParent}>
          <SelectTrigger className="w-[200px]"><SelectValue placeholder="فلترة حسب المجموعة" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">جميع المجموعات</SelectItem>
            {parentCategories.map(p => (
              <SelectItem key={p.id} value={p.id}>{p.icon} {p.name_ar}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Search Results */}
      {searchQuery && (
        <div className="rounded-xl border border-border bg-card p-4">
          <h3 className="font-bold text-foreground mb-3">نتائج البحث ({searchResults.length})</h3>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {searchResults.slice(0, 30).map(cat => (
              <div key={cat.id} className={`flex items-center justify-between rounded-lg border p-3 ${cat.is_active ? "border-border" : "border-destructive/30 bg-destructive/5"}`}>
                <div>
                  <p className="text-sm font-medium text-foreground">{cat.icon} {cat.name_ar}</p>
                  <p className="text-xs text-muted-foreground">{cat.name_en} • {typeModeAr[cat.type_mode]}</p>
                </div>
                <div className="flex gap-1">
                  <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setEditingCat(cat)}><Edit2 className="h-3 w-3" /></Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Category Groups */}
      {!searchQuery && filteredParents.map(parent => {
        const children = getChildren(parent.id);
        const isExpanded = expandedGroups.has(parent.id);
        return (
          <div key={parent.id} className="rounded-xl border border-border bg-card overflow-hidden">
            <button
              className="w-full flex items-center justify-between p-4 hover:bg-secondary/50 transition-colors"
              onClick={() => toggleGroup(parent.id)}
            >
              <div className="flex items-center gap-3">
                <span className="text-2xl">{parent.icon}</span>
                <div className="text-right">
                  <h3 className="font-display font-bold text-foreground">{parent.name_ar}</h3>
                  <p className="text-xs text-muted-foreground">{parent.name_en} • {children.length} قسم فرعي</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={parent.is_active ? "default" : "destructive"} className="text-xs">
                  {parent.is_active ? "نشط" : "متوقف"}
                </Badge>
                <Badge variant="secondary" className="text-xs">{typeModeAr[parent.type_mode]}</Badge>
                <Button size="icon" variant="ghost" className="h-7 w-7" onClick={e => { e.stopPropagation(); setEditingCat(parent); }}>
                  <Edit2 className="h-3 w-3" />
                </Button>
                {isExpanded ? <ChevronDown className="h-4 w-4 text-muted-foreground" /> : <ChevronLeft className="h-4 w-4 text-muted-foreground" />}
              </div>
            </button>
            {isExpanded && (
              <div className="border-t border-border">
                <div className="p-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {children.sort((a, b) => a.sort_order - b.sort_order).map(child => (
                    <div key={child.id} className={`flex items-center justify-between rounded-lg border p-3 transition-colors ${child.is_active ? "border-border hover:border-primary/30" : "border-destructive/30 bg-destructive/5 opacity-60"}`}>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">{child.name_ar}</p>
                        <p className="text-xs text-muted-foreground truncate">{child.name_en}</p>
                        <Badge variant="outline" className="text-[10px] mt-1">{typeModeAr[child.type_mode]}</Badge>
                      </div>
                      <div className="flex items-center gap-0.5 shrink-0">
                        <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => handleReorder(child, "up")}><ArrowUp className="h-3 w-3" /></Button>
                        <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => handleReorder(child, "down")}><ArrowDown className="h-3 w-3" /></Button>
                        <Switch checked={child.is_active} onCheckedChange={() => handleToggleActive(child)} className="scale-75" />
                        <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => setEditingCat(child)}><Edit2 className="h-3 w-3" /></Button>
                        <Button size="icon" variant="ghost" className="h-6 w-6 text-destructive" onClick={() => handleDelete(child.id)}><Trash2 className="h-3 w-3" /></Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        );
      })}

      {/* Edit Dialog */}
      <Dialog open={!!editingCat} onOpenChange={open => !open && setEditingCat(null)}>
        <DialogContent className="max-w-md" dir="rtl">
          <DialogHeader><DialogTitle>تعديل القسم</DialogTitle></DialogHeader>
          {editingCat && (
            <div className="space-y-3">
              <div><Label>الاسم بالعربية</Label><Input value={editingCat.name_ar} onChange={e => setEditingCat({ ...editingCat, name_ar: e.target.value })} /></div>
              <div><Label>الاسم بالإنجليزية</Label><Input value={editingCat.name_en} onChange={e => setEditingCat({ ...editingCat, name_en: e.target.value })} /></div>
              <div><Label>Slug</Label><Input value={editingCat.slug} onChange={e => setEditingCat({ ...editingCat, slug: e.target.value })} dir="ltr" /></div>
              <div><Label>الأيقونة</Label><Input value={editingCat.icon || ""} onChange={e => setEditingCat({ ...editingCat, icon: e.target.value })} /></div>
              <div><Label>الوصف</Label><Input value={editingCat.description || ""} onChange={e => setEditingCat({ ...editingCat, description: e.target.value })} /></div>
              <div>
                <Label>النوع</Label>
                <Select value={editingCat.type_mode} onValueChange={v => setEditingCat({ ...editingCat, type_mode: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="products">منتجات فقط</SelectItem>
                    <SelectItem value="services">خدمات فقط</SelectItem>
                    <SelectItem value="both">منتجات وخدمات</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>المجموعة الرئيسية</Label>
                <Select value={editingCat.parent_id || "none"} onValueChange={v => setEditingCat({ ...editingCat, parent_id: v === "none" ? null : v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">بدون (مجموعة رئيسية)</SelectItem>
                    {parentCategories.filter(p => p.id !== editingCat.id).map(p => (
                      <SelectItem key={p.id} value={p.id}>{p.icon} {p.name_ar}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div><Label>الترتيب</Label><Input type="number" value={editingCat.sort_order} onChange={e => setEditingCat({ ...editingCat, sort_order: parseInt(e.target.value) || 0 })} /></div>
              <div className="flex items-center gap-2">
                <Switch checked={editingCat.is_active} onCheckedChange={v => setEditingCat({ ...editingCat, is_active: v })} />
                <Label>{editingCat.is_active ? "نشط" : "متوقف"}</Label>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingCat(null)}>إلغاء</Button>
            <Button className="gradient-blue text-primary-foreground" onClick={handleSaveEdit}>حفظ</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Dialog */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="max-w-md" dir="rtl">
          <DialogHeader><DialogTitle>إضافة قسم جديد</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label>الاسم بالعربية *</Label><Input value={newCat.name_ar} onChange={e => setNewCat({ ...newCat, name_ar: e.target.value })} /></div>
            <div><Label>الاسم بالإنجليزية *</Label><Input value={newCat.name_en} onChange={e => setNewCat({ ...newCat, name_en: e.target.value })} /></div>
            <div><Label>Slug (اختياري)</Label><Input value={newCat.slug} onChange={e => setNewCat({ ...newCat, slug: e.target.value })} dir="ltr" placeholder="يُولّد تلقائياً" /></div>
            <div><Label>الأيقونة</Label><Input value={newCat.icon} onChange={e => setNewCat({ ...newCat, icon: e.target.value })} placeholder="مثال: 🍽️" /></div>
            <div><Label>الوصف</Label><Input value={newCat.description} onChange={e => setNewCat({ ...newCat, description: e.target.value })} /></div>
            <div>
              <Label>النوع</Label>
              <Select value={newCat.type_mode} onValueChange={v => setNewCat({ ...newCat, type_mode: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="products">منتجات فقط</SelectItem>
                  <SelectItem value="services">خدمات فقط</SelectItem>
                  <SelectItem value="both">منتجات وخدمات</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>المجموعة الرئيسية</Label>
              <Select value={newCat.parent_id || "none"} onValueChange={v => setNewCat({ ...newCat, parent_id: v === "none" ? "" : v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">بدون (مجموعة رئيسية جديدة)</SelectItem>
                  {parentCategories.map(p => (
                    <SelectItem key={p.id} value={p.id}>{p.icon} {p.name_ar}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddDialog(false)}>إلغاء</Button>
            <Button className="gradient-blue text-primary-foreground" onClick={handleAdd}>إضافة</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default BusinessCategoriesAdmin;
