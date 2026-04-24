// One-shot importer: fetch real products from DummyJSON and insert into the DB.
// Trigger by POST to this function. No params needed.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const STORE_MAPPING = [
  { storeId: '0fc3f666-fa47-4452-90ce-9cadbdb2409e', categories: ['smartphones', 'laptops', 'tablets', 'mobile-accessories'] },
  { storeId: 'e024219c-47a6-4d97-8e1f-3e2993a15d89', categories: ['mens-shirts', 'mens-shoes', 'mens-watches', 'womens-dresses', 'womens-shoes', 'womens-watches', 'womens-bags', 'womens-jewellery', 'sunglasses', 'tops'] },
  { storeId: '05590b21-043d-4a6f-b272-2f0b64091774', categories: ['groceries', 'beauty', 'fragrances', 'skin-care'] },
  { storeId: '68827792-0c66-4240-acd2-b33ba37188e4', categories: ['furniture', 'home-decoration', 'kitchen-accessories'] },
  { storeId: 'f63c647f-faa1-4046-8e02-759de9d824fd', categories: ['sports-accessories'] },
  { storeId: 'e0b72f2c-54a0-4688-a908-bedf89487da0', categories: ['furniture'] },
  { storeId: '04c7c389-0b73-4b0a-8107-a0e9e1b3622c', categories: ['furniture', 'home-decoration'] },
  { storeId: '169d4dd5-1ebc-41f0-b917-9e59c17c6fd9', categories: ['home-decoration', 'furniture'] },
];

const TRANS: Record<string, string> = {
  'smartphones': 'هاتف ذكي', 'laptops': 'حاسوب محمول', 'tablets': 'جهاز لوحي', 'mobile-accessories': 'إكسسوار هاتف',
  'mens-shirts': 'قميص رجالي', 'mens-shoes': 'حذاء رجالي', 'mens-watches': 'ساعة رجالية',
  'womens-dresses': 'فستان نسائي', 'womens-shoes': 'حذاء نسائي', 'womens-watches': 'ساعة نسائية',
  'womens-bags': 'حقيبة نسائية', 'womens-jewellery': 'مجوهرات', 'sunglasses': 'نظارة شمسية', 'tops': 'بلوزة',
  'groceries': 'منتج غذائي', 'beauty': 'منتج تجميل', 'fragrances': 'عطر', 'skin-care': 'عناية بالبشرة',
  'furniture': 'أثاث', 'home-decoration': 'ديكور منزلي', 'kitchen-accessories': 'إكسسوار مطبخ',
  'sports-accessories': 'إكسسوار رياضي',
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const sb = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const inserts: any[] = [];
    for (const m of STORE_MAPPING) {
      for (const cat of m.categories) {
        const r = await fetch(`https://dummyjson.com/products/category/${cat}?limit=100`);
        const j = await r.json();
        const arCat = TRANS[cat] || cat;
        for (const p of (j.products || [])) {
          const price = Math.round(p.price * 10);
          const original = p.discountPercentage > 0 ? Math.round(price / (1 - p.discountPercentage / 100)) : null;
          const images = (p.images && p.images.length) ? p.images : [p.thumbnail];
          inserts.push({
            store_id: m.storeId,
            name: `${arCat} - ${p.title}`,
            description: p.description,
            price,
            original_price: original,
            image_url: p.thumbnail,
            images,
            rating: p.rating ?? 4.5,
            stock: p.stock ?? 10,
            on_sale: p.discountPercentage > 5,
            status: 'active',
          });
        }
      }
    }

    // chunked insert (Postgres limit ~ 1000 rows)
    let inserted = 0;
    for (let i = 0; i < inserts.length; i += 200) {
      const chunk = inserts.slice(i, i + 200);
      const { error } = await sb.from("products").insert(chunk);
      if (error) throw new Error(`insert failed at ${i}: ${error.message}`);
      inserted += chunk.length;
    }

    return new Response(JSON.stringify({ success: true, inserted }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ success: false, error: String(e) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
