// Verify GA4 tags are present on the live site
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const EXPECTED_IDS = ['G-JV1X7TP21Y', 'G-WNDPZ080Y2'];
const DEFAULT_URLS = [
  'https://souk-hn.lovable.app',
  'https://hn-driver.online',
  'https://www.hn-driver.online',
];

interface UrlResult {
  url: string;
  ok: boolean;
  status: number;
  found: Record<string, boolean>;
  hasGtagLoader: boolean;
  error?: string;
}

async function checkUrl(url: string): Promise<UrlResult> {
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; SoukHN-GA-Verifier/1.0)' },
      redirect: 'follow',
    });
    const html = await res.text();
    const found: Record<string, boolean> = {};
    for (const id of EXPECTED_IDS) found[id] = html.includes(id);
    const hasGtagLoader = html.includes('googletagmanager.com/gtag/js');
    return { url, ok: res.ok, status: res.status, found, hasGtagLoader };
  } catch (e) {
    return {
      url,
      ok: false,
      status: 0,
      found: Object.fromEntries(EXPECTED_IDS.map((id) => [id, false])),
      hasGtagLoader: false,
      error: e instanceof Error ? e.message : String(e),
    };
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    let urls = DEFAULT_URLS;
    if (req.method === 'POST') {
      const body = await req.json().catch(() => ({}));
      if (Array.isArray(body?.urls) && body.urls.length > 0) {
        urls = body.urls.filter((u: unknown) => typeof u === 'string');
      }
    }

    const results = await Promise.all(urls.map(checkUrl));
    const allPresent = results.every(
      (r) => r.ok && EXPECTED_IDS.every((id) => r.found[id]),
    );

    return new Response(
      JSON.stringify({
        success: true,
        all_tags_present: allPresent,
        expected_ids: EXPECTED_IDS,
        checked_at: new Date().toISOString(),
        results,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 },
    );
  } catch (e) {
    return new Response(
      JSON.stringify({ success: false, error: e instanceof Error ? e.message : String(e) }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 },
    );
  }
});
