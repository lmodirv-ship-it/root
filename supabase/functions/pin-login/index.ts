import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);

    const { pin, expected_role } = await req.json();

    if (!pin || !/^\d{6}$/.test(pin)) {
      return new Response(JSON.stringify({ error: "أدخل رمزاً مكوناً من 6 أرقام" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // Look up PIN in staff_pins
    const { data: pinRecord } = await supabaseAdmin.from("staff_pins").select("*").eq("pin", pin).maybeSingle();
    if (!pinRecord) {
      return new Response(JSON.stringify({ error: "الرمز غير صحيح" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // Check role if expected
    if (expected_role) {
      const { data: roles } = await supabaseAdmin.from("user_roles").select("role").eq("user_id", pinRecord.user_id);
      const hasRole = roles?.some(r => r.role === expected_role);
      if (!hasRole) {
        return new Response(JSON.stringify({ error: "ليس لديك صلاحية الدخول من هذه البوابة" }), { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
    }

    // Sign in using internal email
    const internalEmail = `pin${pin}@staff.internal`;
    const supabaseClient = createClient(supabaseUrl, anonKey);
    const { data: signInData, error: signInError } = await supabaseClient.auth.signInWithPassword({
      email: internalEmail,
      password: pin,
    });

    if (signInError) {
      return new Response(JSON.stringify({ error: "فشل تسجيل الدخول" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // Track login
    await supabaseAdmin.from("login_history").insert({
      user_id: pinRecord.user_id,
      user_agent: req.headers.get("user-agent") || null,
    });

    return new Response(JSON.stringify({
      success: true,
      session: signInData.session,
      user: signInData.user,
      name: pinRecord.name,
      role: pinRecord.role,
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
