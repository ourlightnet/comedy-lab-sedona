/* Instagram follower tracker: reads assets/data/ig-followers.json ({history:[{date,followers}]}) */
(function () {
  var root = document.getElementById('igt');
  if (!root) return;
  var $ = function (id) { return document.getElementById(id); };
  var fmt = new Intl.NumberFormat('en-US');
  var signed = function (n) { return (n >= 0 ? '+' : '−') + fmt.format(Math.abs(n)); };
  var day = function (d) { return new Date(d + 'T12:00:00Z'); };
  var short = function (d) { return day(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }); };
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var STEPS = [100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000, 250000, 500000, 1000000];

  fetch(root.dataset.src + '?t=' + Date.now(), { cache: 'no-store' })
    .then(function (r) { return r.json(); })
    .then(render)
    .catch(function () { render({ history: [] }); });

  function countUp(el, to) {
    if (reduce || to < 20) { el.textContent = fmt.format(to); return; }
    var t0 = null, dur = 1400;
    function step(t) {
      if (!t0) t0 = t;
      var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = fmt.format(Math.round(to * e));
      if (k < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function render(data) {
    var h = (data.history || []).filter(function (p) { return typeof p.followers === 'number'; });
    if (!h.length) { var sec = root.closest('section'); if (sec && sec.dataset.hideEmpty !== undefined) sec.hidden = true; else { $('igt-num').textContent = '—'; $('igt-empty').hidden = false; } return; }
    var last = h[h.length - 1], now = last.followers;

    // Count-up when the card scrolls into view
    var shown = false, io = new IntersectionObserver(function (es) {
      if (es[0].isIntersecting && !shown) { shown = true; countUp($('igt-num'), now); fillBar(); io.disconnect(); }
    }, { threshold: .3 });
    $('igt-num').textContent = fmt.format(0);
    io.observe(root);

    // Change stats
    if (h.length > 1) {
      var weekAgo = day(last.date) - 7 * 864e5, base = h[0];
      for (var i = 0; i < h.length; i++) if (day(h[i].date) <= weekAgo) base = h[i];
      $('igt-week').textContent = signed(now - base.followers);
      $('igt-all').textContent = signed(now - h[0].followers);
      $('igt-all-lbl').textContent = 'Since ' + short(h[0].date);
      $('igt-stats').hidden = false;
    }

    // Next milestone
    var goal = STEPS.find(function (g) { return g > now; }) || Math.ceil((now + 1) / 1e6) * 1e6;
    var prev = STEPS.filter(function (g) { return g <= now; }).pop() || 0;
    var bar = $('igt-bar');
    bar.setAttribute('aria-valuemax', goal); bar.setAttribute('aria-valuenow', now);
    $('igt-goal-txt').textContent = fmt.format(goal - now) + ' to go until ' + fmt.format(goal) + (prev ? '. We passed ' + fmt.format(prev) + '!' : '.');
    $('igt-goal').hidden = false;
    function fillBar() { bar.firstElementChild.style.width = Math.max(2, now / goal * 100) + '%'; }

    // Table view
    var tb = $('igt-table').querySelector('tbody');
    h.slice().reverse().forEach(function (p) {
      var tr = document.createElement('tr');
      tr.innerHTML = '<td>' + short(p.date) + ', ' + p.date.slice(0, 4) + '</td><td>' + fmt.format(p.followers) + '</td>';
      tb.appendChild(tr);
    });
    $('igt-table').hidden = false;

    if (h.length > 1) chart(h);
    if (data.countries && Object.keys(data.countries).length) map(data);
  }

  function map(data) {
    var wrap = $('igt-map'), holder = $('igt-map-svg'), tip = wrap.querySelector('.igt-tip');
    var counts = data.countries, max = Math.max.apply(null, Object.keys(counts).map(function (k) { return counts[k]; }));
    var total = Object.keys(counts).length;
    $('igt-map-sub').textContent = 'Followers in ' + total + (total === 1 ? ' country' : ' countries');
    fetch('assets/img/world-map.svg').then(function (r) { return r.text(); }).then(function (txt) {
      holder.innerHTML = txt;
      var svg = holder.querySelector('svg');
      svg.setAttribute('role', 'img');
      svg.setAttribute('aria-label', 'World map of Instagram followers by country. The list below has the top cities.');
      svg.querySelectorAll('path[data-cc]').forEach(function (p) {
        var n = counts[p.getAttribute('data-cc')];
        if (!n) return;
        // Sequential: one hue, light to dark, on a square-root scale so small countries still show
        var k = Math.sqrt(n / max);
        p.style.fill = 'color-mix(in oklab, var(--rock) ' + Math.round(22 + 78 * k) + '%, var(--surface))';
        p.setAttribute('data-n', n);
      });
      svg.addEventListener('pointermove', function (e) {
        var p = e.target.closest && e.target.closest('path[data-n]');
        if (!p) { tip.hidden = true; return; }
        var r = holder.getBoundingClientRect();
        tip.innerHTML = p.getAttribute('data-name') + ' · <b>' + fmt.format(+p.getAttribute('data-n')) + '</b>';
        tip.style.left = Math.min(Math.max(e.clientX - r.left, 70), r.width - 70) + 'px';
        tip.style.top = (e.clientY - r.top - 8) + 'px'; tip.hidden = false;
      });
      svg.addEventListener('pointerleave', function () { tip.hidden = true; });
      wrap.hidden = false;
    });
    if (data.cities && data.cities.length) {
      var ol = $('igt-cities');
      data.cities.slice(0, 12).forEach(function (c) {
        var li = document.createElement('li'), s = document.createElement('span'), b = document.createElement('b');
        s.textContent = c.name; b.textContent = fmt.format(c.followers);
        li.appendChild(s); li.appendChild(b); ol.appendChild(li);
      });
      ol.hidden = false;
    }
  }

  function chart(h) {
    var box = $('igt-chart'); box.hidden = false;
    var W = box.clientWidth < 560 ? 420 : 720, H = W < 600 ? 240 : 220, L = 52, R = 12, T = 12, B = 26;
    var xs = h.map(function (p) { return +day(p.date); }), ys = h.map(function (p) { return p.followers; });
    var x0 = xs[0], x1 = xs[xs.length - 1];
    var lo = Math.min.apply(null, ys), hi = Math.max.apply(null, ys);
    var span = Math.max(4, hi - lo), mag = Math.pow(10, Math.floor(Math.log10(span / 4))), step = mag;
    [1, 2, 2.5, 5, 10].some(function (m) { step = m * mag; return span / step <= 4; });
    lo = Math.max(0, Math.floor(lo / step) * step); hi = Math.ceil(hi / step) * step; if (hi === lo) hi = lo + step;
    var X = function (v) { return L + (v - x0) / (x1 - x0) * (W - L - R); };
    var Y = function (v) { return T + (1 - (v - lo) / (hi - lo)) * (H - T - B); };
    var ns = 'http://www.w3.org/2000/svg';
    var pts = h.map(function (p, i) { return [X(xs[i]), Y(ys[i])]; });
    var line = 'M' + pts.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('L');
    var area = line + 'L' + pts[pts.length - 1][0].toFixed(1) + ' ' + (H - B) + 'L' + L + ' ' + (H - B) + 'Z';
    var grid = '';
    for (var v = lo; v <= hi + 1e-9; v += step) {
      var y = Y(v);
      grid += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y + '" y2="' + y + '"/><text class="ax" x="' + (L - 8) + '" y="' + (y + 4) + '" text-anchor="end">' + fmt.format(v) + '</text>';
    }
    var xl = '<text class="ax" x="' + L + '" y="' + (H - 6) + '">' + short(h[0].date) + '</text><text class="ax" x="' + (W - R) + '" y="' + (H - 6) + '" text-anchor="end">' + short(h[h.length - 1].date) + '</text>';
    box.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Instagram followers over time, from ' + fmt.format(ys[0]) + ' on ' + short(h[0].date) + ' to ' + fmt.format(ys[ys.length - 1]) + ' on ' + short(h[h.length - 1].date) + '">' +
      '<g class="grid">' + grid + '</g>' + xl + '<path class="ar" d="' + area + '"/><path class="ln" d="' + line + '"/>' +
      '<line class="cross" y1="' + T + '" y2="' + (H - B) + '" visibility="hidden"/><circle class="dot" r="5" cx="' + pts[pts.length - 1][0] + '" cy="' + pts[pts.length - 1][1] + '"/>' +
      '<rect x="' + L + '" y="0" width="' + (W - L - R) + '" height="' + H + '" fill="transparent"/></svg><div class="igt-tip" hidden></div>';
    var svg = box.querySelector('svg'), cross = svg.querySelector('.cross'), dot = svg.querySelector('.dot'), tip = box.querySelector('.igt-tip');
    function show(i) {
      var p = pts[i], r = svg.getBoundingClientRect(), k = r.width / W;
      cross.setAttribute('x1', p[0]); cross.setAttribute('x2', p[0]); cross.setAttribute('visibility', 'visible');
      dot.setAttribute('cx', p[0]); dot.setAttribute('cy', p[1]);
      tip.innerHTML = short(h[i].date) + ' · <b>' + fmt.format(h[i].followers) + '</b>';
      tip.style.left = Math.min(Math.max(p[0] * k, 60), r.width - 60) + 'px'; tip.style.top = (p[1] * k) + 'px'; tip.hidden = false;
    }
    function hide() { cross.setAttribute('visibility', 'hidden'); tip.hidden = true; var p = pts[pts.length - 1]; dot.setAttribute('cx', p[0]); dot.setAttribute('cy', p[1]); }
    function nearest(ev) {
      var r = svg.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width * W, best = 0;
      pts.forEach(function (p, i) { if (Math.abs(p[0] - x) < Math.abs(pts[best][0] - x)) best = i; });
      return best;
    }
    svg.addEventListener('pointermove', function (e) { show(nearest(e)); });
    svg.addEventListener('pointerleave', hide);
  }
})();
