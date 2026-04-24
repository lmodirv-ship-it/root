import { useState, useEffect } from "react";
import { MapContainer, TileLayer, Marker, Popup, Circle } from "react-leaflet";
import L from "leaflet";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Truck, MapPin } from "lucide-react";
import "leaflet/dist/leaflet.css";

// Fix default marker icon issue in leaflet + bundlers
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
});

const driverIcon = new L.Icon({
  iconUrl: "https://cdn-icons-png.flaticon.com/512/3097/3097180.png",
  iconSize: [36, 36],
  iconAnchor: [18, 36],
  popupAnchor: [0, -36],
});

const orderIcon = new L.Icon({
  iconUrl: "https://cdn-icons-png.flaticon.com/512/684/684908.png",
  iconSize: [28, 28],
  iconAnchor: [14, 28],
  popupAnchor: [0, -28],
});

// Predefined city coords for delivery zones (Iraq-focused)
const cityCoords: Record<string, [number, number]> = {
  "بغداد": [33.3152, 44.3661],
  "البصرة": [30.5085, 47.7804],
  "أربيل": [36.1901, 44.0091],
  "الموصل": [36.3566, 43.1594],
  "كربلاء": [32.6160, 44.0249],
  "النجف": [32.0003, 44.3354],
  "الحلة": [32.4814, 44.4341],
  "السليمانية": [35.5613, 45.4306],
  "كركوك": [35.4681, 44.3922],
  "الناصرية": [31.0439, 46.2576],
  "الديوانية": [31.9926, 44.9247],
  "الكوت": [32.4909, 45.8311],
};

interface Driver {
  id: string;
  user_id: string;
  vehicle_type: string;
  vehicle_plate: string | null;
  city: string | null;
  is_available: boolean;
  latitude: number | null;
  longitude: number | null;
  rating: number | null;
  total_deliveries: number;
  delivery_zones: string[] | null;
  phone: string | null;
  profile_name?: string;
}

interface ActiveOrder {
  id: string;
  order_number: string;
  shipping_city: string | null;
  shipping_address: string | null;
  status: string;
  latitude?: number;
  longitude?: number;
}

interface LiveDriverMapProps {
  showOrders?: boolean;
  driverOnly?: string; // user_id to show only one driver
}

const vehicleAr: Record<string, string> = {
  car: "سيارة",
  motorcycle: "دراجة نارية",
  bicycle: "دراجة هوائية",
  van: "فان",
};

const LiveDriverMap = ({ showOrders = false, driverOnly }: LiveDriverMapProps) => {
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [zones, setZones] = useState<any[]>([]);
  const [orders, setOrders] = useState<ActiveOrder[]>([]);

  const fetchDrivers = async () => {
    let query = supabase.from("driver_profiles").select("*");
    if (driverOnly) {
      query = query.eq("user_id", driverOnly);
    }
    const { data } = await query;
    if (data) {
      // Fetch profile names
      const userIds = data.map((d: any) => d.user_id);
      const { data: profiles } = await supabase
        .from("profiles")
        .select("user_id, full_name")
        .in("user_id", userIds);

      const nameMap: Record<string, string> = {};
      profiles?.forEach((p) => {
        nameMap[p.user_id] = p.full_name;
      });

      setDrivers(
        data.map((d: any) => ({
          ...d,
          profile_name: nameMap[d.user_id] || "سائق",
        }))
      );
    }
  };

  const fetchZones = async () => {
    const { data } = await supabase.from("delivery_zones").select("*").eq("is_active", true);
    setZones(data || []);
  };

  const fetchActiveOrders = async () => {
    if (!showOrders) return;
    const { data } = await supabase
      .from("orders")
      .select("id, order_number, shipping_city, shipping_address, status")
      .in("status", ["out_for_delivery", "shipped"]);
    
    // Map orders to approximate coords based on city
    const mapped = (data || []).map((o) => {
      const coords = o.shipping_city ? cityCoords[o.shipping_city] : null;
      return {
        ...o,
        latitude: coords ? coords[0] + (Math.random() - 0.5) * 0.02 : null,
        longitude: coords ? coords[1] + (Math.random() - 0.5) * 0.02 : null,
      };
    });
    setOrders(mapped.filter((o) => o.latitude && o.longitude) as ActiveOrder[]);
  };

  useEffect(() => {
    fetchDrivers();
    fetchZones();
    fetchActiveOrders();

    // Realtime subscription for driver location updates
    const channel = supabase
      .channel("driver-locations")
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "driver_profiles" },
        () => {
          fetchDrivers();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [driverOnly]);

  const driversWithLocation = drivers.filter((d) => d.latitude && d.longitude);
  const driversWithCity = drivers.filter(
    (d) => !d.latitude && d.city && cityCoords[d.city]
  );

  // Calculate center
  const allLats = [
    ...driversWithLocation.map((d) => d.latitude!),
    ...driversWithCity.map((d) => cityCoords[d.city!][0]),
  ];
  const allLngs = [
    ...driversWithLocation.map((d) => d.longitude!),
    ...driversWithCity.map((d) => cityCoords[d.city!][1]),
  ];
  const center: [number, number] =
    allLats.length > 0
      ? [allLats.reduce((a, b) => a + b, 0) / allLats.length, allLngs.reduce((a, b) => a + b, 0) / allLngs.length]
      : [33.3152, 44.3661]; // Baghdad default

  return (
    <div className="rounded-xl border border-border overflow-hidden bg-card">
      <div className="flex items-center gap-2 p-3 border-b border-border bg-muted/30">
        <MapPin className="h-4 w-4 text-primary" />
        <span className="text-sm font-medium text-foreground">خريطة التتبع المباشر</span>
        <Badge variant="secondary" className="text-xs mr-auto">
          {drivers.filter((d) => d.is_available).length} متاح
        </Badge>
        <Badge variant="outline" className="text-xs">
          {drivers.length} سائق
        </Badge>
      </div>
      <MapContainer
        center={center}
        zoom={7}
        style={{ height: "450px", width: "100%" }}
        scrollWheelZoom={true}
      >
        {/* Clean street map - commercial/logistics style */}
        <TileLayer
          attribution='&copy; <a href="https://carto.com/">CARTO</a> &copy; OpenStreetMap'
          url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
          maxZoom={19}
        />

        {/* Delivery zone circles */}
        {zones.map((zone) => {
          const coords = cityCoords[zone.city];
          if (!coords) return null;
          return (
            <Circle
              key={zone.id}
              center={coords}
              radius={15000}
              pathOptions={{
                color: "hsl(var(--primary))",
                fillColor: "hsl(var(--primary))",
                fillOpacity: 0.1,
                weight: 1,
              }}
            >
              <Popup>
                <div className="text-right" dir="rtl">
                  <strong>{zone.name}</strong>
                  <br />
                  <span className="text-xs">{zone.city} — رسوم: ${zone.delivery_fee}</span>
                </div>
              </Popup>
            </Circle>
          );
        })}

        {/* Drivers with exact location */}
        {driversWithLocation.map((driver) => (
          <Marker key={driver.id} position={[driver.latitude!, driver.longitude!]} icon={driverIcon}>
            <Popup>
              <div className="text-right min-w-[160px]" dir="rtl">
                <p className="font-bold text-sm">{driver.profile_name}</p>
                <p className="text-xs text-gray-600">
                  {vehicleAr[driver.vehicle_type] || driver.vehicle_type}
                  {driver.vehicle_plate && ` — ${driver.vehicle_plate}`}
                </p>
                <p className="text-xs mt-1">
                  {driver.is_available ? "🟢 متاح" : "🔴 غير متاح"}
                </p>
                <p className="text-xs">⭐ {Number(driver.rating || 0).toFixed(1)} — {driver.total_deliveries} توصيلة</p>
                {driver.phone && <p className="text-xs">📞 {driver.phone}</p>}
              </div>
            </Popup>
          </Marker>
        ))}

        {/* Drivers with city-level approximate location */}
        {driversWithCity.map((driver) => {
          const coords = cityCoords[driver.city!];
          const jitter: [number, number] = [
            coords[0] + (Math.random() - 0.5) * 0.01,
            coords[1] + (Math.random() - 0.5) * 0.01,
          ];
          return (
            <Marker key={driver.id} position={jitter} icon={driverIcon}>
              <Popup>
                <div className="text-right min-w-[160px]" dir="rtl">
                  <p className="font-bold text-sm">{driver.profile_name}</p>
                  <p className="text-xs text-gray-600">
                    {vehicleAr[driver.vehicle_type] || driver.vehicle_type}
                    {driver.vehicle_plate && ` — ${driver.vehicle_plate}`}
                  </p>
                  <p className="text-xs mt-1">
                    {driver.is_available ? "🟢 متاح" : "🔴 غير متاح"} — 📍 {driver.city}
                  </p>
                  <p className="text-xs">⭐ {Number(driver.rating || 0).toFixed(1)} — {driver.total_deliveries} توصيلة</p>
                </div>
              </Popup>
            </Marker>
          );
        })}

        {/* Active orders */}
        {orders.map((order) => (
          <Marker key={order.id} position={[order.latitude!, order.longitude!]} icon={orderIcon}>
            <Popup>
              <div className="text-right" dir="rtl">
                <p className="font-bold text-xs text-blue-600">{order.order_number}</p>
                <p className="text-xs">{order.shipping_address}</p>
                <p className="text-xs">{order.shipping_city}</p>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
};

export default LiveDriverMap;
