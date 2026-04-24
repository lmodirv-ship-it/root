import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// Category-specific search queries
const CATEGORY_QUERIES: Record<string, string[]> = {
  "Electronics": ["buy electronics gadgets online best deals", "latest electronic devices shop online"],
  "Smartphones": ["buy smartphone mobile phone online best price", "latest mobile phone deals online store"],
  "Fashion - Women": ["women fashion dress buy online store", "ladies clothing trendy outfits shop"],
  "Fashion - Men": ["men fashion clothing buy online store", "men suits casual wear shop online"],
  "Home & Kitchen": ["home kitchen appliances buy online", "kitchen gadgets cooking tools store"],
  "Beauty & Health": ["beauty skincare products buy online", "health wellness supplements store"],
  "Sports & Fitness": ["sports equipment fitness gear buy online", "running shoes athletic wear store"],
  "Shoes": ["buy shoes online best deals store", "sneakers running shoes buy online"],
  "Bags & Luggage": ["bags handbags buy online store", "luggage travel bags best deals"],
  "Jewelry & Watches": ["jewelry rings necklace buy online store", "luxury watches men women buy"],
  "Toys & Games": ["toys games children buy online store", "educational toys kids best deals"],
  "Baby & Kids": ["baby products clothing buy online", "kids clothes shoes buy store"],
  "Grocery": ["grocery food products buy online", "organic food healthy snacks store"],
  "Furniture": ["furniture buy online best deals", "modern furniture living room store"],
  "Smart Home": ["smart home devices automation buy", "smart lighting security cameras online"],
  "Books & Education": ["books buy online best sellers", "educational books courses online store"],
  "Pet Supplies": ["pet supplies food accessories buy", "dog cat toys treats online store"],
  "Automotive": ["car accessories automotive parts buy", "auto parts tools buy online store"],
  "Garden & Outdoor": ["garden tools outdoor furniture buy", "plants seeds gardening supplies online"],
  "Office Supplies": ["office supplies stationery buy online", "desk organizer office accessories store"],
};

const DEFAULT_QUERIES = [
  "buy products online store best deals",
  "trending products online shopping",
  "best sellers popular items buy online",
];

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const body = await req.json().catch(() => ({}));
    const { store_id, category_id, category_name, batch_size = 3 } = body;

    const FIRECRAWL_API_KEY = Deno.env.get("FIRECRAWL_API_KEY");
    const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY");
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    if (!FIRECRAWL_API_KEY) {
      return new Response(JSON.stringify({ success: false, error: "Firecrawl غير مهيأ" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (!GEMINI_API_KEY) {
      return new Response(JSON.stringify({ success: false, error: "Gemini API غير مهيأ" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    let targetStoreId = store_id;
    if (!targetStoreId) {
      const { data: stores } = await supabase.from("stores").select("id").limit(1);
      if (!stores?.length) {
        return new Response(JSON.stringify({ success: false, error: "لا يوجد متجر. أنشئ متجراً أولاً" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      targetStoreId = stores[0].id;
    }

    const { data: categories } = await supabase.from("categories").select("id, name");
    const categoryMap = categories || [];

    let queries = DEFAULT_QUERIES;
    if (category_name && CATEGORY_QUERIES[category_name]) {
      queries = CATEGORY_QUERIES[category_name];
    } else if (category_name) {
      const matchKey = Object.keys(CATEGORY_QUERIES).find(k =>
        k.toLowerCase().includes(category_name.toLowerCase()) ||
        category_name.toLowerCase().includes(k.toLowerCase())
      );
      if (matchKey) queries = CATEGORY_QUERIES[matchKey];
      else queries = [`buy ${category_name} products online store best deals`];
    }

    const query = queries[Math.floor(Math.random() * queries.length)];
    console.log("Searching for products:", query, "| Category:", category_name || "all");

    // Step 1: Search with Firecrawl
    const searchResponse = await fetch("https://api.firecrawl.dev/v1/search", {
      method: "POST",
      headers: { Authorization: `Bearer ${FIRECRAWL_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ query, limit: Math.min(batch_size + 2, 10), scrapeOptions: { formats: ["markdown"] } }),
    });

    if (!searchResponse.ok) {
      const errText = await searchResponse.text();
      console.error("Firecrawl search error:", searchResponse.status, errText);
      if (searchResponse.status === 402) {
        return new Response(JSON.stringify({ success: false, error: "رصيد Firecrawl غير كافٍ" }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      return new Response(JSON.stringify({ success: false, error: "فشل البحث عن المنتجات" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const searchData = await searchResponse.json();
    const results = searchData.data || [];

    if (!results.length) {
      return new Response(JSON.stringify({ success: false, error: "لم يتم العثور على نتائج" }), {
        status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Step 2: Use Gemini to extract products
    const categoryNames = categoryMap.map((c: any) => c.name).join(", ");
    const targetCategoryHint = category_name
      ? `IMPORTANT: All products MUST belong to the "${category_name}" category.`
      : "";

    const resultsText = results.slice(0, batch_size).map((r: any, i: number) =>
      `--- Result ${i + 1} ---\nURL: ${r.url}\nTitle: ${r.title || ""}\nContent:\n${(r.markdown || r.description || "").substring(0, 3000)}`
    ).join("\n\n");

    const prompt = `You are a product data generator for an e-commerce platform. Given search results, extract or generate realistic product data. Each product MUST have a realistic Arabic name, Arabic description (2-3 sentences), realistic price in USD, and a valid image URL from the page or use a placeholder from unsplash. Available categories: ${categoryNames}. ${targetCategoryHint} Generate exactly ${Math.min(batch_size, results.length)} products.

Extract/generate products from these search results:

${resultsText}

RESPOND ONLY with a valid JSON object in this exact format (no markdown, no code blocks):
{"products":[{"name":"اسم المنتج","description":"وصف المنتج","price":29.99,"original_price":null,"image_url":"https://...","category_name":"Category","colors":["أحمر"],"sizes":["M"],"stock":25}]}`;

    const aiResponse = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.7 },
        }),
      }
    );

    if (!aiResponse.ok) {
      const errText = await aiResponse.text();
      console.error("Gemini error:", aiResponse.status, errText);
      return new Response(JSON.stringify({ success: false, error: "فشل AI في توليد بيانات المنتجات" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const aiData = await aiResponse.json();
    const aiText = aiData.candidates?.[0]?.content?.parts?.[0]?.text || "";

    let extracted;
    try {
      // Clean markdown code blocks if present
      const cleaned = aiText.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
      extracted = JSON.parse(cleaned);
    } catch {
      console.error("Failed to parse Gemini response:", aiText.substring(0, 500));
      return new Response(JSON.stringify({ success: false, error: "خطأ في تحليل بيانات AI" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const products = extracted.products || [];
    const inserted: string[] = [];
    const errors: string[] = [];
    const skipped: string[] = [];

    const { data: existingProducts } = await supabase
      .from("products").select("name").eq("store_id", targetStoreId);
    const existingNames = new Set((existingProducts || []).map((p: any) => p.name?.trim().toLowerCase()));

    for (const p of products) {
      const productName = (p.name || "منتج جديد").trim();
      const normalizedName = productName.toLowerCase();

      if (existingNames.has(normalizedName)) {
        skipped.push(productName);
        continue;
      }

      let matchedCategoryId = category_id || null;
      if (!matchedCategoryId && p.category_name && categoryMap.length) {
        const match = categoryMap.find((c: any) =>
          c.name.toLowerCase().includes(p.category_name?.toLowerCase()) ||
          p.category_name?.toLowerCase().includes(c.name.toLowerCase())
        );
        if (match) matchedCategoryId = match.id;
        else if (categoryMap.length) matchedCategoryId = categoryMap[Math.floor(Math.random() * categoryMap.length)].id;
      }

      const { error } = await supabase.from("products").insert({
        store_id: targetStoreId, name: productName, description: p.description || "",
        price: p.price || 9.99, original_price: p.original_price || null,
        image_url: p.image_url || "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400",
        category_id: matchedCategoryId, colors: p.colors || [], sizes: p.sizes || [],
        stock: p.stock || Math.floor(Math.random() * 50) + 5, on_sale: !!p.original_price, status: "active",
      });

      if (error) { errors.push(productName); } else { inserted.push(productName); existingNames.add(normalizedName); }
    }

    return new Response(JSON.stringify({
      success: true, imported: inserted.length, failed: errors.length, skipped: skipped.length,
      skipped_products: skipped, products: inserted, search_query: query, category: category_name || "mixed",
    }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e) {
    console.error("auto-import error:", e);
    return new Response(JSON.stringify({ success: false, error: e instanceof Error ? e.message : "خطأ غير معروف" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
