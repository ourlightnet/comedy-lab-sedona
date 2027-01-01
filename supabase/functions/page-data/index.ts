// Returns private details for a link-only page (for example bank details on
// site/buy-128d07.html). The data lives in the private_page_data table, which
// has RLS on and no public access; nothing private is kept in this repo.
// The page sends its slug and the key from its link (#k=...); the row is
// returned only when both match.
// Deploy with "Verify JWT" turned off so the public site can call it.

const ORIGINS = ["https://comedylabsedona.com", "https://www.comedylabsedona.com"];

Deno.serve(async (req) => {
  const origin = req.headers.get("origin") ?? "";
  const cors = {
    "Access-Control-Allow-Origin": ORIGINS.includes(origin) ? origin : ORIGINS[0],
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  };
  const reply = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" } });
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return reply({ error: "POST only" }, 405);

  let slug = "", key = "";
  try {
    const b = await req.json();
    slug = String(b.slug ?? "");
    key = String(b.k ?? "");
  } catch {
    return reply({ error: "Bad request" }, 400);
  }
  if (!/^[a-z0-9-]{1,64}$/.test(slug) || !/^[a-f0-9]{16,64}$/.test(key)) return reply({ error: "Not found" }, 404);

  const url = Deno.env.get("SUPABASE_URL")!;
  const srk = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const r = await fetch(
    `${url}/rest/v1/private_page_data?select=data&slug=eq.${slug}&access_key=eq.${key}`,
    { headers: { apikey: srk, Authorization: `Bearer ${srk}` } },
  );
  const rows = r.ok ? await r.json() : [];
  if (!rows.length) return reply({ error: "Not found" }, 404);
  return reply(rows[0].data);
});
