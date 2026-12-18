// Builds Wonderverse logo SVGs (text converted to outlines) into ./out
const o = require('opentype.js'), fs = require('fs');
const load = p => { const b = fs.readFileSync(p); return o.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
const F = 'node_modules/@fontsource/';
const DELA = load(F + 'dela-gothic-one/files/dela-gothic-one-latin-400-normal.woff');
const FIG = load(F + 'figtree/files/figtree-latin-700-normal.woff');
const MONO = load(F + 'jetbrains-mono/files/jetbrains-mono-latin-500-normal.woff');

const GREEN_DARK = '#3FCF9E', GREEN_LIGHT = '#0A7D5E', INK = '#0B0B0B', WHITE = '#FFFFFF';

// text -> {d, w, h, x0, y0} with optional letter spacing (em fraction)
function txt(font, s, size, track = 0) {
  let x = 0, ds = [];
  for (const ch of s) {
    const g = font.charToGlyph(ch);
    ds.push(g.getPath(x, 0, size).toPathData(2));
    x += g.advanceWidth / font.unitsPerEm * size + track * size;
  }
  const p = new o.Path(); // bbox via combined path
  let bb = { x1: Infinity, y1: Infinity, x2: -Infinity, y2: -Infinity };
  x = 0;
  for (const ch of s) {
    const g = font.charToGlyph(ch);
    const b = g.getPath(x, 0, size).getBoundingBox();
    if (isFinite(b.x1)) { bb.x1 = Math.min(bb.x1, b.x1); bb.y1 = Math.min(bb.y1, b.y1); bb.x2 = Math.max(bb.x2, b.x2); bb.y2 = Math.max(bb.y2, b.y2); }
    x += g.advanceWidth / font.unitsPerEm * size + track * size;
  }
  return { d: ds.join(''), x0: bb.x1, y0: bb.y1, w: bb.x2 - bb.x1, h: bb.y2 - bb.y1 };
}
// place text so its ink box top-left lands at (x,y)
const put = (t, x, y, fill) => `<path fill="${fill}" transform="translate(${(x - t.x0).toFixed(2)} ${(y - t.y0).toFixed(2)})" d="${t.d}"/>`;

let uid = 0;
// mark in a 140x140 box; orbit = ring/moons colour
function mark(x, y, size, orbit) {
  const id = 'w' + (uid++), s = size / 140;
  return `<g transform="translate(${x} ${y}) scale(${s.toFixed(4)})">
<defs><linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3FD6CF"/><stop offset=".55" stop-color="#14A37F"/><stop offset="1" stop-color="#0A4F3E"/></linearGradient><clipPath id="${id}c"><circle cx="70" cy="70" r="40"/></clipPath></defs>
<ellipse cx="70" cy="70" rx="64" ry="20" fill="none" stroke="${orbit}" stroke-width="2.5" opacity=".55" transform="rotate(-18 70 70)"/>
<circle cx="70" cy="70" r="40" fill="url(#${id}g)"/>
<g clip-path="url(#${id}c)"><path fill="#0B2E33" d="M28 84h14l6-8h16l4 6h10l8-12h14l6 10h14v40H28z"/><path fill="#111111" d="M28 98h84v20H28z"/><circle cx="56" cy="56" r="22" fill="#FFFFFF" opacity=".12"/></g>
<path d="M6 70A64 20 0 0 0 134 70" fill="none" stroke="${orbit}" stroke-width="2.5" transform="rotate(-18 70 70)"/>
<g fill="${orbit}" transform="rotate(-18 70 70)"><circle cx="6" cy="70" r="4"/><circle cx="134" cy="70" r="4"/><circle cx="30" cy="85.6" r="3.5"/><circle cx="110" cy="54.4" r="3.5"/><circle cx="70" cy="90" r="4.5"/></g>
<path d="M70 50 L75 65 L90 70 L75 75 L70 90 L65 75 L50 70 L65 65Z" fill="#FFFFFF"/>
</g>`;
}
// the mark's visible ink inside its 140 box (orbit tips reach ~y 47..93 after rotation, globe 30..110)
const MARK_INK = { x1: 5, y1: 30, x2: 135, y2: 110 };

const svg = (w, h, body, bg) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w.toFixed(0)} ${h.toFixed(0)}" width="${w.toFixed(0)}" height="${h.toFixed(0)}">${bg ? `<rect width="100%" height="100%" fill="${bg}"/>` : ''}${body}</svg>\n`;

const out = 'out'; fs.mkdirSync(out, { recursive: true });
const write = (n, s) => fs.writeFileSync(`${out}/${n}.svg`, s);

for (const mode of ['dark', 'light']) {
  const fg = mode === 'dark' ? WHITE : INK, green = mode === 'dark' ? GREEN_DARK : GREEN_LIGHT;
  const sfx = `for-${mode}-bg`;
  const PAD = 40;

  // 1. mark only (square)
  write(`wonderverse-mark-${sfx}`, svg(560, 400, mark(0, -80, 560, fg)));

  // 2. horizontal: mark + title
  const T = txt(DELA, 'The Wonderverse', 120);
  const M = 230; // mark box size
  const mInkH = (MARK_INK.y2 - MARK_INK.y1) / 140 * M;
  const rowH = Math.max(T.h, mInkH);
  {
    const mx = PAD - MARK_INK.x1 / 140 * M, my = PAD + (rowH - mInkH) / 2 - MARK_INK.y1 / 140 * M;
    const tx = PAD + (MARK_INK.x2 - MARK_INK.x1) / 140 * M + 30, ty = PAD + (rowH - T.h) / 2;
    write(`wonderverse-horizontal-${sfx}`, svg(tx + T.w + PAD, rowH + PAD * 2, mark(mx, my, M, fg) + put(T, tx, ty, fg)));
  }

  // 3. full lockup like the site hero: eyebrow, mark + title, tagline
  {
    const E = txt(MONO, 'COMEDY LAB SEDONA PRESENTS', 30, 0.14);
    const G = txt(FIG, 'Comedy From Every Dimension.', 52);
    const markW = (MARK_INK.x2 - MARK_INK.x1) / 140 * M;
    const tx = PAD + markW + 30;
    let y = PAD;
    const eyebrow = put(E, tx, y, fg); y += E.h + 26;
    const mx = PAD - MARK_INK.x1 / 140 * M, my = y + (rowH - mInkH) / 2 - MARK_INK.y1 / 140 * M;
    const title = put(T, tx, y + (rowH - T.h) / 2, fg); y += rowH + 30;
    const tag = put(G, tx, y, green); y += G.h + PAD;
    write(`wonderverse-full-lockup-${sfx}`, svg(tx + Math.max(T.w, E.w, G.w) + PAD, y, eyebrow + mark(mx, my, M, fg) + title + tag));
  }

  // 4. stacked: mark over title over tagline, centred
  {
    const T2 = txt(DELA, 'The Wonderverse', 110);
    const E = txt(MONO, 'COMEDY LAB SEDONA', 30, 0.14);
    const G = txt(FIG, 'Comedy From Every Dimension.', 50);
    const W = Math.max(T2.w, G.w, E.w) + PAD * 2;
    const MS = 420, inkH = (MARK_INK.y2 - MARK_INK.y1) / 140 * MS;
    let y = PAD;
    const m = mark((W - MS) / 2, y - MARK_INK.y1 / 140 * MS, MS, fg); y += inkH + 36;
    const t = put(T2, (W - T2.w) / 2, y, fg); y += T2.h + 30;
    const g = put(G, (W - G.w) / 2, y, green); y += G.h + 30;
    const e = put(E, (W - E.w) / 2, y, fg); y += E.h + PAD;
    write(`wonderverse-stacked-${sfx}`, svg(W, y, m + t + g + e));
  }
}

// 5. app / profile icon (black rounded square) and round profile picture
write('wonderverse-app-icon', svg(1024, 1024, `<rect width="1024" height="1024" rx="224" fill="${INK}"/>` + mark(112, 112, 800, WHITE)));
write('wonderverse-profile-circle', svg(1080, 1080, `<circle cx="540" cy="540" r="540" fill="${INK}"/>` + mark(120, 120, 840, WHITE)));
// 6. social square
{
  const T = txt(DELA, 'The Wonderverse', 88), G = txt(FIG, 'Comedy From Every Dimension.', 48), E = txt(MONO, 'COMEDY LAB SEDONA', 30, 0.14);
  const MS = 480, inkH = (MARK_INK.y2 - MARK_INK.y1) / 140 * MS;
  const total = inkH + 40 + T.h + 30 + G.h + 40 + E.h; let y = (1080 - total) / 2;
  const m = mark((1080 - MS) / 2, y - MARK_INK.y1 / 140 * MS, MS, WHITE); y += inkH + 40;
  const t = put(T, (1080 - T.w) / 2, y, WHITE); y += T.h + 30;
  const g = put(G, (1080 - G.w) / 2, y, GREEN_DARK); y += G.h + 40;
  const e = put(E, (1080 - E.w) / 2, y, WHITE);
  write('wonderverse-social-square-1080', svg(1080, 1080, m + t + g + e, INK));
}
console.log(fs.readdirSync(out).join('\n'));
