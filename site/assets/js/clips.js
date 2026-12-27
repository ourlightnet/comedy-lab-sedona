/* Clips player: tap a clip card (.clip with data-src) to watch it full screen.
   Arrows or the side buttons step through the visible clips; Esc or ✕ closes. */
(function () {
  var cards = [].slice.call(document.querySelectorAll('.clip[data-src]'));
  if (!cards.length) return;
  var box = document.createElement('div');
  box.className = 'clip-player'; box.hidden = true;
  box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Clip player');
  box.innerHTML = '<figure><video controls playsinline preload="auto"></video><figcaption><span></span><b></b></figcaption></figure>' +
    '<button class="clip-player-nav prev" type="button" aria-label="Previous clip">‹</button>' +
    '<button class="clip-player-nav next" type="button" aria-label="Next clip">›</button>' +
    '<button class="clip-player-x" type="button" aria-label="Close">✕</button>';
  document.body.appendChild(box);
  var video = box.querySelector('video'), cap = box.querySelector('figcaption'), cur = -1, opener = null;

  function visible() { return cards.filter(function (c) { return c.offsetParent !== null; }); }
  function show(card) {
    var list = visible(); cur = list.indexOf(card);
    video.poster = card.querySelector('img').src;
    video.src = card.dataset.src;
    cap.querySelector('span').textContent = card.querySelector('.clip-show').textContent;
    cap.querySelector('b').textContent = card.querySelector('.clip-meta b').textContent;
    var p = video.play(); if (p && p.catch) p.catch(function () {});
  }
  function open(card) {
    opener = card; box.hidden = false; document.documentElement.style.overflow = 'hidden';
    show(card); box.querySelector('.clip-player-x').focus();
  }
  function close() {
    video.pause(); video.removeAttribute('src'); video.load();
    box.hidden = true; document.documentElement.style.overflow = '';
    if (opener) opener.focus();
  }
  function step(d) { var list = visible(); if (!list.length) return; show(list[(cur + d + list.length) % list.length]); }

  cards.forEach(function (c) { c.addEventListener('click', function () { open(c); }); });
  box.querySelector('.clip-player-x').addEventListener('click', close);
  box.querySelector('.prev').addEventListener('click', function () { step(-1); });
  box.querySelector('.next').addEventListener('click', function () { step(1); });
  box.addEventListener('click', function (e) { if (e.target === box) close(); });
  video.addEventListener('ended', function () { step(1); });
  document.addEventListener('keydown', function (e) {
    if (box.hidden) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowRight') step(1);
    else if (e.key === 'ArrowLeft') step(-1);
  });
})();
