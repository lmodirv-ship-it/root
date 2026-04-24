import { useState, useEffect } from "react";
import { Package, User, MapPin, Heart, Settings, LogOut, Clock, CheckCircle, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";

const statusIcon: Record<string, any> = {
  pending: Clock,
  processing: Clock,
  shipped: Truck,
  out_for_delivery: Truck,
  delivered: CheckCircle,
  cancelled: Package,
};

const statusLabel: Record<string, string> = {
  pending: "قيد الانتظار",
  processing: "قيد المعالجة",
  shipped: "تم الشحن",
  out_for_delivery: "جاري التوصيل",
  delivered: "تم التسليم",
  cancelled: "ملغي",
};

const UserDashboard = () => {
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("orders");
  const [orders, setOrders] = useState<any[]>([]);
  const [editProfile, setEditProfile] = useState({ full_name: "", phone: "", address: "", city: "" });

  useEffect(() => {
    if (!user) { navigate("/login"); return; }
    fetchOrders();
    if (profile) {
      setEditProfile({
        full_name: profile.full_name || "",
        phone: profile.phone || "",
        address: profile.address || "",
        city: profile.city || "",
      });
    }
  }, [user, profile]);

  const fetchOrders = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("orders")
      .select("*, order_items(*, products(name, image_url))")
      .eq("customer_id", user.id)
      .order("created_at", { ascending: false });
    setOrders(data || []);
  };

  const handleUpdateProfile = async () => {
    if (!user) return;
    const { error } = await supabase
      .from("profiles")
      .update(editProfile)
      .eq("user_id", user.id);
    if (error) toast({ title: "خطأ", description: error.message, variant: "destructive" });
    else toast({ title: "تم تحديث الملف الشخصي" });
  };

  const handleLogout = async () => {
    await signOut();
    navigate("/");
  };

  const tabs = [
    { id: "orders", label: "طلباتي", icon: Package },
    { id: "profile", label: "الملف الشخصي", icon: User },
    { id: "addresses", label: "العناوين", icon: MapPin },
    { id: "wishlist", label: "المفضلة", icon: Heart },
    { id: "settings", label: "الإعدادات", icon: Settings },
  ];

  if (!user) return null;

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar />
      <div className="flex-1 container mx-auto px-4 py-8">
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Sidebar */}
          <aside className="w-full lg:w-64 shrink-0">
            <div className="rounded-xl border border-border bg-card p-4 mb-4">
              <div className="flex items-center gap-3 mb-4">
                <div className="h-12 w-12 rounded-full gradient-blue flex items-center justify-center">
                  <User className="h-6 w-6 text-primary-foreground" />
                </div>
                <div>
                  <p className="font-display font-bold text-foreground">{profile?.full_name || "مستخدم"}</p>
                  <p className="text-xs text-muted-foreground">{user.email}</p>
                </div>
              </div>
              <nav className="space-y-1">
                {tabs.map(({ id, label, icon: Icon }) => (
                  <button key={id} onClick={() => setActiveTab(id)} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${activeTab === id ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-secondary"}`}>
                    <Icon className="h-4 w-4" />{label}
                  </button>
                ))}
                <button onClick={handleLogout} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-destructive hover:bg-destructive/10">
                  <LogOut className="h-4 w-4" />تسجيل الخروج
                </button>
              </nav>
            </div>
          </aside>

          {/* Content */}
          <main className="flex-1">
            {activeTab === "orders" && (
              <div className="space-y-4">
                <h2 className="text-xl font-display font-bold text-foreground">طلباتي ({orders.length})</h2>
                {orders.length === 0 ? (
                  <div className="rounded-xl border border-border bg-card p-8 text-center">
                    <Package className="mx-auto h-12 w-12 text-muted-foreground mb-3" />
                    <p className="text-muted-foreground">لا توجد طلبات بعد</p>
                    <Button className="mt-4 gradient-blue text-primary-foreground" onClick={() => navigate("/catalog")}>تصفح المنتجات</Button>
                  </div>
                ) : (
                  orders.map((order) => {
                    const SIcon = statusIcon[order.status] || Package;
                    return (
                      <div key={order.id} className="rounded-xl border border-border bg-card p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                          <div>
                            <span className="font-mono text-primary text-sm">{order.order_number}</span>
                            <p className="text-xs text-muted-foreground">{new Date(order.created_at).toLocaleDateString("ar")}</p>
                          </div>
                          <Badge className="flex items-center gap-1 bg-primary/10 text-primary border-0">
                            <SIcon className="h-3 w-3" />{statusLabel[order.status] || order.status}
                          </Badge>
                        </div>
                        <div className="space-y-2">
                          {order.order_items?.map((item: any) => (
                            <div key={item.id} className="flex items-center gap-3 text-sm">
                              {item.products?.image_url && <img src={item.products.image_url} alt="" className="h-10 w-10 rounded-lg object-cover" />}
                              <span className="text-foreground">{item.products?.name}</span>
                              <span className="text-muted-foreground">x{item.quantity}</span>
                              <span className="ml-auto font-semibold text-accent">${item.price}</span>
                            </div>
                          ))}
                        </div>
                        <div className="mt-3 pt-3 border-t border-border flex justify-between text-sm">
                          <span className="text-muted-foreground">المجموع</span>
                          <span className="font-bold text-foreground">${Number(order.total).toFixed(2)}</span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {activeTab === "profile" && (
              <div className="space-y-4">
                <h2 className="text-xl font-display font-bold text-foreground">الملف الشخصي</h2>
                <div className="rounded-xl border border-border bg-card p-6 max-w-lg space-y-4">
                  <div><Label>الاسم الكامل</Label><Input value={editProfile.full_name} onChange={e => setEditProfile({...editProfile, full_name: e.target.value})} /></div>
                  <div><Label>رقم الهاتف</Label><Input value={editProfile.phone} onChange={e => setEditProfile({...editProfile, phone: e.target.value})} /></div>
                  <div><Label>العنوان</Label><Input value={editProfile.address} onChange={e => setEditProfile({...editProfile, address: e.target.value})} /></div>
                  <div><Label>المدينة</Label><Input value={editProfile.city} onChange={e => setEditProfile({...editProfile, city: e.target.value})} /></div>
                  <Button className="gradient-blue text-primary-foreground" onClick={handleUpdateProfile}>حفظ التغييرات</Button>
                </div>
              </div>
            )}

            {activeTab === "addresses" && (
              <div className="space-y-4">
                <h2 className="text-xl font-display font-bold text-foreground">العناوين</h2>
                <div className="rounded-xl border border-border bg-card p-6">
                  <div className="flex items-center gap-3">
                    <MapPin className="h-5 w-5 text-primary" />
                    <div>
                      <p className="font-medium text-foreground">{editProfile.address || "لم يتم إضافة عنوان"}</p>
                      <p className="text-sm text-muted-foreground">{editProfile.city || ""}</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "wishlist" && (
              <div className="space-y-4">
                <h2 className="text-xl font-display font-bold text-foreground">المفضلة</h2>
                <div className="rounded-xl border border-border bg-card p-8 text-center">
                  <Heart className="mx-auto h-12 w-12 text-muted-foreground mb-3" />
                  <p className="text-muted-foreground">قائمة المفضلة فارغة</p>
                </div>
              </div>
            )}

            {activeTab === "settings" && (
              <div className="space-y-4">
                <h2 className="text-xl font-display font-bold text-foreground">الإعدادات</h2>
                <div className="rounded-xl border border-border bg-card p-6 max-w-lg space-y-4">
                  <div><Label>البريد الإلكتروني</Label><Input value={user.email || ""} disabled className="opacity-50" /></div>
                  <Button variant="destructive" onClick={handleLogout}>تسجيل الخروج</Button>
                </div>
              </div>
            )}
          </main>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default UserDashboard;
