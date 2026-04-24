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
    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);

    // Verify caller is admin
    const authHeader = req.headers.get("Authorization")!;
    const callerClient = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!);
    const { data: { user: caller } } = await callerClient.auth.getUser(authHeader.replace("Bearer ", ""));
    
    if (!caller) {
      return new Response(JSON.stringify({ error: "غير مصرح" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const { data: callerRoles } = await supabaseAdmin.from("user_roles").select("role").eq("user_id", caller.id);
    const isAdmin = callerRoles?.some(r => r.role === "admin" || r.role === "super_admin");
    if (!isAdmin) {
      return new Response(JSON.stringify({ error: "صلاحيات غير كافية" }), { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const { full_name, pin, role } = await req.json();

    if (!full_name || !pin || !role) {
      return new Response(JSON.stringify({ error: "الاسم والرمز والدور مطلوبون" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // Validate PIN: exactly 6 digits
    if (!/^\d{6}$/.test(pin)) {
      return new Response(JSON.stringify({ error: "الرمز يجب أن يكون 6 أرقام فقط" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const validRoles = ["staff", "supervisor", "supplier", "super_admin", "driver", "seller", "service_provider", "admin"];
    if (!validRoles.includes(role)) {
      return new Response(JSON.stringify({ error: "دور غير صالح" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // Check if PIN already exists
    const { data: existingPin } = await supabaseAdmin.from("staff_pins").select("id").eq("pin", pin).maybeSingle();
    if (existingPin) {
      return new Response(JSON.stringify({ error: "هذا الرمز مستخدم بالفعل. اختر رمزاً آخر." }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // Generate internal email from PIN
    const internalEmail = `pin${pin}@staff.internal`;
    const password = pin;

    // Try to create user
    const { data: newUser, error: createError } = await supabaseAdmin.auth.admin.createUser({
      email: internalEmail,
      password,
      email_confirm: true,
      user_metadata: { full_name },
    });

    if (createError) {
      if (createError.message.includes("already been registered")) {
        return new Response(JSON.stringify({ error: "هذا الرمز مستخدم بالفعل. اختر رمزاً آخر." }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      return new Response(JSON.stringify({ error: createError.message }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const userId = newUser.user!.id;

    // Assign role
    await supabaseAdmin.from("user_roles").insert({ user_id: userId, role });

    // Save PIN record
    await supabaseAdmin.from("staff_pins").insert({ user_id: userId, pin, name: full_name, role });

    return new Response(JSON.stringify({ success: true, user_id: userId, pin }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
