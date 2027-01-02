/* Site menu: a sticky top bar on every page. Links sit in a row on wide
   screens and fold into a menu button on phones. Edit LINKS to change it. */
(function () {
  /* Kept short on purpose (Zenka, Jan 1 2027): three places to look, then the two
     things we most want people to do, as full buttons. Opening Lines and Why stay
     in the footer and on the How it Works page. */
  var LINKS = [
    ['Clips', 'clips.html'],
    ['Comedians', 'comedians.html'],
    ['The House', 'house.html'],
    ['How it Works', 'how-it-works.html']
  ];
  var TICKETS = 'https://www.eventbrite.com/e/comedy-lab-sedona-the-wonderverse-live-comedy-film-premiere-tickets-2007199476667';
  var SEAT = 'seat.html';
  var IG = 'https://instagram.com/comedylabsedona';

  var path = location.pathname.split('/').pop() || 'index.html';
  var home = path === 'index.html' || path === '';
  var here = function (href) { return href === path; };

  var css = '' +
    'html{scroll-padding-top:72px}' +
    '.top>.wrap>.back{display:none}' +
    '.sitenav{position:sticky;top:0;z-index:1000;background:rgba(0,0,0,.92);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);color:#FFFFFF;border-bottom:1px solid rgba(255,255,255,.08)}' +
    '.sitenav__in{max-width:1180px;margin:0 auto;display:flex;align-items:center;gap:18px;height:60px;padding:0 max(16px,env(safe-area-inset-left,0px))}' +
    '.sitenav__brand{display:flex;align-items:center;gap:10px;color:#FFFFFF;text-decoration:none;font:400 1.05rem/1 "Dela Gothic One","Arial Black",sans-serif;white-space:nowrap;margin-right:auto}' +
    '.sitenav__brand svg{width:34px;height:34px;flex:none}' +
    '.sitenav__links{display:flex;align-items:center;gap:4px;list-style:none;margin:0;padding:0}' +
    '.sitenav__links a{display:block;color:#E8E8E4;text-decoration:none;font:500 .95rem/1 "Figtree",system-ui,sans-serif;padding:10px 11px;border-radius:999px;white-space:nowrap}' +
    '.sitenav__links a:hover,.sitenav__links a[aria-current]{color:#FFFFFF;background:rgba(255,255,255,.1)}' +
    '.sitenav__links a.cta,.sitenav__tix{background:#3FCF9E;color:#0B0B0B;font:700 .95rem/1 "Figtree",system-ui,sans-serif;padding:12px 18px;border-radius:999px;text-decoration:none;white-space:nowrap;box-shadow:0 0 0 1px rgba(63,207,158,.4),0 6px 18px rgba(63,207,158,.25)}' +
    '.sitenav__links a.cta:hover,.sitenav__tix:hover{background:#7FE0BF;color:#0B0B0B}' +
    '.sitenav__links a.cta.seat{background:#0F5E49;color:#FFFFFF;box-shadow:0 0 0 1px rgba(127,224,191,.35),0 6px 18px rgba(15,94,73,.3)}' +
    '.sitenav__links a.cta.seat:hover{background:#15765C;color:#FFFFFF}' +
    '.sitenav__links li.ctas{display:flex;gap:8px;margin-left:8px}' +
    '.sitenav__tix{display:none;padding:10px 14px;font-size:.9rem}' +
    '.sitenav__links a.ig{display:flex;align-items:center;gap:6px;color:#FFFFFF;background:linear-gradient(45deg,#F58529,#DD2A7B 50%,#8134AF);padding:9px 12px;margin-left:6px}' +
    '.sitenav__links a.ig svg{width:18px;height:18px}.sitenav__links a.ig span{display:none}' +
    '.sitenav__links a.ig:hover{filter:brightness(1.12);color:#FFFFFF}' +
    '.sitenav__toggle{display:none;align-items:center;gap:8px;background:transparent;border:1.5px solid rgba(255,255,255,.35);color:#FFFFFF;border-radius:999px;padding:9px 14px;font:700 .9rem/1 "Figtree",system-ui,sans-serif;cursor:pointer}' +
    '.sitenav__toggle i{display:grid;gap:4px;width:16px}.sitenav__toggle i b{display:block;height:2px;background:currentColor;border-radius:2px;transition:transform .25s,opacity .2s}' +
    '.sitenav.open .sitenav__toggle i b:nth-child(1){transform:translateY(6px) rotate(45deg)}.sitenav.open .sitenav__toggle i b:nth-child(2){opacity:0}.sitenav.open .sitenav__toggle i b:nth-child(3){transform:translateY(-6px) rotate(-45deg)}' +
    '@media (max-width:1040px){' +
      '.sitenav__in{gap:10px}.sitenav__tix{display:inline-block}' +
      '.sitenav__toggle{display:inline-flex}' +
      '.sitenav__links{position:absolute;left:0;right:0;top:60px;flex-direction:column;align-items:stretch;gap:2px;padding:10px 16px 20px;background:#000;border-bottom:1px solid rgba(255,255,255,.12);box-shadow:0 18px 30px rgba(0,0,0,.4);display:none}' +
      '.sitenav.open .sitenav__links{display:flex}' +
      '.sitenav__links a{font-size:1.15rem;padding:14px 12px;border-radius:12px}' +
      '.sitenav__links li.ctas{order:-1;flex-direction:column;gap:10px;margin:6px 0 10px}' +
      '.sitenav__links a.cta{text-align:center;padding:18px;font-size:1.15rem;border-radius:14px}' +
      '.sitenav__links a.ig{margin:10px 0 0;justify-content:center;padding:14px}.sitenav__links a.ig span{display:inline}' +
    '}' +
    '@media (max-width:520px){.sitenav__in{gap:8px}.sitenav__brand{gap:8px;font-size:.88rem;min-width:0}.sitenav__brand svg{width:28px;height:28px}.sitenav__toggle{padding:9px 11px}.sitenav__toggle span{display:none}.sitenav__tix{padding:10px 13px}}' +
    '@media (max-width:360px){.sitenav__brand span{display:none}}';

  var logo = '<svg viewBox="0 0 140 140" aria-hidden="true"><defs><linearGradient id="navdm" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3FD6CF"/><stop offset=".55" stop-color="#14A37F"/><stop offset="1" stop-color="#0A4F3E"/></linearGradient></defs>' +
    '<ellipse cx="70" cy="70" rx="64" ry="20" fill="none" stroke="#FFFFFF" stroke-width="5" opacity=".55" transform="rotate(-18 70 70)"/><circle cx="70" cy="70" r="40" fill="url(#navdm)"/>' +
    '<path d="M6 70A64 20 0 0 0 134 70" fill="none" stroke="#FFFFFF" stroke-width="5" transform="rotate(-18 70 70)"/>' +
    '<path d="M70 50 L75 65 L90 70 L75 75 L70 90 L65 75 L50 70 L65 65Z" fill="#FFFFFF"/></svg>';

  function build() {
    if (document.querySelector('.sitenav')) return;
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    var items = LINKS.map(function (l) {
      return '<li><a href="' + (home || l[1].charAt(0) !== '#' ? '' : './') + l[1] + '"' + (here(l[1]) ? ' aria-current="page"' : '') + '>' + l[0] + '</a></li>';
    }).join('') + '<li><a class="ig" href="' + IG + '" target="_blank" rel="noopener" aria-label="Instagram @comedylabsedona"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.3" cy="6.7" r="1.3" fill="currentColor"/></svg><span>@comedylabsedona</span></a></li>' +
      '<li class="ctas"><a class="cta" href="' + TICKETS + '" target="_blank" rel="noopener">Get Tickets</a>' +
      '<a class="cta seat" href="' + SEAT + '"' + (here(SEAT) ? ' aria-current="page"' : '') + '>Apply for the Audience Seat</a></li>';
    var nav = document.createElement('nav');
    nav.className = 'sitenav'; nav.setAttribute('aria-label', 'Site');
    nav.innerHTML = '<div class="sitenav__in"><a class="sitenav__brand" href="' + (home ? '#top' : './') + '">' + logo + '<span>The Wonderverse</span></a>' +
      '<a class="sitenav__tix" href="' + TICKETS + '" target="_blank" rel="noopener">Get Tickets</a>' +
      '<button class="sitenav__toggle" type="button" aria-label="Menu" aria-expanded="false" aria-controls="sitenav-links"><i aria-hidden="true"><b></b><b></b><b></b></i><span>Menu</span></button>' +
      '<ul class="sitenav__links" id="sitenav-links">' + items + '</ul></div>';
    document.body.insertBefore(nav, document.body.firstChild);
    if (home && !document.getElementById('top')) document.body.id = document.body.id || 'top';

    var btn = nav.querySelector('.sitenav__toggle');
    function set(open) { nav.classList.toggle('open', open); btn.setAttribute('aria-expanded', String(open)); }
    btn.addEventListener('click', function () { set(!nav.classList.contains('open')); });
    nav.querySelector('ul').addEventListener('click', function (e) { if (e.target.closest('a')) set(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') set(false); });
    document.addEventListener('click', function (e) { if (!nav.contains(e.target)) set(false); });
  }
  if (document.body) build(); else document.addEventListener('DOMContentLoaded', build);
})();
