// Adds today's Instagram follower count to site/assets/data/ig-followers.json.
// Count comes from (1) FOLLOWERS env (typed in when running the workflow by hand),
// or (2) the Instagram Graph API when IG_ACCESS_TOKEN and IG_USER_ID are set.
import { readFileSync, writeFileSync } from 'node:fs';

const FILE = 'site/assets/data/ig-followers.json';
const data = JSON.parse(readFileSync(FILE, 'utf8'));

async function fromGraph() {
  const { IG_ACCESS_TOKEN: token, IG_USER_ID: id } = process.env;
  if (!token || !id) return null;
  const url = `https://graph.facebook.com/v21.0/${encodeURIComponent(id)}?fields=followers_count&access_token=${encodeURIComponent(token)}`;
  const res = await fetch(url);
  const body = await res.json();
  if (!res.ok || typeof body.followers_count !== 'number') {
    throw new Error('Graph API error: ' + JSON.stringify(body.error || body));
  }
  return body.followers_count;
}

const manual = (process.env.FOLLOWERS || '').replace(/[,\s]/g, '');
let count = manual ? Number(manual) : await fromGraph();
if (count === null) { console.log('No count: set IG_ACCESS_TOKEN + IG_USER_ID secrets, or run by hand with a number.'); process.exit(0); }
if (!Number.isInteger(count) || count < 0) { console.error('Not a valid follower count: ' + manual); process.exit(1); }

// Where followers are (Instagram only shares this for accounts with 100+ followers).
async function demographics(breakdown) {
  const { IG_ACCESS_TOKEN: token, IG_USER_ID: id } = process.env;
  if (!token || !id) return null;
  const url = `https://graph.facebook.com/v21.0/${encodeURIComponent(id)}/insights?metric=follower_demographics&period=lifetime&metric_type=total_value&breakdown=${breakdown}&access_token=${encodeURIComponent(token)}`;
  try {
    const res = await fetch(url), body = await res.json();
    const rows = body?.data?.[0]?.total_value?.breakdowns?.[0]?.results;
    if (!res.ok || !Array.isArray(rows)) { console.log(`No ${breakdown} data yet:`, JSON.stringify(body.error || body)); return null; }
    return rows.map(r => ({ name: r.dimension_values[0], followers: r.value })).sort((a, b) => b.followers - a.followers);
  } catch (e) { console.log(`No ${breakdown} data:`, e.message); return null; }
}
const countries = await demographics('country');
const cities = await demographics('city');
if (countries) { data.countries = Object.fromEntries(countries.map(c => [c.name, c.followers])); }
if (cities) { data.cities = cities.slice(0, 20); }
if (countries || cities) data.placesUpdated = new Date().toISOString();

const today = new Date().toISOString().slice(0, 10);
const last = data.history[data.history.length - 1];
if (last && last.date === today) last.followers = count;
else data.history.push({ date: today, followers: count });
data.history.sort((a, b) => a.date.localeCompare(b.date));
data.updated = new Date().toISOString();
writeFileSync(FILE, JSON.stringify(data, null, 2) + '\n');
console.log(`${today}: ${count} followers`);
