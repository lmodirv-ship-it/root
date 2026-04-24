import { useState, useEffect } from "react";
import { Truck, UserCheck, MapPin, Star, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";

interface DriverAssignmentProps {
  orderId: string;
  orderCity?: string;
  currentDriverId?: string | null;
  onAssigned?: () => void;
}

const DriverAssignment = ({ orderId, orderCity, currentDriverId, onAssigned }: DriverAssignmentProps) => {
  const [drivers, setDrivers] = useState<any[]>([]);
  const [selectedDriver, setSelectedDriver] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (open) fetchDrivers();
  }, [open]);

  const fetchDrivers = async () => {
    const { data } = await supabase
      .from("driver_profiles" as any)
      .select("*, profiles!driver_profiles_user_id_fkey(full_name)")
      .eq("is_available", true);
    
    // Also get profiles separately if join fails
    if (data) {
      const enriched = await Promise.all(
        (data as any[]).map(async (d: any) => {
          if (!d.profiles) {
            const { data: prof } = await supabase.from("profiles").select("full_name").eq("user_id", d.user_id).single();
            return { ...d, profile_name: prof?.full_name || "سائق" };
          }
          return { ...d, profile_name: d.profiles?.full_name || "سائق" };
        })
      );
      setDrivers(enriched);
    }
  };

  const assignDriver = async () => {
    if (!selectedDriver) return;
    setLoading(true);
    const { error } = await supabase
      .from("orders")
      .update({ driver_id: selectedDriver, status: "shipped" })
      .eq("id", orderId);

    if (error) {
      toast({ title: "خطأ في تعيين السائق", variant: "destructive" });
    } else {
      // Notify driver
      await supabase.from("notifications").insert({
        user_id: selectedDriver,
        title: "طلب توصيل جديد",
        message: "تم تعيينك لتوصيل طلب جديد",
        type: "delivery_assignment",
        link: "/driver/dashboard",
      });
      toast({ title: "تم تعيين السائق بنجاح" });
      setOpen(false);
      onAssigned?.();
    }
    setLoading(false);
  };

  const cityDrivers = orderCity
    ? drivers.filter(d => d.city === orderCity || (d.delivery_zones as string[])?.includes(orderCity))
    : drivers;
  const otherDrivers = orderCity
    ? drivers.filter(d => d.city !== orderCity && !(d.delivery_zones as string[])?.includes(orderCity))
    : [];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant={currentDriverId ? "outline" : "default"} className="gap-1">
          <Truck className="h-3.5 w-3.5" />
          {currentDriverId ? "تغيير السائق" : "تعيين سائق"}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserCheck className="h-5 w-5 text-primary" />تعيين سائق للطلب
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          {orderCity && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <MapPin className="h-4 w-4" />منطقة التوصيل: <Badge variant="secondary">{orderCity}</Badge>
            </div>
          )}

          {cityDrivers.length > 0 && (
            <div>
              <p className="text-xs font-medium text-muted-foreground mb-2">سائقون في المنطقة</p>
              <div className="space-y-2">
                {cityDrivers.map(d => (
                  <button
                    key={d.user_id}
                    onClick={() => setSelectedDriver(d.user_id)}
                    className={`w-full flex items-center justify-between rounded-lg border p-3 text-sm transition-colors ${
                      selectedDriver === d.user_id ? "border-primary bg-primary/5" : "border-border hover:bg-muted/50"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {selectedDriver === d.user_id && <CheckCircle className="h-4 w-4 text-primary" />}
                      <span className="font-medium text-foreground">{d.profile_name}</span>
                      <Badge variant="outline" className="text-xs">{d.vehicle_type === "car" ? "سيارة" : d.vehicle_type === "motorcycle" ? "دراجة" : d.vehicle_type}</Badge>
                    </div>
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <Star className="h-3 w-3" />{Number(d.rating).toFixed(1)}
                      <span className="text-xs mr-1">({d.total_deliveries} توصيل)</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {otherDrivers.length > 0 && (
            <div>
              <p className="text-xs font-medium text-muted-foreground mb-2">سائقون آخرون</p>
              <div className="space-y-2">
                {otherDrivers.map(d => (
                  <button
                    key={d.user_id}
                    onClick={() => setSelectedDriver(d.user_id)}
                    className={`w-full flex items-center justify-between rounded-lg border p-3 text-sm transition-colors opacity-70 ${
                      selectedDriver === d.user_id ? "border-primary bg-primary/5 opacity-100" : "border-border hover:bg-muted/50"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {selectedDriver === d.user_id && <CheckCircle className="h-4 w-4 text-primary" />}
                      <span className="font-medium text-foreground">{d.profile_name}</span>
                      <Badge variant="outline" className="text-xs">{d.city}</Badge>
                    </div>
                    <span className="text-xs text-muted-foreground">{d.total_deliveries} توصيل</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {drivers.length === 0 && (
            <p className="text-center text-sm text-muted-foreground py-4">لا يوجد سائقون متاحون حالياً</p>
          )}

          <Button onClick={assignDriver} disabled={!selectedDriver || loading} className="w-full">
            {loading ? "جاري التعيين..." : "تأكيد التعيين"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default DriverAssignment;
