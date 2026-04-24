import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Truck, User, Phone, MapPin, Car } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";

const DriverRegister = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    password: "",
    phone: "",
    city: "",
    vehicleType: "car",
    vehiclePlate: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: form.email,
        password: form.password,
        options: { data: { full_name: form.fullName } },
      });
      if (authError) throw authError;
      if (!authData.user) throw new Error("Registration failed");

      // Add driver role
      await supabase.from("user_roles").insert({ user_id: authData.user.id, role: "driver" as any });

      // Create driver profile
      await supabase.from("driver_profiles" as any).insert({
        user_id: authData.user.id,
        phone: form.phone,
        city: form.city,
        vehicle_type: form.vehicleType,
        vehicle_plate: form.vehiclePlate,
        delivery_zones: [form.city],
      });

      // Update profile phone
      await supabase.from("profiles").update({ phone: form.phone, city: form.city }).eq("user_id", authData.user.id);

      toast({ title: "تم التسجيل بنجاح!", description: "يرجى تأكيد بريدك الإلكتروني ثم تسجيل الدخول" });
      navigate("/login");
    } catch (err: any) {
      toast({ title: "خطأ", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-background" dir="rtl">
      <Navbar />
      <div className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10">
              <Truck className="h-8 w-8 text-primary" />
            </div>
            <h1 className="text-2xl font-display font-bold text-foreground">تسجيل كسائق توصيل</h1>
            <p className="text-muted-foreground mt-1">انضم لفريق شركاء التوصيل</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-border bg-card p-6">
            <div className="space-y-2">
              <Label>الاسم الكامل</Label>
              <div className="relative">
                <User className="absolute right-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input className="pr-10" placeholder="أدخل اسمك" value={form.fullName} onChange={e => setForm(f => ({ ...f, fullName: e.target.value }))} required />
              </div>
            </div>
            <div className="space-y-2">
              <Label>البريد الإلكتروني</Label>
              <Input type="email" placeholder="email@example.com" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} required />
            </div>
            <div className="space-y-2">
              <Label>كلمة المرور</Label>
              <Input type="password" placeholder="••••••••" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} required minLength={6} />
            </div>
            <div className="space-y-2">
              <Label>رقم الهاتف</Label>
              <div className="relative">
                <Phone className="absolute right-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input className="pr-10" placeholder="05xxxxxxxx" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} required />
              </div>
            </div>
            <div className="space-y-2">
              <Label>المدينة</Label>
              <div className="relative">
                <MapPin className="absolute right-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input className="pr-10" placeholder="مدينتك" value={form.city} onChange={e => setForm(f => ({ ...f, city: e.target.value }))} required />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>نوع المركبة</Label>
                <Select value={form.vehicleType} onValueChange={v => setForm(f => ({ ...f, vehicleType: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="car">سيارة</SelectItem>
                    <SelectItem value="motorcycle">دراجة نارية</SelectItem>
                    <SelectItem value="bicycle">دراجة هوائية</SelectItem>
                    <SelectItem value="van">فان</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>لوحة المركبة</Label>
                <div className="relative">
                  <Car className="absolute right-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input className="pr-10" placeholder="ABC 1234" value={form.vehiclePlate} onChange={e => setForm(f => ({ ...f, vehiclePlate: e.target.value }))} />
                </div>
              </div>
            </div>
            <Button type="submit" className="w-full gradient-blue text-primary-foreground" disabled={loading}>
              {loading ? "جاري التسجيل..." : "تسجيل كسائق"}
            </Button>
          </form>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default DriverRegister;
