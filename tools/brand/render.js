const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const sizes = { 'wonderverse-app-icon': 1024, 'wonderverse-profile-circle': 1080, 'wonderverse-social-square-1080': 1080 };
  fs.mkdirSync('png', { recursive: true });
  for (const f of fs.readdirSync('out')) {
    const n = f.replace('.svg', ''); const s = fs.readFileSync('out/' + f, 'utf8');
    const [, w, h] = s.match(/viewBox="0 0 (\d+) (\d+)"/).map(Number);
    const target = sizes[n] || (n.includes('mark') ? 2000 : 3000);
    const scale = target / Math.max(w, h);
    const W = Math.round(w * scale), H = Math.round(h * scale);
    await p.setViewportSize({ width: W, height: H });
    await p.setContent(`<html><body style="margin:0;background:transparent">${s.replace(/width="\d+" height="\d+"/, `width="${W}" height="${H}"`)}</body></html>`);
    await p.screenshot({ path: `png/${n}.png`, omitBackground: true, clip: { x: 0, y: 0, width: W, height: H } });
  }
  // contact sheet
  await b.close();
})();
