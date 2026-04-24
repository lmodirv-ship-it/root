import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, TrendingUp, Calendar, Eye } from "lucide-react";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid } from "recharts";

interface DayStats {
  visit_date: string;
  visit_count: number;
}

const VisitorStats = () => {
  const [stats, setStats] = useState<DayStats[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      const [{ data: dailyData }, { data: totalData }] = await Promise.all([
        supabase.rpc("get_visitor_stats", { days_back: 30 }),
        supabase.rpc("get_visitor_count"),
      ]);
      if (dailyData) setStats(dailyData as DayStats[]);
      if (typeof totalData === "number") setTotal(totalData);
      setLoading(false);
    };
    fetchStats();
  }, []);

  const todayCount = stats.find(
    (s) => s.visit_date === new Date().toISOString().split("T")[0]
  )?.visit_count ?? 0;

  const weekCount = stats
    .filter((s) => {
      const d = new Date(s.visit_date);
      const now = new Date();
      const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      return d >= weekAgo;
    })
    .reduce((sum, s) => sum + Number(s.visit_count), 0);

  const monthCount = stats.reduce((sum, s) => sum + Number(s.visit_count), 0);

  const chartData = [...stats].reverse().map((s) => ({
    date: new Date(s.visit_date).toLocaleDateString("ar-MA", { day: "numeric", month: "short" }),
    visitors: Number(s.visit_count),
  }));

  const chartConfig = {
    visitors: { label: "زوار", color: "hsl(var(--primary))" },
  };

  if (loading) return <div className="text-center py-8 text-muted-foreground">جاري التحميل...</div>;

  return (
    <div className="space-y-6" dir="rtl">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "اليوم", value: todayCount, icon: Eye, color: "text-primary" },
          { label: "هذا الأسبوع", value: weekCount, icon: TrendingUp, color: "text-accent" },
          { label: "هذا الشهر", value: monthCount, icon: Calendar, color: "text-destructive" },
          { label: "الإجمالي", value: total, icon: Users, color: "text-primary" },
        ].map((item) => (
          <Card key={item.label}>
            <CardContent className="p-4 flex items-center gap-3">
              <div className={`h-10 w-10 rounded-full bg-secondary flex items-center justify-center ${item.color}`}>
                <item.icon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">{item.label}</p>
                <p className="text-xl font-bold text-foreground">{item.value.toLocaleString("ar-MA")}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-display">الزوار خلال آخر 30 يوم</CardTitle>
        </CardHeader>
        <CardContent>
          {chartData.length > 0 ? (
            <ChartContainer config={chartConfig} className="h-[300px] w-full">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="date" fontSize={10} tickLine={false} />
                <YAxis fontSize={10} tickLine={false} allowDecimals={false} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar dataKey="visitors" fill="var(--color-visitors)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ChartContainer>
          ) : (
            <p className="text-center text-muted-foreground py-8">لا توجد بيانات بعد</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default VisitorStats;
