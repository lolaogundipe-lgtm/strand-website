# strand-website

The Strand marketing site, [strandhair.app](https://strandhair.app). Plain HTML, CSS and JavaScript, hosted on Vercel with no build step.

- `site.config.js`: every link, token and address that can change. A value left as its all-capitals placeholder hides whatever needs it.
- `/` home, `/beta/` install steps (QR codes point here), `/research/` research screener, `privacy.html`, `404.html`
- `css/tokens.css` brand tokens, `css/site.css` components, `css/research.css` the screener
- `js/site.js` shared behaviour and forms, `js/research.js` the screener, `js/analytics.js` analytics
- `docs/landing-v1/` the approved design and the form endpoint (`apps-script/Code.gs`). Not deployed.

The install panels are written out in both `index.html` (the sheet) and `beta/index.html`. Change them together.

To run it locally, from this folder: `python3 -m http.server 8000`, then open http://localhost:8000.
