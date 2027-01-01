/* The Comedy Lab Most Wanted: visitors vote each name up or down; each column sorts by score.
   Votes go to Supabase (table wanted_votes via rpc cast_wanted_vote / wanted_scores / my_wanted_votes).
   One vote per name per browser (same random voter id as Opening Lines). */
(function () {
  var box = document.getElementById('open-book');
  if (!box) return;
  var cfg = window.LINES_CONFIG || {};
  var live = !!(cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY);
  function store(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }
  var voter = store('cl-voter');
  if (!voter) { voter = crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, function () { return (Math.random() * 16 | 0).toString(16); }); store('cl-voter', voter); }
  var h = { apikey: cfg.SUPABASE_ANON_KEY, 'Content-Type': 'application/json' };
  if (/^eyJ/.test(cfg.SUPABASE_ANON_KEY || '')) h.Authorization = 'Bearer ' + cfg.SUPABASE_ANON_KEY;
  function rpc(name, body) {
    if (!live) return Promise.resolve(null);
    return fetch(cfg.SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/rpc/' + name, { method: 'POST', headers: h, body: JSON.stringify(body || {}) })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.status === 204 ? null : r.json(); });
  }
  var scores = {}, mine = store('cl-wanted-mine') || {};
  var items = [].slice.call(box.querySelectorAll('.ob-col li'));
  var up = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5l7 9H5z" fill="currentColor"/></svg>';
  var down = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19l7-9H5z" fill="currentColor"/></svg>';

  items.forEach(function (li, i) {
    var name = li.querySelector('b').textContent.trim();
    li.dataset.item = name; li.dataset.order = i;
    var body = document.createElement('div'); body.className = 'ob-who';
    while (li.firstChild) body.appendChild(li.firstChild);
    var v = document.createElement('div'); v.className = 'ob-vote';
    v.innerHTML = '<button type="button" data-v="1" aria-label="Vote up ' + name.replace(/"/g, '') + '">' + up + '</button><span class="ob-score" aria-live="polite">0</span><button type="button" data-v="-1" aria-label="Vote down ' + name.replace(/"/g, '') + '">' + down + '</button>';
    li.appendChild(body); li.appendChild(v);
  });

  function paint() {
    items.forEach(function (li) {
      var k = li.dataset.item, s = scores[k] || 0, m = mine[k] || 0;
      li.querySelector('.ob-score').textContent = s > 0 ? '+' + s : s;
      li.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(+b.dataset.v === m)); });
    });
    box.querySelectorAll('.ob-col ul').forEach(function (ul) {
      [].slice.call(ul.children).sort(function (a, b) {
        return (scores[b.dataset.item] || 0) - (scores[a.dataset.item] || 0) || a.dataset.order - b.dataset.order;
      }).forEach(function (li) { ul.appendChild(li); });
    });
  }

  box.addEventListener('click', function (e) {
    var b = e.target.closest('.ob-vote button'); if (!b) return;
    var li = b.closest('li'), k = li.dataset.item, v = +b.dataset.v, prev = mine[k] || 0;
    var next = prev === v ? 0 : v;
    scores[k] = (scores[k] || 0) - prev + next;
    if (next) mine[k] = next; else delete mine[k];
    store('cl-wanted-mine', mine); paint();
    rpc('cast_wanted_vote', { p_item: k, p_voter: voter, p_value: next }).catch(function () {});
  });

  Promise.all([rpc('wanted_scores'), rpc('my_wanted_votes', { p_voter: voter })]).then(function (r) {
    (r[0] || []).forEach(function (x) { scores[x.item] = +x.score; });
    if (r[1]) { mine = {}; r[1].forEach(function (x) { mine[x.item] = x.value; }); store('cl-wanted-mine', mine); }
    paint();
  }).catch(paint);
  paint();
})();
