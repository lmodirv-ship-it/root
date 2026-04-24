import { useState, useEffect, useCallback } from "react";
import { Truck, Package, CheckCircle, MapPin, Clock, Star, Phone, Navigation, ToggleLeft, ToggleRight, Locate } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import LiveDriverMap from "@/components/LiveDriverMap";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";

const DriverDashboard = () => {
  const { user, isDriver } = useAuth();
  const navigate = useNavigate();
  const [orders, setOrders] = useState<any[]>([]);
  const [filter, setFilter] = useState<string>("all");
  const [driverProfile, setDriverProfile] = useState<any>(null);
  const [sharingLocation, setSharingLocation] = useState(false);

  useEffect(() => {
    if (!user) { navigate("/driver/login"); return; }
    fetchOrders();
    fetchDriverProfile();
  }, [user]);

  const fetchDriverProfile = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("driver_profiles" as any)
      .select("*")
      .eq("user_id", user.id)
      .single();
    setDriverProfile(data);
  };

  const toggleAvailability = async () => {
    if (!user || !driverProfile) return;
    const newStatus = !driverProfile.is_available;
    await supabase
      .from("driver_profiles" as any)
      .update({ is_available: newStatus })
      .eq("user_id", user.id);
    setDriverProfile({ ...driverProfile, is_available: newStatus });
    toast({ title: newStatus ? "أنت متاح الآن للتوصيل" : "تم إيقاف الاستقبال" });
  };

  const shareLocation = useCallback(() => {
    if (!user || !navigator.geolocation) {
      toast({ title: "المتصفح لا يدعم تحديد الموقع", variant: "destructive" });
      return;
    }
    setSharingLocation(true);
    const watchId = navigator.geolocation.watchPosition(
      async (pos) => {
        await supabase
          .from("driver_profiles" as any)
          .update({
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            location_updated_at: new Date().toISOString(),
          })
          .eq("user_id", user.id);
      },
      (err) => {
        toast({ title: "خطأ في تحديد الموقع", variant: "destructive" });
        setSharingLocation(false);
      },
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 15000 }
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, [user]);

  const fetchOrders = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("orders")
      .select("*")
      .eq("driver_id", user.id)
      .order("created_at", { ascending: false });
    setOrders(data || []);
  };

  const updateOrderStatus = async (orderId: string, newStatus: string) => {
    const { error } = await supabase
      .from("orders")
      .update({ status: newStatus })
      .eq("id", orderId);
    if (error) toast({ title: "خطأ", variant: "destructive" });
    else {
      toast({ title: `تم تحديث الحالة إلى: ${statusAr[newStatus] || newStatus}` });

      // Update delivery count on delivered
      if (newStatus === "delivered" && driverProfile) {
        await supabase
          .from("driver_profiles" as any)
          .update({ total_deliveries: (driverProfile.total_deliveries || 0) + 1 })
          .eq("user_id", user!.id);
        fetchDriverProfile();
      }

      // Add fulfillment record
      await supabase.from("order_fulfillment").insert({
        order_id: orderId,
        stage: newStatus === "out_for_delivery" ? "in_delivery" : "delivered",
        handled_by: user!.id,
        notes: `تحديث بواسطة السائق`,
      });

      fetchOrders();
    }
  };

  const filtered = filter === "all" ? orders : orders.filter(o => o.status === filter);

  const statusActions: Record<string, { next: string; label: string }> = {
    shipped: { next: "out_for_delivery", label: "بدء التوصيل" },
    out_for_delivery: { next: "delivered", label: "تم التسليم" },
  };

  const statusAr: Record<string, string> = {
    shipped: "تم الشحن",
    out_for_delivery: "جاري التوصيل",
    delivered: "تم التسليم",
    pending: "قيد الانتظار",
    processing: "قيد المعالجة",
  };

  const vehicleAr: Record<string, string> = {
    car: "سيارة",
    motorcycle: "دراجة نارية",
    bicycle: "دراجة هوائية",
    van: "فان",
  };

  const todayDeliveries = orders.filter(o => {
    const d = new Date(o.created_at);
    const today = new Date();
    return d.toDateString() === today.toDateString() && o.status === "delivered";
  }).length;

  return (
    <div className="flex min-h-screen flex-col bg-background" dir="rtl">
      <Navbar />
      <div className="flex-1 container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-display font-bold text-foreground flex items-center gap-2">
              <Truck className="h-6 w-6 text-primary" />لوحة السائق
            </h1>
            <p className="text-muted-foreground">إدارة عمليات التوصيل الخاصة بك</p>
          </div>
          {driverProfile && (
            <div className="flex gap-2">
              <Button
                variant={sharingLocation ? "default" : "outline"}
                onClick={shareLocation}
                className="gap-2"
                disabled={sharingLocation}
              >
                <Locate className="h-4 w-4" />
                {sharingLocation ? "الموقع مُشارَك" : "مشاركة الموقع"}
              </Button>
              <Button
                variant={driverProfile.is_available ? "default" : "outline"}
                onClick={toggleAvailability}
                className="gap-2"
              >
                {driverProfile.is_available ? <ToggleRight className="h-4 w-4" /> : <ToggleLeft className="h-4 w-4" />}
                {driverProfile.is_available ? "متاح" : "غير متاح"}
              </Button>
            </div>
          )}
        </div>

        {/* Driver Profile Card */}
        {driverProfile && (
          <div className="rounded-2xl border border-border bg-card p-4 mb-6">
            <div className="flex flex-wrap items-center gap-6">
              <div className="flex items-center gap-2">
                <Truck className="h-5 w-5 text-muted-foreground" />
                <span className="text-sm text-foreground">{vehicleAr[driverProfile.vehicle_type] || driverProfile.vehicle_type}</span>
                {driverProfile.vehicle_plate && <Badge variant="outline">{driverProfile.vehicle_plate}</Badge>}
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="h-5 w-5 text-muted-foreground" />
                <span className="text-sm text-foreground">{driverProfile.city || "—"}</span>
              </div>
              <div className="flex items-center gap-2">
                <Star className="h-5 w-5 text-accent" />
                <span className="text-sm text-foreground">{Number(driverProfile.rating).toFixed(1)}</span>
              </div>
              <div className="flex items-center gap-2">
                <Package className="h-5 w-5 text-muted-foreground" />
                <span className="text-sm text-foreground">{driverProfile.total_deliveries} توصيلة</span>
              </div>
              {driverProfile.delivery_zones?.length > 0 && (
                <div className="flex items-center gap-2 flex-wrap">
                  <Navigation className="h-4 w-4 text-muted-foreground" />
                  {(driverProfile.delivery_zones as string[]).map((z: string) => (
                    <Badge key={z} variant="secondary" className="text-xs">{z}</Badge>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Stats */}
        <div className="grid gap-4 sm:grid-cols-4 mb-6">
          {[
            { label: "الكل", value: "all", count: orders.length },
            { label: "تم الشحن", value: "shipped", count: orders.filter(o => o.status === "shipped").length },
            { label: "جاري التوصيل", value: "out_for_delivery", count: orders.filter(o => o.status === "out_for_delivery").length },
            { label: "تم التسليم", value: "delivered", count: orders.filter(o => o.status === "delivered").length },
          ].map(f => (
            <button key={f.value} onClick={() => setFilter(f.value)} className={`rounded-xl border p-4 text-center transition-colors ${filter === f.value ? "border-primary bg-primary/10" : "border-border bg-card"}`}>
              <p className="text-2xl font-bold font-display text-foreground">{f.count}</p>
              <p className="text-xs text-muted-foreground">{f.label}</p>
            </button>
          ))}
        </div>

        {/* Today summary */}
        <div className="rounded-xl border border-border bg-card p-4 mb-6 flex items-center gap-3">
          <Clock className="h-5 w-5 text-primary" />
          <span className="text-sm text-foreground">توصيلات اليوم: <strong>{todayDeliveries}</strong></span>
        </div>

        {/* Map */}
        {user && (
          <div className="mb-6">
            <LiveDriverMap driverOnly={user.id} />
          </div>
        )}

        {/* Orders */}
        <div className="space-y-4">
          {filtered.length === 0 ? (
            <div className="rounded-xl border border-border bg-card p-8 text-center text-muted-foreground">
              <Package className="mx-auto h-12 w-12 mb-3" />
              <p>لا توجد طلبات</p>
            </div>
          ) : (
            filtered.map(order => (
              <div key={order.id} className="rounded-xl border border-border bg-card p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div>
                    <span className="font-mono text-primary text-sm">{order.order_number}</span>
                    <p className="text-xs text-muted-foreground">{new Date(order.created_at).toLocaleDateString("ar")}</p>
                  </div>
                  <Badge className="bg-primary/10 text-primary border-0">{statusAr[order.status] || order.status}</Badge>
                </div>
                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-2"><MapPin className="h-4 w-4 text-muted-foreground" /><span className="text-foreground">{order.shipping_address || "—"}, {order.shipping_city || ""}</span></div>
                  {order.shipping_phone && (
                    <div className="flex items-center gap-2"><Phone className="h-4 w-4 text-muted-foreground" /><span className="text-foreground">{order.shipping_phone}</span></div>
                  )}
                  <div className="flex items-center gap-2"><Package className="h-4 w-4 text-muted-foreground" /><span className="text-foreground">${Number(order.total).toFixed(2)}</span></div>
                </div>
                {statusActions[order.status] && (
                  <Button className="mt-3 gradient-blue text-primary-foreground" size="sm" onClick={() => updateOrderStatus(order.id, statusActions[order.status].next)}>
                    <CheckCircle className="h-4 w-4 ml-1" />{statusActions[order.status].label}
                  </Button>
                )}
              </div>
            ))
          )}
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default DriverDashboard;
