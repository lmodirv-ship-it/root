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
  const supabase = createClient(supabaseUrl, serviceKey);

  try {
    const { agents } = await req.json().catch(() => ({ agents: ["content", "security", "analytics", "seo", "marketing", "support"] }));

    // Log orchestrator start
    await supabase.from("agent_logs").insert({
      agent_name: "orchestrator",
      action: "coordination_cycle",
      status: "running",
      result: { agents_to_run: agents },
    });

    const results: Record<string, any> = {};

    // Run agents sequentially to avoid rate limits
    for (const agent of agents) {
      const agentStart = Date.now();
      try {
        const resp = await fetch(`${supabaseUrl}/functions/v1/agent-${agent}`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${serviceKey}`,
          },
          body: JSON.stringify({ triggered_by: "orchestrator" }),
        });
        const data = await resp.json();
        results[agent] = { success: resp.ok, data, duration_ms: Date.now() - agentStart };
      } catch (err) {
        results[agent] = { success: false, error: err.message, duration_ms: Date.now() - agentStart };
      }

      // Small delay between agents to respect rate limits
      await new Promise((r) => setTimeout(r, 2000));
    }

    // Log orchestrator completion
    await supabase.from("agent_logs").insert({
      agent_name: "orchestrator",
      action: "coordination_cycle",
      status: "completed",
      result: results,
      duration_ms: Date.now() - startTime,
    });

    // Notify admins
    const { data: admins } = await supabase
      .from("user_roles")
      .select("user_id")
      .in("role", ["admin", "super_admin"]);

    if (admins?.length) {
      const successCount = Object.values(results).filter((r: any) => r.success).length;
      await supabase.from("notifications").insert(
        admins.map((a) => ({
          user_id: a.user_id,
          title: "🤖 تقرير الوكلاء الذكيين",
          message: `تم تنفيذ ${successCount}/${agents.length} وكيل بنجاح`,
          type: "agent_report",
          link: "/agent-control",
        }))
      );
    }

    return new Response(JSON.stringify({ success: true, results }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    await supabase.from("agent_logs").insert({
      agent_name: "orchestrator",
      action: "coordination_cycle",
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
