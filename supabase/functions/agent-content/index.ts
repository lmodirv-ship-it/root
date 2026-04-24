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
      agent_name: "content-agent",
      action: "content_optimization",
      status: "running",
    });

    // Find products with short/missing descriptions
    const { data: products } = await supabase
      .from("products")
      .select("id, name, description, price, category_id")
      .or("description.is.null,description.eq.")
      .limit(5);

    const improved: string[] = [];

    if (products?.length) {
      for (const product of products) {
        try {
          const resp = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                contents: [{ role: "user", parts: [{ text: `أنت وكيل محتوى متخصص. اكتب وصفاً قصيراً وجذاباً للمنتج (2-3 جمل) بالعربية يشمل كلمات مفتاحية مستهدفة للـ SEO. لا تضف علامات تنسيق.\n\nمنتج: ${product.name}\nالسعر: ${product.price} درهم` }] }],
              }),
            }
          );

          if (resp.ok) {
            const data = await resp.json();
            const description = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
            if (description) {
              await supabase
                .from("products")
                .update({ description })
                .eq("id", product.id);
              improved.push(product.name);
            }
          }

          await new Promise((r) => setTimeout(r, 1000));
        } catch {}
      }
    }

    // Check SEO metadata quality
    const { data: allProducts } = await supabase
      .from("products")
      .select("id, name, description, image_url")
      .eq("status", "active");

    const seoIssues = {
      no_description: allProducts?.filter((p) => !p.description || p.description.length < 10).length || 0,
      no_image: allProducts?.filter((p) => !p.image_url).length || 0,
      short_name: allProducts?.filter((p) => p.name.length < 5).length || 0,
      total_products: allProducts?.length || 0,
    };

    // If there are issues, create a task for other agents
    if (seoIssues.no_description > 0 || seoIssues.no_image > 0) {
      await supabase.from("agent_tasks").insert({
        from_agent: "content-agent",
        to_agent: "orchestrator",
        task_type: "seo_issues_found",
        payload: seoIssues,
        status: "completed",
      });
    }

    const result = { improved_products: improved, seo_issues: seoIssues };

    await supabase.from("agent_logs").insert({
      agent_name: "content-agent",
      action: "content_optimization",
      status: "completed",
      result,
      duration_ms: Date.now() - startTime,
    });

    return new Response(JSON.stringify({ success: true, ...result }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    await supabase.from("agent_logs").insert({
      agent_name: "content-agent",
      action: "content_optimization",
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
