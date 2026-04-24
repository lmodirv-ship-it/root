import { useState, useRef, useCallback, useEffect } from "react";
import { Bot, Play, Square, Loader2, Package, Zap, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";

interface ImportLog {
  id: number;
  time: string;
  query: string;
  imported: number;
  failed: number;
  skipped: number;
  products: string[];
  skippedProducts: string[];
  error?: string;
}

interface Category {
  id: string;
  name: string;
  name_ar: string | null;
  icon: string | null;
}

interface Props {
  storeId?: string;
  categoryId?: string;
  onProductsImported?: () => void;
}

const AutoImportProducts = ({ storeId, categoryId: propCategoryId, onProductsImported }: Props) => {
  const [running, setRunning] = useState(false);
  const [logs, setLogs] = useState<ImportLog[]>([]);
  const [totalImported, setTotalImported] = useState(0);
  const [currentRound, setCurrentRound] = useState(0);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(propCategoryId || "");
  const [selectedStoreId, setSelectedStoreId] = useState<string>(storeId || "");
  const [stores, setStores] = useState<{ id: string; name: string }[]>([]);
  const abortRef = useRef(false);
  const logIdRef = useRef(0);

  useEffect(() => {
    const fetchData = async () => {
      const [catRes, storeRes] = await Promise.all([
        supabase.from("categories").select("id, name, name_ar, icon").order("name"),
        supabase.from("stores").select("id, name").order("name"),
      ]);
      if (catRes.data) setCategories(catRes.data);
      if (storeRes.data) {
        setStores(storeRes.data);
        if (!selectedStoreId && storeRes.data.length > 0) {
          setSelectedStoreId(storeRes.data[0].id);
        }
      }
    };
    fetchData();
  }, []);

  const selectedCategory = categories.find(c => c.id === selectedCategoryId);

  const runImportCycle = useCallback(async (): Promise<boolean> => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/auto-import-products`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session?.access_token || import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
          },
          body: JSON.stringify({
            store_id: selectedStoreId || storeId,
            category_id: selectedCategoryId || propCategoryId,
            category_name: selectedCategory?.name || "",
            batch_size: 3,
          }),
        }
      );

      const data = await res.json();

      if (!res.ok || !data.success) {
        const errorLog: ImportLog = {
          id: ++logIdRef.current,
          time: new Date().toLocaleTimeString("ar"),
          query: "",
          imported: 0,
          failed: 0,
          skipped: 0,
          products: [],
          skippedProducts: [],
          error: data.error || `خطأ ${res.status}`,
        };
        setLogs(prev => [errorLog, ...prev].slice(0, 50));

        if (res.status === 402 || res.status === 429) {
          toast({ title: "⚠️ تم الإيقاف", description: data.error, variant: "destructive" });
          return false;
        }
        return true;
      }

      const log: ImportLog = {
        id: ++logIdRef.current,
        time: new Date().toLocaleTimeString("ar"),
        query: data.search_query || "",
        imported: data.imported || 0,
        failed: data.failed || 0,
        skipped: data.skipped || 0,
        products: data.products || [],
        skippedProducts: data.skipped_products || [],
      };
      setLogs(prev => [log, ...prev].slice(0, 50));
      setTotalImported(prev => prev + (data.imported || 0));
      onProductsImported?.();
      return true;
    } catch (e) {
      console.error("Import cycle error:", e);
      return true;
    }
  }, [selectedStoreId, storeId, selectedCategoryId, propCategoryId, selectedCategory, onProductsImported]);

  const startImport = useCallback(async () => {
    if (!selectedStoreId && !storeId) {
      toast({ title: "⚠️ اختر متجراً أولاً", variant: "destructive" });
      return;
    }
    abortRef.current = false;
    setRunning(true);
    setCurrentRound(0);

    let round = 0;
    while (!abortRef.current) {
      round++;
      setCurrentRound(round);
      const shouldContinue = await runImportCycle();
      if (!shouldContinue || abortRef.current) break;
      await new Promise(r => setTimeout(r, 5000));
    }

    setRunning(false);
  }, [runImportCycle, selectedStoreId, storeId]);

  const stopImport = useCallback(() => {
    abortRef.current = true;
    toast({ title: "⏹️ جاري الإيقاف..." });
  }, []);

  return (
    <div className="space-y-4" dir="rtl">
      {/* Header */}
      <div className="flex items-center gap-2">
        <Bot className="h-5 w-5 text-primary" />
        <h3 className="font-display font-bold text-foreground text-lg">استيراد تلقائي للمنتجات</h3>
        {running && (
          <Badge className="bg-green-500/20 text-green-500 border-0 animate-pulse">
            <Zap className="h-3 w-3 mr-1" /> يعمل
          </Badge>
        )}
      </div>

      {/* Category & Store Selection */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1">
          <label className="text-sm font-medium text-muted-foreground">المتجر</label>
          <Select value={selectedStoreId} onValueChange={setSelectedStoreId} disabled={running}>
            <SelectTrigger>
              <SelectValue placeholder="اختر المتجر" />
            </SelectTrigger>
            <SelectContent>
              {stores.map(s => (
                <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1">
          <label className="text-sm font-medium text-muted-foreground">الفئة (اختياري — لتحديد نوع المنتجات)</label>
          <Select value={selectedCategoryId} onValueChange={setSelectedCategoryId} disabled={running}>
            <SelectTrigger>
              <SelectValue placeholder="جميع الفئات" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">🔄 جميع الفئات (عشوائي)</SelectItem>
              {categories.map(c => (
                <SelectItem key={c.id} value={c.id}>
                  {c.icon} {c.name_ar || c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2">
          {totalImported > 0 && (
            <Badge variant="secondary" className="text-sm">
              <Package className="h-3 w-3 mr-1" /> {totalImported} منتج مستورد
            </Badge>
          )}
          {selectedCategory && (
            <Badge variant="outline" className="text-sm">
              {selectedCategory.icon} {selectedCategory.name_ar || selectedCategory.name}
            </Badge>
          )}
        </div>
        {!running ? (
          <Button onClick={startImport} className="gap-2">
            <Play className="h-4 w-4" /> بدء الاستيراد المستمر
          </Button>
        ) : (
          <Button onClick={stopImport} variant="destructive" className="gap-2">
            <Square className="h-4 w-4" /> إيقاف
          </Button>
        )}
      </div>

      {/* Status */}
      {running && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground rounded-lg bg-secondary/50 px-3 py-2">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>الدورة #{currentRound} — يبحث عن منتجات {selectedCategory ? (selectedCategory.name_ar || selectedCategory.name) : "متنوعة"} ويضيفها تلقائياً...</span>
        </div>
      )}

      {/* Logs */}
      {logs.length > 0 && (
        <div className="rounded-xl border border-border bg-card max-h-[400px] overflow-y-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-card">
              <tr className="border-b border-border text-xs text-muted-foreground">
                <th className="px-3 py-2 text-right">الوقت</th>
                <th className="px-3 py-2 text-right">البحث</th>
                <th className="px-3 py-2 text-right">المنتجات</th>
                <th className="px-3 py-2 text-right">الحالة</th>
              </tr>
            </thead>
            <tbody>
              {logs.map(log => (
                <tr key={log.id} className="border-b border-border/50">
                  <td className="px-3 py-2 text-muted-foreground whitespace-nowrap">{log.time}</td>
                  <td className="px-3 py-2 truncate max-w-[200px]" title={log.query}>{log.query || "—"}</td>
                  <td className="px-3 py-2">
                    {log.error ? (
                      <span className="text-destructive flex items-center gap-1 text-xs">
                        <AlertCircle className="h-3 w-3" /> {log.error}
                      </span>
                    ) : (
                      <div className="space-y-0.5">
                        {log.products.map((p, i) => (
                          <div key={i} className="text-xs truncate max-w-[200px]">{p}</div>
                        ))}
                      </div>
                    )}
                  </td>
                    <td className="px-3 py-2">
                    {log.error ? (
                      <Badge variant="destructive" className="text-[10px]">خطأ</Badge>
                    ) : (
                      <div className="flex items-center gap-1 flex-wrap">
                        <Badge className="bg-green-500/20 text-green-500 border-0 text-[10px]">
                          +{log.imported}
                        </Badge>
                        {log.skipped > 0 && (
                          <Badge variant="outline" className="text-[10px] text-muted-foreground">
                            ⏭ {log.skipped} مكرر
                          </Badge>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!running && logs.length === 0 && (
        <div className="rounded-xl border border-dashed border-border bg-secondary/30 p-6 text-center text-muted-foreground">
          <Bot className="h-8 w-8 mx-auto mb-2 opacity-50" />
          <p className="text-sm">اختر الفئة ثم اضغط "بدء الاستيراد المستمر" لإضافة منتجات حقيقية تلقائياً</p>
          <p className="text-xs mt-1">سيتم البحث عن منتجات من الفئة المحددة واستخراج بياناتها وإضافتها للمتجر</p>
        </div>
      )}
    </div>
  );
};

export default AutoImportProducts;
