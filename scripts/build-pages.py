"""Builds the menu pages (comedians, house, how-it-works, why) from site/index.html,
so the home page stays the single source of truth. Runs in the Pages deploy."""
import re, sys, pathlib
site = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'site')
src = (site / 'index.html').read_text()

head = src[:src.index('<header class="hero">')]
foot = src[src.index('<footer'):]
pre = src[src.index('<body>'):src.index('<header class="hero">')]

def section(sid):
    m = re.search(r'\n<section id="%s"[^>]*>' % re.escape(sid), src)
    if not m: raise SystemExit('missing section ' + sid)
    start = m.start() + 1
    end = min(i for i in (src.find('\n<section', start + 5), src.find('\n</main>', start), src.find('\n<!--', start), src.find('\n<footer', start)) if i > 0)
    return src[start:end].rstrip() + '\n'

PAGES = {
  'comedians.html': ('Comedians', 'The lineup', 'The Comedians', 'Curated comedians, one audience seat, and the people you most want in the house.', ['comedians', 'vote']),
  'house.html': ('The House', 'March 7 to 10, 2027', 'The House', 'Twin Pines in Munds Park, above Sedona. One roof, 48 hours.', ['house']),
  'how-it-works.html': ('How it Works', 'How it works', 'How it Works', 'One house, 60-second clips, a live reveal at Humankind, then the crowd joins in.', ['how', 'prompts']),
  'clips.html': ('Clips', 'Watch', 'The first clips', 'Fifteen clips from our December trial run: opening lines, sketches and the shows taking shape.', ['clips']),
  'partners.html': ('Partners & sponsors', 'Partners', 'Partners & sponsors', 'Yoduh Capital, the Dream Machine, the City of Sedona and the collaborators who make the Wonderverse possible.', ['partners']),
  'why.html': ('Why', 'The Wonderverse', 'Why', 'Why we are making comedy from every dimension, and who is making it possible.', ['why']),
}
for fn, (title, eyebrow, h1, lede, ids) in PAGES.items():
    h = re.sub(r'<title>[^<]*</title>', '<title>%s · The Wonderverse · Comedy Lab Sedona</title>' % title, head, count=1)
    h = h.replace('<meta property="og:url" content="https://comedylabsedona.com/">', '<meta property="og:url" content="https://comedylabsedona.com/%s">' % fn)
    body = ''.join(section(i) for i in ids)
    # the "Why" page already has its own heading in the section
    # Each section already carries its own heading; promote the first h2 to the page's h1.
    body = re.sub(r'<h2([^>]*)>(.*?)</h2>', r'<h1 class="h2like"\1>\2</h1>', body, count=1, flags=re.S)
    page = h + '<main class="subpage">\n%s</main>\n%s' % (body, foot)
    # In-page links (#id) that point to sections not on this page go back to the home page.
    present = set(re.findall(r'\sid="([^"]+)"', page))
    page = re.sub(r'href="#([\w-]+)"', lambda m: m.group(0) if m.group(1) in present else 'href="index.html#%s"' % m.group(1), page)
    (site / fn).write_text(page)
    print('built', fn, len(page))
