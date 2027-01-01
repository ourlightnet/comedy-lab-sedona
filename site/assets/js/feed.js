/* The Wonderverse feed: every clip from December 16, 2026 on, across
   Instagram, TikTok and YouTube, mapped by place, time, meaning and people.
   Data lives in assets/data/feed.json (add one entry per clip).
   Add ?demo=1 to the address to see the page filled with sample clips. */
(function () {
  var q = new URLSearchParams(location.search);
  var DEMO = q.get('demo') === '1';
  var SRC = DEMO ? 'assets/data/feed-sample.json' : 'assets/data/feed.json';
  var PLAT = {
    instagram: { name: 'Instagram', color: '#E1306C' },
    tiktok: { name: 'TikTok', color: '#25F4EE' },
    youtube: { name: 'YouTube', color: '#FF3B30' }
  };
  var f = { p: q.get('p') || '', line: q.get('line') || '', who: q.get('who') || '', theme: q.get('theme') || '', layer: q.get('layer') || '' };
  var data = { posts: [], accounts: [], themes: [] };
  var $ = function (s) { return document.querySelector(s); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var lineKey = function (p) { return p.line_id != null ? String(p.line_id) : (p.line || ''); };
  var acct = function (h) { return data.accounts.find(function (a) { return a.handle === h; }) || { handle: h, name: h }; };
  var fmt = function (d, o) { return new Date(d + 'T12:00:00').toLocaleDateString('en-US', o); };

  function match(p) {
    if (f.p && p.platform !== f.p) return false;
    if (f.line && lineKey(p) !== f.line) return false;
    if (f.theme && (p.themes || []).indexOf(f.theme) < 0) return false;
    if (f.layer && (p.layers || []).indexOf(f.layer) < 0) return false;
    if (f.who && p.account !== f.who && (p.people || []).indexOf(f.who) < 0 && p.line_author !== f.who) return false;
    return true;
  }

  function set(k, v) {
    f[k] = f[k] === v ? '' : v;
    var u = new URLSearchParams();
    if (DEMO) u.set('demo', '1');
    Object.keys(f).forEach(function (key) { if (f[key]) u.set(key, f[key]); });
    history.replaceState(null, '', location.pathname + (u.toString() ? '?' + u : '') + location.hash);
    render();
  }

  function chip(k, v, label, cls) {
    return '<button type="button" class="chip ' + (cls || '') + (f[k] === v ? ' on' : '') + '" data-k="' + k + '" data-v="' + esc(v) + '">' + label + '</button>';
  }

  function render() {
    var posts = data.posts.filter(match).sort(function (a, b) { return a.date < b.date ? 1 : -1; });

    /* Filters */
    var plats = Object.keys(PLAT).map(function (k) { return chip('p', k, '<i style="background:' + PLAT[k].color + '"></i>' + PLAT[k].name); }).join('');
    var active = [];
    if (f.line) { var lp = data.posts.find(function (p) { return lineKey(p) === f.line; }); active.push(chip('line', f.line, 'Line: ' + esc(lp ? lp.line : '#' + f.line) + ' ✕', 'x')); }
    if (f.who) active.push(chip('who', f.who, esc(acct(f.who).name) + ' ✕', 'x'));
    if (f.theme) active.push(chip('theme', f.theme, esc(f.theme) + ' ✕', 'x'));
    if (f.layer) active.push(chip('layer', f.layer, esc(f.layer) + ' ✕', 'x'));
    $('#filters').innerHTML = chip('p', '', 'All platforms', f.p ? '' : 'on') + plats + active.join('');

    /* Counts */
    var places = {}, people = {}, lines = {};
    posts.forEach(function (p) {
      places[p.city] = 1; lines[lineKey(p)] = 1;
      [p.account].concat(p.people || [], p.line_author ? [p.line_author] : []).forEach(function (h) { people[h] = 1; });
    });
    var n = function (o) { return Object.keys(o).filter(Boolean).length; };
    $('#counts').innerHTML = [[posts.length, 'clips'], [n(places), 'places'], [n(lines), 'lines'], [n(people), 'people']]
      .map(function (c) { return '<div><b>' + c[0] + '</b><span>' + c[1] + '</span></div>'; }).join('');

    /* Place */
    var byCity = {};
    posts.forEach(function (p) { if (p.lat == null) return; (byCity[p.city] = byCity[p.city] || { lat: p.lat, lng: p.lng, posts: [] }).posts.push(p); });
    $('#pins').innerHTML = Object.keys(byCity).map(function (c) {
      var o = byCity[c], x = o.lng + 180, y = 84 - o.lat, r = Math.min(2.2 + o.posts.length * .6, 5);
      var col = PLAT[o.posts[0].platform] ? PLAT[o.posts[0].platform].color : '#3FCF9E';
      return '<g class="pin" tabindex="0" role="button" data-city="' + esc(c) + '" aria-label="' + esc(c) + ', ' + o.posts.length + ' clips">' +
        '<circle class="halo" cx="' + x + '" cy="' + y + '" r="' + (r * 2.2) + '" fill="' + col + '"/>' +
        '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + col + '" stroke="#07060F" stroke-width=".6"/></g>';
    }).join('');
    $('#pins').onclick = $('#pins').onkeydown = function (e) {
      if (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return;
      var g = e.target.closest('.pin'); if (!g) return;
      var o = byCity[g.dataset.city];
      $('#pin-card').hidden = false;
      $('#pin-card').innerHTML = '<b>' + esc(g.dataset.city) + '</b>' + o.posts.map(item).join('');
    };
    $('#pin-card').hidden = true;
    $('#map-empty').hidden = posts.length > 0;

    /* Time */
    var months = {};
    posts.forEach(function (p) { var m = p.date.slice(0, 7); (months[m] = months[m] || []).push(p); });
    $('#timeline').innerHTML = Object.keys(months).length ? Object.keys(months).map(function (m) {
      return '<li class="month"><h3>' + fmt(m + '-01', { month: 'long', year: 'numeric' }) + '</h3><ol>' + months[m].map(function (p) { return '<li>' + item(p) + '</li>'; }).join('') + '</ol></li>';
    }).join('') : '<li class="empty">The timeline starts on ' + fmt(data.since || '2026-12-16', { month: 'long', day: 'numeric', year: 'numeric' }) + '. The first clip lands here.</li>';

    /* Meaning */
    var tc = {};
    (data.themes || []).forEach(function (t) { tc[t] = 0; });
    posts.forEach(function (p) { (p.themes || []).forEach(function (t) { tc[t] = (tc[t] || 0) + 1; }); });
    var max = Math.max.apply(null, [1].concat(Object.keys(tc).map(function (t) { return tc[t]; })));
    $('#themes').innerHTML = Object.keys(tc).map(function (t) {
      return '<button type="button" class="theme' + (f.theme === t ? ' on' : '') + '" data-k="theme" data-v="' + esc(t) + '" style="--s:' + (0.95 + tc[t] / max * 0.9).toFixed(2) + '">' + esc(t) + '<small>' + tc[t] + '</small></button>';
    }).join('');
    var yc = {};
    (data.layers || []).forEach(function (t) { yc[t] = 0; });
    posts.forEach(function (p) { (p.layers || []).forEach(function (t) { yc[t] = (yc[t] || 0) + 1; }); });
    $('#layers').innerHTML = Object.keys(yc).map(function (t) {
      return '<button type="button" class="layer' + (f.layer === t ? ' on' : '') + '" data-k="layer" data-v="' + esc(t) + '">' + esc(t) + '<small>' + yc[t] + '</small></button>';
    }).join('');
    $('#ring-clips').textContent = posts.length; $('#ring-lines').textContent = n(lines);
    $('#ring-meanings').textContent = Object.keys(tc).filter(function (t) { return tc[t]; }).length;
    var lc = {};
    posts.forEach(function (p) { var k = lineKey(p); if (!k) return; (lc[k] = lc[k] || { text: p.line, author: p.line_author, n: 0 }).n++; });
    $('#lines').innerHTML = Object.keys(lc).length ? Object.keys(lc).sort(function (a, b) { return lc[b].n - lc[a].n; }).map(function (k) {
      var l = lc[k];
      return '<li><button type="button" class="ln' + (f.line === k ? ' on' : '') + '" data-k="line" data-v="' + esc(k) + '"><q>' + esc(l.text) + '</q><span>' + l.n + ' clip' + (l.n === 1 ? '' : 's') + (l.author ? ' · line by ' + esc(acct(l.author).name) : '') + '</span></button></li>';
    }).join('') : '<li class="empty">Lines appear here as clips are made from them. <a href="lines.html">Vote on the opening lines</a>.</li>';

    /* People */
    var roles = {};
    data.posts.forEach(function (p) {
      var add = function (h, r) { if (!h) return; roles[h] = roles[h] || { clips: 0, lines: {} }; if (r === 'clip') roles[h].clips++; else roles[h].lines[lineKey(p)] = 1; };
      var inIt = {}; [p.account].concat(p.people || []).forEach(function (h) { inIt[h] = 1; });
      if (match(p)) { Object.keys(inIt).forEach(function (h) { add(h, 'clip'); }); add(p.line_author, 'line'); }
    });
    var list = data.accounts.filter(function (a) { return roles[a.handle] || !posts.length || f.who === a.handle; });
    $('#people').innerHTML = list.map(function (a) {
      var r = roles[a.handle] || { clips: 0, lines: {} };
      var links = Object.keys(PLAT).filter(function (k) { return a[k]; }).map(function (k) { return '<a href="' + esc(a[k]) + '" target="_blank" rel="noopener">' + PLAT[k].name + ' ↗</a>'; }).join('');
      return '<li class="person' + (f.who === a.handle ? ' on' : '') + '"><button type="button" data-k="who" data-v="' + esc(a.handle) + '"><b>' + esc(a.name) + '</b><span class="h">' + esc(a.handle) + '</span>' + (a.role ? '<span class="role">' + esc(a.role) + '</span>' : '') +
        '<span class="st">' + r.clips + ' clip' + (r.clips === 1 ? '' : 's') + ' · ' + n(r.lines) + ' line' + (n(r.lines) === 1 ? '' : 's') + ' written</span></button><div class="links">' + links + '</div></li>';
    }).join('');
  }

  function item(p) {
    var pl = PLAT[p.platform] || { name: p.platform, color: '#3FCF9E' };
    var ppl = [p.account].concat((p.people || []).filter(function (h) { return h !== p.account; }));
    return '<article class="clip">' +
      '<div class="clip-top"><time datetime="' + esc(p.date) + '">' + fmt(p.date, { month: 'short', day: 'numeric' }) + '</time>' +
      '<span class="plat" style="--c:' + pl.color + '">' + pl.name + '</span><span class="city">' + esc(p.city) + '</span></div>' +
      (p.line ? '<button type="button" class="cl-line" data-k="line" data-v="' + esc(lineKey(p)) + '"><q>' + esc(p.line) + '</q></button>' : '') +
      '<div class="clip-who">' + ppl.map(function (h) { return '<button type="button" data-k="who" data-v="' + esc(h) + '">' + esc(h) + '</button>'; }).join('') +
      (p.line_author ? '<span class="auth">line by <button type="button" data-k="who" data-v="' + esc(p.line_author) + '">' + esc(p.line_author) + '</button></span>' : '') + '</div>' +
      '<div class="clip-foot">' + (p.themes || []).map(function (t) { return '<button type="button" class="tag" data-k="theme" data-v="' + esc(t) + '">' + esc(t) + '</button>'; }).join('') +
      (p.layers || []).map(function (t) { return '<button type="button" class="tag lyr" data-k="layer" data-v="' + esc(t) + '">' + esc(t) + '</button>'; }).join('') +
      (p.url ? '<a class="watch" href="' + esc(p.url) + '" target="_blank" rel="noopener">Watch ↗</a>' : '') + '</div></article>';
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-k]'); if (!b || !document.body.contains(b)) return;
    set(b.dataset.k, b.dataset.v);
  });

  if (DEMO) $('#demo').hidden = false;
  fetch(SRC, { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (d) {
    data = d; data.posts = (d.posts || []).filter(function (p) { return !d.since || p.date >= d.since; }); render();
  }).catch(render);
})();
