import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const startTime = Date.now();
  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const apiKey = Deno.env.get("GEMINI_API_KEY")!;
  const supabase = createClient(supabaseUrl, serviceKey);

  try {
    await supabase.from("agent_logs").insert({
      agent_name: "analytics-agent",
      action: "trend_analysis",
      status: "running",
    });

    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const fourteenDaysAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000).toISOString();

    // Get this week's data
    const [
      { data: thisWeekOrders },
      { data: lastWeekOrders },
      { data: thisWeekVisitors },
      { data: topProducts },
      { data: topStores },
      { data: pendingTasks },
    ] = await Promise.all([
      supabase.from("orders").select("id, total, status, created_at").gte("created_at", sevenDaysAgo),
      supabase.from("orders").select("id, total, status, created_at").gte("created_at", fourteenDaysAgo).lt("created_at", sevenDaysAgo),
      supabase.rpc("get_visitor_stats", { days_back: 7 }),
      supabase.from("order_items").select("product_id, quantity, products(name)").limit(100),
      supabase.from("orders").select("store_id, total, stores(name)").gte("created_at", sevenDaysAgo),
      supabase.from("agent_tasks").select("*").eq("to_agent", "analytics-agent").eq("status", "pending"),
    ]);

    // Calculate trends
    const thisWeekRevenue = thisWeekOrders?.reduce((s, o) => s + Number(o.total), 0) || 0;
    const lastWeekRevenue = lastWeekOrders?.reduce((s, o) => s + Number(o.total), 0) || 0;
    const revenueGrowth = lastWeekRevenue > 0 ? ((thisWeekRevenue - lastWeekRevenue) / lastWeekRevenue * 100).toFixed(1) : "N/A";

    const thisWeekOrderCount = thisWeekOrders?.length || 0;
    const lastWeekOrderCount = lastWeekOrders?.length || 0;
    const orderGrowth = lastWeekOrderCount > 0 ? ((thisWeekOrderCount - lastWeekOrderCount) / lastWeekOrderCount * 100).toFixed(1) : "N/A";

    const totalVisitors = thisWeekVisitors?.reduce((s: number, v: any) => s + Number(v.visit_count), 0) || 0;

    // Aggregate top products
    const productSales: Record<string, { name: string; qty: number }> = {};
    topProducts?.forEach((item: any) => {
      const name = item.products?.name || "Unknown";
      if (!productSales[item.product_id]) productSales[item.product_id] = { name, qty: 0 };
      productSales[item.product_id].qty += item.quantity;
    });
    const topProductsList = Object.values(productSales).sort((a, b) => b.qty - a.qty).slice(0, 5);

    // Aggregate top stores
    const storeSales: Record<string, { name: string; revenue: number }> = {};
    topStores?.forEach((o: any) => {
      if (!o.store_id) return;
      const name = o.stores?.name || "Unknown";
      if (!storeSales[o.store_id]) storeSales[o.store_id] = { name, revenue: 0 };
      storeSales[o.store_id].revenue += Number(o.total);
    });
    const topStoresList = Object.values(storeSales).sort((a, b) => b.revenue - a.revenue).slice(0, 5);

    // Status breakdown
    const statusBreakdown: Record<string, number> = {};
    thisWeekOrders?.forEach((o) => {
      statusBreakdown[o.status] = (statusBreakdown[o.status] || 0) + 1;
    });

    // Process pending tasks from other agents
    for (const task of pendingTasks || []) {
      await supabase.from("agent_tasks").update({ status: "completed", completed_at: now.toISOString() }).eq("id", task.id);
    }

    // Use AI to generate insights
    const analyticsData = {
      thisWeekRevenue,
      lastWeekRevenue,
      revenueGrowth,
      thisWeekOrderCount,
      orderGrowth,
      totalVisitors,
      topProducts: topProductsList,
      topStores: topStoresList,
      statusBreakdown,
      pendingTasksFromAgents: pendingTasks?.length || 0,
    };

    let aiInsights = "";
    try {
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: `أنت وكيل تحليلات أعمال. حلّل البيانات وقدّم 3-5 رؤى تجارية مختصرة بالعربية مع توصيات عملية للنمو العالمي.\n\n${JSON.stringify(analyticsData)}` }] }],
          }),
        }
      );
      if (resp.ok) {
        const data = await resp.json();
        aiInsights = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
      }
    } catch {}

    const result = {
      ...analyticsData,
      ai_insights: aiInsights,
    };

    await supabase.from("agent_logs").insert({
      agent_name: "analytics-agent",
      action: "trend_analysis",
      status: "completed",
      result,
      duration_ms: Date.now() - startTime,
    });

    return new Response(JSON.stringify({ success: true, ...result }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    await supabase.from("agent_logs").insert({
      agent_name: "analytics-agent",
      action: "trend_analysis",
      status: "failed",
      error_message: error.message,
      duration_ms: Date.now() - startTime,
    });
    return new Response(JSON.stringify({ success: false, error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
