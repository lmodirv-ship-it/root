// Public XML sitemap generator for SOUK-HN.
// Lists static routes + all active products and stores.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.0";

const SITE_URL = Deno.env.get("PUBLIC_SITE_URL") || "https://souk-hn.lovable.app";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const STATIC_ROUTES = [
  { path: "/", priority: "1.0", changefreq: "daily" },
  { path: "/catalog", priority: "0.9", changefreq: "daily" },
  { path: "/categories", priority: "0.8", changefreq: "weekly" },
  { path: "/stores", priority: "0.8", changefreq: "weekly" },
  { path: "/services", priority: "0.7", changefreq: "weekly" },
  { path: "/deals", priority: "0.8", changefreq: "daily" },
  { path: "/business-types", priority: "0.6", changefreq: "weekly" },
  { path: "/login", priority: "0.3", changefreq: "monthly" },
  { path: "/register", priority: "0.3", changefreq: "monthly" },
];

const xmlEscape = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const [{ data: products }, { data: stores }, { data: categories }] = await Promise.all([
      admin.from("products").select("id, updated_at").eq("status", "active").limit(5000),
      admin.from("stores").select("id, updated_at").limit(2000),
      admin.from("categories").select("id").limit(500),
    ]);

    const urls: string[] = [];

    for (const r of STATIC_ROUTES) {
      urls.push(
        `<url><loc>${SITE_URL}${r.path}</loc><changefreq>${r.changefreq}</changefreq><priority>${r.priority}</priority></url>`,
      );
    }

    for (const c of categories || []) {
      urls.push(
        `<url><loc>${SITE_URL}/catalog?category=${xmlEscape(c.id)}</loc><changefreq>weekly</changefreq><priority>0.7</priority></url>`,
      );
    }

    for (const s of stores || []) {
      const lm = s.updated_at ? `<lastmod>${new Date(s.updated_at).toISOString()}</lastmod>` : "";
      urls.push(
        `<url><loc>${SITE_URL}/catalog?store=${xmlEscape(s.id)}</loc>${lm}<changefreq>weekly</changefreq><priority>0.6</priority></url>`,
      );
    }

    for (const p of products || []) {
      const lm = p.updated_at ? `<lastmod>${new Date(p.updated_at).toISOString()}</lastmod>` : "";
      urls.push(
        `<url><loc>${SITE_URL}/product/${xmlEscape(p.id)}</loc>${lm}<changefreq>weekly</changefreq><priority>0.8</priority></url>`,
      );
    }

    const xml =
      `<?xml version="1.0" encoding="UTF-8"?>\n` +
      `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>`;

    return new Response(xml, {
      headers: {
        ...corsHeaders,
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch (err) {
    console.error("sitemap error:", err);
    return new Response(`<!-- sitemap error: ${err instanceof Error ? err.message : "unknown"} -->`, {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/xml" },
    });
  }
});
