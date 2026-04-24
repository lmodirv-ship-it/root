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
      agent_name: "seo-agent",
      action: "seo_audit",
      status: "running",
    });

    // 1. Check products for SEO issues
    const { data: products } = await supabase
      .from("products")
      .select("id, name, description, image_url, images")
      .eq("status", "active");

    const seoProblems = {
      missing_description: products?.filter(p => !p.description || p.description.length < 20).length || 0,
      missing_images: products?.filter(p => !p.image_url && (!p.images || p.images.length === 0)).length || 0,
      short_titles: products?.filter(p => p.name.length < 10).length || 0,
      no_keywords: products?.filter(p => p.description && p.description.length < 50).length || 0,
      total_products: products?.length || 0,
    };

    // 2. Check categories for SEO
    const { data: categories } = await supabase
      .from("categories")
      .select("id, name, name_ar, image_url, icon");

    const categorySeo = {
      total: categories?.length || 0,
      missing_arabic: categories?.filter(c => !c.name_ar).length || 0,
      missing_icon: categories?.filter(c => !c.icon).length || 0,
      missing_image: categories?.filter(c => !c.image_url).length || 0,
    };

    // 3. Check stores for completeness
    const { data: stores } = await supabase
      .from("stores")
      .select("id, name, description, logo_url");

    const storeSeo = {
      total: stores?.length || 0,
      missing_description: stores?.filter(s => !s.description || s.description.length < 20).length || 0,
      missing_logo: stores?.filter(s => !s.logo_url).length || 0,
    };

    // 4. AI-powered SEO recommendations
    let ai_recommendations = "";
    try {
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: `أنت خبير SEO. قدم 5 توصيات عملية لتحسين ظهور المتجر في محركات البحث بناءً على البيانات المقدمة. اكتب بالعربية بشكل مختصر.\n\nبيانات المتجر:\n- ${seoProblems.total_products} منتج (${seoProblems.missing_description} بدون وصف، ${seoProblems.missing_images} بدون صور)\n- ${categorySeo.total} فئة (${categorySeo.missing_arabic} بدون ترجمة عربية)\n- ${storeSeo.total} متجر (${storeSeo.missing_description} بدون وصف)` }] }],
          }),
        }
      );
      if (resp.ok) {
        const data = await resp.json();
        ai_recommendations = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "";
      }
    } catch {}

    const result = {
      products: seoProblems,
      categories: categorySeo,
      stores: storeSeo,
      ai_recommendations,
      score: Math.round(
        100 -
        (seoProblems.missing_description / Math.max(seoProblems.total_products, 1)) * 30 -
        (seoProblems.missing_images / Math.max(seoProblems.total_products, 1)) * 25 -
        (storeSeo.missing_description / Math.max(storeSeo.total, 1)) * 20 -
        (categorySeo.missing_arabic / Math.max(categorySeo.total, 1)) * 15 -
        (storeSeo.missing_logo / Math.max(storeSeo.total, 1)) * 10
      ),
    };

    // Report to orchestrator
    await supabase.from("agent_tasks").insert({
      from_agent: "seo-agent",
      to_agent: "orchestrator",
      task_type: "seo_audit_complete",
      payload: { score: result.score, issues_count: seoProblems.missing_description + seoProblems.missing_images + storeSeo.missing_description },
      status: "completed",
    });

    await supabase.from("agent_logs").insert({
      agent_name: "seo-agent",
      action: "seo_audit",
      status: "completed",
      result,
      duration_ms: Date.now() - startTime,
    });

    return new Response(JSON.stringify({ success: true, ...result }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    await supabase.from("agent_logs").insert({
      agent_name: "seo-agent",
      action: "seo_audit",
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
