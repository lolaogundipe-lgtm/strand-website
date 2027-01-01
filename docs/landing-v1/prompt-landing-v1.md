# Prompt: Strand landing page v1 (Concept A, Chrome Instrument)

Run this in Claude Code in the `strand-website` repo (the site at strandhair.app). Put this kit in the repo at `docs/landing-v1/` first, so the paths below resolve.

---

You are rebuilding Strand's marketing site in the `strand-website` repo. Today it is one static `index.html` in an old brand (Fraunces, DM Mono, green and mauve) that asks people to join a waitlist. Strand is now a public iPhone beta on TestFlight with a new brand. Replace the page with the approved design below. This is a rebuild, not a restyle: don't keep the old markup, classes, palette or copy.

## Source of truth

- `docs/landing-v1/reference/index.html`: the home page as a static reference mockup. Copy, type, colours, spacing, section order and behaviour come from here. Open it in a browser next to your build.
- `docs/landing-v1/reference/research.html`: the `/research` screener (phone and desktop layouts, conditional logic).
- `docs/landing-v1/assets/`: phone screens (webp), wordmark SVGs (black, bone, blue), app icons, `og-image.png` (1200×630), `qr-placeholder.svg` (replace, see below).
- `docs/landing-v1/fonts/`: Barlow 300/400/500 and Geist Mono variable (woff2) with their SIL OFL 1.1 licences. Both fonts are free for web use.
- `docs/landing-v1/apps-script/Code.gs`: the email endpoint. Lola deploys it herself; you only call it.

The reference files are mockups: rebuild them as clean, maintainable production code. Where the reference and this prompt differ, this prompt wins.

## Keep the stack

Plain HTML, CSS and a little vanilla JavaScript, no framework and no build step. Pages:

- `/` → `index.html`
- `/beta/` → `beta/index.html`: the install steps as a page (same content as the install sheet), device-aware. QR codes and social links point here.
- `/research/` → `research/index.html`: the research screener. Add `<meta name="robots" content="noindex">`.
- `privacy.html`: keep the page, rewrite its content (below).
- `404.html`: wordmark, one line, link home.

Files: `css/tokens.css` (brand tokens as CSS custom properties, light mode only), `css/site.css` (components), `js/site.js`, `js/research.js`, `js/analytics.js`, `site.config.js`, `assets/`, `fonts/`. Copy assets and fonts from `docs/landing-v1/` into the site folders; don't serve them from `docs/`.

## One config file

`site.config.js` sets `window.STRAND_CONFIG` with:

- `TESTFLIGHT_URL`: the public TestFlight link. Leave `'TESTFLIGHT_PUBLIC_LINK'` as the placeholder; Lola fills it in. The link must appear nowhere else in the repo.
- `TESTFLIGHT_APP_URL`: `https://apps.apple.com/app/id899247664` (TestFlight on the App Store).
- `WEB_APP_URL`: the web version of Strand for Android. Placeholder `'WEB_APP_URL'`; Lola will give the address.
- `FORMS_ENDPOINT`: the existing Google Apps Script `/exec` URL from the current `index.html` (`WAITLIST_ENDPOINT`). Keep the same URL.
- `MIXPANEL_TOKEN`: placeholder `'MIXPANEL_TOKEN'`. Lola adds the token from the app's Mixpanel project.
- `CONTACT_EMAIL`: placeholder `'CONTACT_EMAIL'`. Don't keep hello@strand.app; Lola will confirm the address.

If a placeholder is still unset at runtime, hide the control that needs it (for example, no "Open in TestFlight" button) and log one console warning. Never ship a dead link.

## Brand rules

- Fonts: Barlow (`--font-sans`) for everything, Geist Mono (`--font-mono`) only for labels. Self-host with `@font-face` and `font-display: swap`; preload Barlow 300 and 400. Remove Google Fonts.
- Weights 300, 400, 500 only. Even sizes only, 12px is the smallest text anywhere. Display caps (Barlow 300, uppercase, .03em tracking) for headlines; Geist Mono labels are uppercase 12px with .08em tracking. Write copy in sentence case in the markup and uppercase with CSS.
- Colours: bone `#F2F2F0` page, ink `#0A0A0A` text, `#6B6B67` secondary text on light, rinse blue `#2F4BFF` for the one main button, `#2238D6` for blue text and focus rings, `#6F84FF` blue text on dark, the chrome gradient `linear-gradient(135deg,#FFFFFF 0%,#8C8C8C 32%,#F0F0F0 52%,#7A7A7A 78%,#D8D8D8 100%)`, borders `#E2E2DE` (decorative) and `#8A8A86` (controls). Light mode leads; don't add a dark theme.
- The wordmark is the SVG file. Never set "STRAND" in a font as the logo.

## Home page (`/`)

Build every section of the reference in order: sticky header, hero with the Home screen on the chrome disc, "Built for real wash days" routine picker, the wash day loop (Log with the working coin demo, Plan, Learn), habits, the dark "Also in Strand" band with the privacy line, Join (install steps, QR card, research group card, updates form), Questions, the chrome close and the footer.

Copy rules: use the reference copy word for word. It only describes what the app does today. Don't add features, numbers, testimonials, ratings, press or a launch date.

### Calls to action, by device

Detect once in `js/site.js`: iPhone (`/iPhone|iPod/`), Android (`/Android/`), everything else is desktop (including iPad and Mac, since the app is iPhone only).

- iPhone: buttons read "Get the beta" and open the install sheet: step 1 "Open the App Store" (`TESTFLIGHT_APP_URL`), "Already have TestFlight? Skip to step 2", step 2 "Open in TestFlight" (`TESTFLIGHT_URL`), then "Open Strand and log your last wash day". Footnote: needs iOS 16 or later.
- Android: buttons read "Open Strand on the web" and open the Android sheet: open `WEB_APP_URL` in Chrome, then Add to Home screen from Chrome's menu. Offer "Email me beta updates".
- Desktop: buttons read "Send to my iPhone" and open the desktop sheet: a QR code and "Email me the link".
- The header button always reads "Get the beta".
- Use a native `<dialog>` for the sheet: focus moves into it, Escape and the Close button close it, focus returns to the button that opened it, the page behind doesn't scroll. It sits at the bottom on phones and centred on wider screens.
- Without JavaScript, every button is a normal link to `/beta/`.

### QR code

Generate a real QR code as a static SVG for `https://strandhair.app/beta/?src=qr`, with a widely used QR library run once locally, and commit only the SVG (`assets/qr-beta.svg`). Don't ship a QR library to the browser. Check that it scans with an iPhone camera.

### Routine picker and coin demo

- Routine picker: four toggle buttons with `aria-pressed`; the line below changes and is announced with `aria-live="polite"`.
- Coin demo in the Log beat: tapping the chrome coin switches it to SAVED / Sunday reset, shows "Wash day saved. 6 wash days in a row." on a dark toast with Undo; Undo or a second tap resets it. Keep "A demo. Nothing is saved." under it. A short press scale is fine; with `prefers-reduced-motion: reduce` there is no motion at all.

### Forms

All forms post JSON as `text/plain` to `FORMS_ENDPOINT` (so there's no CORS preflight), with a `list` field and the visitor's `source` (see Analytics). The endpoint answers `{ ok: true }` or `{ ok: false, error }`.

- Updates form (Join section): email plus one unticked box "Email me Strand news and beta updates." The box is required for this form; say so in the error if it's missing. `list: 'updates'`, or `'android'` when the visitor is on Android.
- "Email me the link" (desktop sheet and QR card): email only, `list: 'send_link'`. Success text: "Sent. Open it on your iPhone."
- Every form: a visually hidden honeypot input named `company`; a real `<label>`; `autocomplete="email"`; inline validation on submit, not while typing; a loading state that disables the button and keeps its width; success and error messages in an `aria-live` region; a retry on error. Never send an email address to analytics.

## Research page (`/research/`)

Follow `reference/research.html` and the desktop boards on the concept canvas (https://claude.ai/artifact/94cfAXoRhXJeydbB1CqEyG, rows "Before and after" and "Join the research group on desktop").

- Phone: one column, one question per screen, "Question N of 6" in the header.
- Desktop (900px and up): two columns. Left: what the 4 weeks involve and six progress bars that fill as questions are answered. Right: a white card with the current question and options in two columns. On question screens, number keys 1 to 6 pick an option when focus isn't in a text field.
- Questions, options and logic exactly as in the reference. Android or an older iPhone goes to the "Use Strand on the web" screen. "Not sure", "Longer ago", or "No set routine" with "Rarely" goes to "Thanks for telling us" and the open beta, never a rejection. Everyone else gets the email step.
- Email step: email, the research consent box (required, unticked), and a separate optional marketing box. Post `{ list: 'research', email, answers, segment, research_consent: true, marketing_consent, source }`. Segment is computed in the browser: `memory_only` if tracking is Memory or I don't, else `experimenter` if they try something new most wash days or about monthly, else `core`.
- "You're in": on iPhone, the three install steps with the account step highlighted and "Open in TestFlight". On desktop, the QR code and "open the welcome email on your phone" instead of the TestFlight button.
- Move focus to each new screen's heading. Back returns to the previous question with its answer kept.

## Analytics (`js/analytics.js`)

- If the site is hosted on Vercel, add Vercel Web Analytics (cookieless). Check the hosting first; if it isn't Vercel, skip it and say so in the PR.
- Mixpanel, same project as the app: load the official browser snippet only when `MIXPANEL_TOKEN` is set. Init with `{ disable_persistence: true, ip: false, track_pageview: false }` (no cookies or local storage) and register `{ platform: 'web_marketing', device_class }`. No identify, no people profiles, no emails.
- `source`: on first page load read `utm_source`, `utm_campaign` and `src` from the URL (plus `document.referrer` host) and keep them in `sessionStorage` for the visit. Send them with every event and every form.
- Events: Landing Page Viewed; Section Viewed (hero, picker, loop, habits, also, join, faq; once each, via IntersectionObserver); Demo Interacted (coin_tapped, routine_selected); Beta CTA Clicked (location, device_class); Install Sheet Opened; TestFlight Step Clicked (get_testflight, skip_to_invite, open_invite, open_web_app); Link Email Requested; Email Signup Submitted, Succeeded, Failed (list); Research Screener Started, Question Answered (question id and answer), Completed (outcome: fit, open_beta, web_app; segment); FAQ Opened (question). Track with `data-` attributes so markup stays readable.
- Analytics must never block the page or a link: fire and forget.

## Privacy page

Rewrite `privacy.html` for the site (the app's own policy lives in the app). Cover, in plain words: the three email lists and what each is for (updates and Android news, a one-time install link, the research group), that research and marketing consent are separate and either can be withdrawn by replying to any email or writing to `CONTACT_EMAIL`, what the research group links (screener answers to the Strand account with the same email), site analytics (Vercel Web Analytics if used, Mixpanel without cookies or emails), and that Strand doesn't sell personal information or use it for third-party advertising. Date it. Use `CONTACT_EMAIL`.

## Metadata and performance

- Title "Strand: the wash day tracker for iPhone", the meta description from the reference, canonical `https://strandhair.app/`, Open Graph and Twitter card tags with `assets/og-image.png` (1200×630) and alt text, `theme-color` `#F2F2F0`, favicons and `apple-touch-icon` from the app icons. A `manifest.json` isn't needed.
- Every `<img>` has `width`, `height` and meaningful `alt` (copy the reference alt text); images below the hero use `loading="lazy"`; the hero phone gets `fetchpriority="high"`.
- No layout shift from fonts or images. No third-party requests except Mixpanel and Vercel Analytics.

## Accessibility (WCAG 2.2 AA)

Semantic landmarks and one `<h1>` per page; headings in order; visible `:focus-visible` ring in `#2238D6`; every target at least 44×44px; text contrast 4.5:1 (3:1 only at 24px and up); no text under 12px; real buttons and links only; `prefers-reduced-motion` respected everywhere, including smooth scrolling; the page works at 320px wide and at 200% zoom with no horizontal scroll; forms announce errors and success.

## Check your work before the PR

1. Screenshot the home page and `/research/` at 320×568, 390×844 and 1440×900, next to the reference files at the same sizes, and fix differences in type, spacing and colour.
2. Walk every path with the keyboard only: install sheet on each device type (emulate iPhone, Android and desktop user agents), the routine picker, the coin, all forms, and every screener branch.
3. Run a Lighthouse accessibility and best-practices pass and fix anything below 100 that's in your control.
4. Submit each form once with a test address to the live endpoint and show the result (or, if the new Apps Script isn't deployed yet, show the request body).
5. Confirm no console errors, no placeholder values visible on the page, and no TestFlight link outside `site.config.js`.

Open one pull request on a new branch. In the description: Before and After screenshots (phone and desktop), the list of placeholders Lola must fill, whether Vercel Analytics was added and why, and anything you couldn't match from the reference. Don't merge it.
