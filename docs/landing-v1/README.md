# Strand landing kit v1 (Concept A)

Put this folder in the `strand-website` repo as `docs/landing-v1/`, then run `prompt-landing-v1.md` in Claude Code.

- `prompt-landing-v1.md`: the Claude Code prompt.
- `reference/index.html`: home page reference mockup (open in a browser).
- `reference/research.html`: research screener reference (phone and desktop).
- `assets/`: phone screens, wordmarks, app icons, Open Graph image, QR placeholder.
- `fonts/`: Barlow and Geist Mono (SIL OFL 1.1, licences included).
- `apps-script/Code.gs`: the email endpoint. Deploy it yourself as a new version of the existing web app, and set the script properties it lists.

Before it goes live, fill in `site.config.js`: the public TestFlight link, the web app address for Android, the Mixpanel token and the contact email.

Design canvas: https://claude.ai/artifact/94cfAXoRhXJeydbB1CqEyG
Strategy doc: https://claude.ai/artifact/A5TgHuoWeQ7Tah7A7bvb8k
