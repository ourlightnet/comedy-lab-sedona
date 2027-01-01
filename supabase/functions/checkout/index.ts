// Stripe Checkout for the Fund the Research cart (site/fund.html).
// The browser sends item ids and quantities; prices come from the table
// below, never from the browser. Keep it in step with site/assets/js/fund-config.js.
//
// Secrets (Supabase dashboard → Edge Functions → Secrets):
//   STRIPE_SECRET_KEY   sk_live_... from Stripe → Developers → API keys
// Deploy with "Verify JWT" turned off so the public site can call it.

const SITE = "https://comedylabsedona.com";

const PRICES: Record<string, { name: string; cents: number; max: number; desc?: string }> = {
  all: { name: "Fund the entire Comedy Lab experiment", cents: 291259, max: 1 },
  costumes: { name: "Costumes for the costume closet", cents: 40000, max: 1 },
  tags: { name: "Opening and closing clip tags", cents: 40000, max: 1 },
  drives: { name: "The data vault: hard drives and SSD", cents: 206112, max: 1 },
  comedian: { name: "Comedian stipend", cents: 40000, max: 9 },
  editor: { name: "Crew stipend", cents: 40000, max: 3 },
  bounty: { name: "$1,200 bounty for the winning clip", cents: 120000, max: 2 },
  prize2: { name: "Second-place prize", cents: 40000, max: 2 },
  travel: { name: "Travel and airport transfer for one traveler", cents: 55000, max: 4 },
  admin: { name: "A month of Lab admin", cents: 25000, max: 12 },
  boost: { name: "Quarter of social boosting", cents: 30000, max: 4 },
  // Hidden link-only page site/buy-128d07.html.
  remainder: { name: "Fund the remainder of the Wonderverse", cents: 1400000, max: 1, desc: "Comedy from every dimension" },
};

// Pages allowed to call this function (with and without www).
const ORIGINS = [SITE, "https://www.comedylabsedona.com"];
let cors: Record<string, string> = {};

function reply(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
}

Deno.serve(async (req) => {
  const origin = req.headers.get("origin") ?? "";
  cors = {
    "Access-Control-Allow-Origin": ORIGINS.includes(origin) ? origin : SITE,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  };
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (!Deno.env.get("STRIPE_SECRET_KEY")) return reply({ error: "STRIPE_SECRET_KEY secret is missing" }, 500);
  if (req.method !== "POST") return reply({ error: "POST only" }, 405);

  let cart: Record<string, number>;
  try {
    cart = (await req.json()).cart ?? {};
  } catch {
    return reply({ error: "Bad request" }, 400);
  }

  const form = new URLSearchParams();
  let n = 0;
  for (const [id, raw] of Object.entries(cart)) {
    if (id === "gift") {
      const cents = Math.round(Number(raw) * 100);
      if (!(cents >= 100 && cents <= 10_000_000)) continue;
      form.append(`line_items[${n}][price_data][currency]`, "usd");
      form.append(`line_items[${n}][price_data][unit_amount]`, String(cents));
      form.append(`line_items[${n}][price_data][product_data][name]`, "Gift to the Comedy Lab");
      form.append(`line_items[${n}][quantity]`, "1");
      n++;
      continue;
    }
    const p = PRICES[id];
    const qty = Math.floor(Number(raw));
    if (!p || !(qty >= 1 && qty <= p.max)) continue;
    form.append(`line_items[${n}][price_data][currency]`, "usd");
    form.append(`line_items[${n}][price_data][unit_amount]`, String(p.cents));
    form.append(`line_items[${n}][price_data][product_data][name]`, p.name);
    if (p.desc) form.append(`line_items[${n}][price_data][product_data][description]`, p.desc);
    form.append(`line_items[${n}][quantity]`, String(qty));
    n++;
  }
  if (!n) return reply({ error: "Cart is empty" }, 400);

  form.append("mode", "payment");
  form.append("submit_type", "donate");
  // Shows on the donor's Stripe receipt, which Stripe emails when
  // Settings > Customer emails > "Successful payments" is on.
  form.append("payment_intent_data[description]", "Donation to LightNet for the Comedy Lab. No goods or services were provided in exchange.");
  form.append("customer_creation", "always");
  // Shows a "Keep me updated" checkbox on the Stripe page; stripe-webhook
  // adds donors who tick it to the Brevo list.
  form.append("consent_collection[promotions]", "auto");
  form.append("success_url", `${SITE}/thanks.html`);
  form.append("cancel_url", `${SITE}/fund.html`);

  const r = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${Deno.env.get("STRIPE_SECRET_KEY")}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: form,
  });
  const s = await r.json();
  if (!r.ok) return reply({ error: s.error?.message ?? "Stripe error" }, 502);
  return reply({ url: s.url });
});
