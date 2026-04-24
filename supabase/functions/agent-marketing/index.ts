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
      agent_name: "marketing-agent",
      action: "marketing_analysis",
      status: "running",
    });

    // 1. Analyze top-selling products for marketing focus
    const { data: recentOrders } = await supabase
      .from("orders")
      .select("id, total, created_at, status")
      .gte("created_at", new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString());

    const { data: orderItems } = await supabase
      .from("order_items")
      .select("product_id, quantity, price, order_id");

    // 2. Customer segmentation data
    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, user_id, city, created_at");

    const { data: allOrders } = await supabase
      .from("orders")
      .select("customer_id, total, status")
      .eq("status", "delivered");

    // Build customer value map
    const customerSpend: Record<string, number> = {};
    allOrders?.forEach(o => {
      customerSpend[o.customer_id] = (customerSpend[o.customer_id] || 0) + Number(o.total);
    });

    const spendValues = Object.values(customerSpend);
    const avgSpend = spendValues.length ? spendValues.reduce((a, b) => a + b, 0) / spendValues.length : 0;
    const highValueCustomers = spendValues.filter(v => v > avgSpend * 2).length;
    const atRiskCustomers = spendValues.filter(v => v < avgSpend * 0.3).length;

    // 3. Product performance
    const productSales: Record<string, number> = {};
    orderItems?.forEach(item => {
      productSales[item.product_id] = (productSales[item.product_id] || 0) + item.quantity;
    });

    const { data: products } = await supabase
      .from("products")
      .select("id, name, price, on_sale, stock")
      .eq("status", "active");

    const topProducts = products
      ?.map(p => ({ name: p.name, sales: productSales[p.id] || 0, price: p.price }))
      .sort((a, b) => b.sales - a.sales)
      .slice(0, 5) || [];

    const lowStockProducts = products?.filter(p => (p.stock || 0) < 5 && (productSales[p.id] || 0) > 0).length || 0;
    const onSaleProducts = products?.filter(p => p.on_sale).length || 0;

    // 4. City distribution
    const cityMap: Record<string, number> = {};
    profiles?.forEach(p => {
      if (p.city) cityMap[p.city] = (cityMap[p.city] || 0) + 1;
    });
    const topCities = Object.entries(cityMap)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([city, count]) => ({ city, count }));

    // 5. AI Marketing Insights
    let ai_strategy = "";
    try {
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: `أنت خبير تسويق رقمي. قدم استراتيجية تسويقية مختصرة (5 نقاط) بناءً على البيانات. ركز على زيادة المبيعات واكتساب عملاء جدد. اكتب بالعربية.\n\nبيانات المنصة:\n- طلبات الشهر: ${recentOrders?.length || 0}\n- عملاء بقيمة عالية: ${highValueCustomers}\n- عملاء معرضين للمغادرة: ${atRiskCustomers}\n- منتجات في تخفيض: ${onSaleProducts}\n- منتجات بمخزون منخفض: ${lowStockProducts}\n- أفضل المنتجات: ${topProducts.map(p => p.name).join(", ")}\n- أكبر المدن: ${topCities.map(c => c.city).join(", ")}` }] }],
          }),
        }
      );
      if (resp.ok) {
        const data = await resp.json();
        ai_strategy = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "";
      }
    } catch {}

    const result = {
      monthly_orders: recentOrders?.length || 0,
      total_customers: profiles?.length || 0,
      high_value_customers: highValueCustomers,
      at_risk_customers: atRiskCustomers,
      avg_customer_spend: Math.round(avgSpend * 100) / 100,
      top_products: topProducts,
      top_cities: topCities,
      low_stock_alerts: lowStockProducts,
      on_sale_count: onSaleProducts,
      ai_strategy,
    };

    await supabase.from("agent_tasks").insert({
      from_agent: "marketing-agent",
      to_agent: "orchestrator",
      task_type: "marketing_report",
      payload: { monthly_orders: result.monthly_orders, high_value: highValueCustomers, at_risk: atRiskCustomers },
      status: "completed",
    });

    await supabase.from("agent_logs").insert({
      agent_name: "marketing-agent",
      action: "marketing_analysis",
      status: "completed",
      result,
      duration_ms: Date.now() - startTime,
    });

    return new Response(JSON.stringify({ success: true, ...result }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    await supabase.from("agent_logs").insert({
      agent_name: "marketing-agent",
      action: "marketing_analysis",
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
