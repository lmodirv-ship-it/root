import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Wrench, MapPin, Star, Phone, Calendar, Send } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "@/hooks/use-toast";

const priceTypeAr: Record<string, string> = {
  fixed: "سعر ثابت", hourly: "بالساعة", negotiable: "قابل للتفاوض"
};

const ServiceDetail = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [service, setService] = useState<any>(null);
  const [provider, setProvider] = useState<any>(null);
  const [requestForm, setRequestForm] = useState({ description: "", address: "", phone: "", scheduledDate: "" });
  const [submitting, setSubmitting] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);

  useEffect(() => {
    if (!id) return;
    const fetch = async () => {
      const { data } = await supabase.from("services" as any).select("*, business_categories(name_ar, icon)").eq("id", id).single() as { data: any };
      setService(data);
      if (data?.provider_id) {
        const { data: prof } = await supabase.from("profiles").select("*").eq("user_id", data.provider_id).single();
        setProvider(prof);
      }
    };
    fetch();
  }, [id]);

  const handleRequestService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) { navigate("/login"); return; }
    setSubmitting(true);

    const { error } = await supabase.from("service_requests" as any).insert({
      service_id: id,
      customer_id: user.id,
      provider_id: service.provider_id,
      description: requestForm.description,
      address: requestForm.address,
      phone: requestForm.phone,
      scheduled_date: requestForm.scheduledDate || null,
    });

    setSubmitting(false);
    if (error) {
      toast({ title: "خطأ", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "تم إرسال طلب الخدمة بنجاح!" });
      setDialogOpen(false);
      setRequestForm({ description: "", address: "", phone: "", scheduledDate: "" });
    }
  };

  if (!service) return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar />
      <div className="flex-1 flex items-center justify-center">
        <div className="h-8 w-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar />
      <div className="container py-8 max-w-3xl" dir="rtl">
        <div className="rounded-xl border border-border bg-card p-6 shadow-lg">
          <div className="flex items-center gap-3 mb-4">
            <span className="text-4xl">{service.business_categories?.icon || "🔧"}</span>
            <div>
              <h1 className="text-2xl font-display font-bold text-foreground">{service.title}</h1>
              <p className="text-sm text-muted-foreground">{service.business_categories?.name_ar}</p>
            </div>
          </div>

          {service.description && (
            <p className="text-muted-foreground mb-4">{service.description}</p>
          )}

          <div className="flex flex-wrap gap-3 mb-6">
            <Badge variant="secondary" className="text-sm">
              {service.price > 0 ? `$${service.price} - ` : ""}{priceTypeAr[service.price_type]}
            </Badge>
            {service.city && (
              <Badge variant="outline" className="text-sm">
                <MapPin className="h-3 w-3 ml-1" />{service.city}
              </Badge>
            )}
            {service.rating > 0 && (
              <Badge variant="outline" className="text-sm text-amber-600">
                <Star className="h-3 w-3 fill-amber-500 ml-1" />{service.rating}
              </Badge>
            )}
          </div>

          {provider && (
            <div className="rounded-lg bg-secondary/50 p-4 mb-6">
              <h3 className="text-sm font-semibold mb-2">مقدم الخدمة</h3>
              <p className="text-foreground font-medium">{provider.full_name}</p>
              {provider.city && <p className="text-sm text-muted-foreground flex items-center gap-1"><MapPin className="h-3 w-3" />{provider.city}</p>}
              {service.phone && <p className="text-sm text-muted-foreground flex items-center gap-1"><Phone className="h-3 w-3" />{service.phone}</p>}
            </div>
          )}

          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button className="w-full bg-accent text-accent-foreground text-lg h-12">
                <Send className="h-5 w-5 ml-2" /> اطلب هذه الخدمة
              </Button>
            </DialogTrigger>
            <DialogContent dir="rtl">
              <DialogHeader>
                <DialogTitle>طلب خدمة: {service.title}</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleRequestService} className="space-y-4">
                <div>
                  <Label>وصف ما تحتاجه</Label>
                  <Textarea placeholder="اشرح تفاصيل ما تحتاجه..." value={requestForm.description}
                    onChange={e => setRequestForm(p => ({ ...p, description: e.target.value }))} required rows={3} />
                </div>
                <div>
                  <Label>العنوان</Label>
                  <Input placeholder="عنوانك بالتفصيل" value={requestForm.address}
                    onChange={e => setRequestForm(p => ({ ...p, address: e.target.value }))} required />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>رقم الهاتف</Label>
                    <Input placeholder="+504..." value={requestForm.phone}
                      onChange={e => setRequestForm(p => ({ ...p, phone: e.target.value }))} required />
                  </div>
                  <div>
                    <Label>التاريخ المفضل</Label>
                    <Input type="datetime-local" value={requestForm.scheduledDate}
                      onChange={e => setRequestForm(p => ({ ...p, scheduledDate: e.target.value }))} />
                  </div>
                </div>
                <Button type="submit" className="w-full bg-accent text-accent-foreground" disabled={submitting}>
                  {submitting ? "جاري الإرسال..." : "إرسال الطلب"}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default ServiceDetail;
