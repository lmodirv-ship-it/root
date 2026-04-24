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
      agent_name: "support-agent",
      action: "support_analysis",
      status: "running",
    });

    // 1. Analyze pending/problem orders
    const { data: pendingOrders } = await supabase
      .from("orders")
      .select("id, order_number, status, created_at, customer_id")
      .in("status", ["pending", "processing"])
      .order("created_at", { ascending: true });

    // Orders older than 48 hours still pending
    const staleOrders = pendingOrders?.filter(o => {
      const age = Date.now() - new Date(o.created_at).getTime();
      return age > 48 * 60 * 60 * 1000;
    }) || [];

    // 2. Unread notifications (support load indicator)
    const { count: unreadNotifications } = await supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("read", false);

    // 3. Recent security events (customer-facing issues)
    const { data: securityEvents } = await supabase
      .from("security_events")
      .select("id, event_type, severity, resolved")
      .eq("resolved", false);

    // 4. Service requests analysis
    const { data: serviceRequests } = await supabase
      .from("service_requests")
      .select("id, status, created_at")
      .in("status", ["pending", "in_progress"]);

    // 5. Customer satisfaction indicators
    const { data: reviews } = await supabase
      .from("reviews")
      .select("rating, created_at")
      .gte("created_at", new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString());

    const avgRating = reviews?.length
      ? Math.round((reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length) * 10) / 10
      : 0;
    const lowRatings = reviews?.filter(r => r.rating <= 2).length || 0;
    const highRatings = reviews?.filter(r => r.rating >= 4).length || 0;

    // 6. AI Support Analysis
    let ai_insights = "";
    try {
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: `أنت وكيل دعم فني ذكي. حلل بيانات الدعم وقدم 5 إجراءات فورية لتحسين رضا العملاء. اكتب بالعربية بشكل مختصر.\n\nبيانات الدعم:\n- طلبات معلقة: ${pendingOrders?.length || 0} (${staleOrders.length} متأخرة أكثر من 48 ساعة)\n- إشعارات غير مقروءة: ${unreadNotifications || 0}\n- أحداث أمنية غير محلولة: ${securityEvents?.length || 0}\n- طلبات خدمة معلقة: ${serviceRequests?.length || 0}\n- متوسط التقييم: ${avgRating}/5\n- تقييمات سلبية (≤2): ${lowRatings}\n- تقييمات إيجابية (≥4): ${highRatings}` }] }],
          }),
        }
      );
      if (resp.ok) {
        const data = await resp.json();
        ai_insights = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "";
      }
    } catch {}

    // Auto-notify admins about stale orders
    if (staleOrders.length > 0) {
      const { data: adminRoles } = await supabase
        .from("user_roles")
        .select("user_id")
        .in("role", ["admin", "super_admin"]);

      for (const admin of adminRoles || []) {
        await supabase.from("notifications").insert({
          user_id: admin.user_id,
          title: `⚠️ ${staleOrders.length} طلبات متأخرة`,
          message: `يوجد ${staleOrders.length} طلبات معلقة لأكثر من 48 ساعة تحتاج معالجة فورية`,
          type: "support_alert",
          link: "/admin",
        });
      }
    }

    const result = {
      pending_orders: pendingOrders?.length || 0,
      stale_orders: staleOrders.length,
      stale_order_numbers: staleOrders.slice(0, 5).map(o => o.order_number),
      unread_notifications: unreadNotifications || 0,
      unresolved_security: securityEvents?.length || 0,
      pending_service_requests: serviceRequests?.length || 0,
      satisfaction: {
        avg_rating: avgRating,
        low_ratings: lowRatings,
        high_ratings: highRatings,
        total_reviews: reviews?.length || 0,
      },
      ai_insights,
    };

    await supabase.from("agent_tasks").insert({
      from_agent: "support-agent",
      to_agent: "orchestrator",
      task_type: "support_report",
      payload: { stale_orders: staleOrders.length, avg_rating: avgRating, unresolved: securityEvents?.length || 0 },
      status: "completed",
    });

    await supabase.from("agent_logs").insert({
      agent_name: "support-agent",
      action: "support_analysis",
      status: "completed",
      result,
      duration_ms: Date.now() - startTime,
    });

    return new Response(JSON.stringify({ success: true, ...result }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    await supabase.from("agent_logs").insert({
      agent_name: "support-agent",
      action: "support_analysis",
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
