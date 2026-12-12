# Jan 1 launch

Until January 1, 2027 the home page (`site/index.html`) is a "doors open January 1" teaser
with an email sign-up that posts to the same Brevo form as the full site's "Get the updates" form.

`index.full-site.html` here is the full home page, saved untouched. It is outside `site/`,
so it is not published.

**To launch on January 1:** copy `launch/index.full-site.html` over `site/index.html`, commit, push to `main`.
The other pages (fund, seat, lines, budget, thanks) were never removed and still work by direct link.

## VIP links
`site/vip-edf83bf0.html` is the full home page with a "VIP preview" bar and `noindex`.
Give each VIP their own link by adding `?for=Their Name`, for example
`https://comedylabsedona.com/vip-edf83bf0.html?for=Sarah%20Jones`. The bar greets them by name,
and their "Get the updates" first name is filled in. Once a browser has opened a VIP link,
the teaser sends that browser straight to the full site. Delete the VIP file on January 1.
