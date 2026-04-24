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
      agent_name: "security-agent",
      action: "security_scan",
      status: "running",
    });

    const now = new Date();
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();

    // 1. Check for unusual login patterns
    const { data: recentLogins } = await supabase
      .from("login_history")
      .select("user_id, login_at, user_agent, ip_address")
      .gte("login_at", oneDayAgo)
      .order("login_at", { ascending: false });

    // Count logins per user
    const loginCounts: Record<string, number> = {};
    recentLogins?.forEach((l) => {
      loginCounts[l.user_id] = (loginCounts[l.user_id] || 0) + 1;
    });

    const suspiciousUsers = Object.entries(loginCounts)
      .filter(([_, count]) => count > 10)
      .map(([userId, count]) => ({ userId, count }));

    // 2. Check for unresolved security events
    const { data: unresolvedEvents } = await supabase
      .from("security_events")
      .select("id, event_type, severity")
      .eq("resolved", false);

    // 3. Check role anomalies - users with too many roles
    const { data: userRoles } = await supabase
      .from("user_roles")
      .select("user_id, role");

    const roleCounts: Record<string, string[]> = {};
    userRoles?.forEach((r) => {
      if (!roleCounts[r.user_id]) roleCounts[r.user_id] = [];
      roleCounts[r.user_id].push(r.role);
    });

    const multiRoleUsers = Object.entries(roleCounts)
      .filter(([_, roles]) => roles.length > 3)
      .map(([userId, roles]) => ({ userId, roles, count: roles.length }));

    // 4. Use AI to analyze and generate security summary
    const securityData = {
      total_logins_24h: recentLogins?.length || 0,
      suspicious_users: suspiciousUsers,
      unresolved_events: unresolvedEvents?.length || 0,
      high_severity: unresolvedEvents?.filter((e) => e.severity === "high" || e.severity === "critical").length || 0,
      multi_role_anomalies: multiRoleUsers,
    };

    let aiSummary = "";
    try {
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: `أنت وكيل أمني. حلّل بيانات الأمان التالية وقدّم ملخصاً مختصراً (3-4 نقاط) بالعربية مع توصيات.\n\n${JSON.stringify(securityData)}` }] }],
          }),
        }
      );
      if (resp.ok) {
        const data = await resp.json();
        aiSummary = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
      }
    } catch {}

    // Log new security events for suspicious activity
    for (const su of suspiciousUsers) {
      await supabase.from("security_events").insert({
        event_type: "excessive_logins",
        severity: su.count > 20 ? "high" : "medium",
        description: `${su.count} عملية دخول في 24 ساعة`,
        user_id: su.userId,
      });
    }

    // Notify admins if there are critical issues
    if (suspiciousUsers.length > 0 || (unresolvedEvents?.length || 0) > 5) {
      const { data: admins } = await supabase
        .from("user_roles")
        .select("user_id")
        .in("role", ["admin", "super_admin"]);

      if (admins?.length) {
        await supabase.from("notifications").insert(
          admins.map((a) => ({
            user_id: a.user_id,
            title: "🔒 تقرير الوكيل الأمني",
            message: `تنبيهات: ${suspiciousUsers.length} مستخدم مشبوه | ${unresolvedEvents?.length || 0} حدث غير محلول`,
            type: "security_report",
            link: "/platform-intelligence",
          }))
        );
      }
    }

    // Send findings to other agents via task queue
    if (suspiciousUsers.length > 0) {
      await supabase.from("agent_tasks").insert({
        from_agent: "security-agent",
        to_agent: "analytics-agent",
        task_type: "suspicious_activity_data",
        payload: { suspicious_users: suspiciousUsers, timestamp: now.toISOString() },
        status: "pending",
      });
    }

    const result = {
      ...securityData,
      ai_summary: aiSummary,
      new_events_created: suspiciousUsers.length,
    };

    await supabase.from("agent_logs").insert({
      agent_name: "security-agent",
      action: "security_scan",
      status: "completed",
      result,
      duration_ms: Date.now() - startTime,
    });

    return new Response(JSON.stringify({ success: true, ...result }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    await supabase.from("agent_logs").insert({
      agent_name: "security-agent",
      action: "security_scan",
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
