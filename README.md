# Swiss driving theory

Offline study app for Swiss driving rules and signs, in English, German and Italian, with lessons, quizzes, short videos and a driving simulator seen from the driver's seat.

- `content/` lessons, signs, questions and interface texts. Every text is a row `[en, de, it]`. Edit here to change content.
- `src/` the app itself (plain JavaScript and CSS, no dependencies), `assets/` sign artwork, font, icons.
- `node build.mjs` writes `dist/swiss-driving-theory.html` (one file, open it in a browser) and `docs/`, the website version. GitHub Pages can serve `docs/` directly. Opened once on a phone, it can be added to the home screen and then works offline.
- `src/sim/` the driving simulator (three.js): `engine.js` geometry, vehicles and traffic, `kit.js` roads, signs and pass/fail checks, `scenarios.js` the 63 situations, `game.js` car, camera and sequence. `src/drive.js` is its screen: list, side panel, notifications, videos. Texts are in `content/scenarios.js`.
- `node tools/test-scenarios.mjs` drives every situation with an automatic driver: correct driving must pass, careless driving must fail, and the long drive must finish. Run it after any change in `src/sim/`.
- `node tools/make-videos.mjs [ids]` renders the videos in `assets/videos/` from the simulator. Run it for a situation whose scene changed, then build. Both tools need Playwright, the videos also ffmpeg.
- `tools/draw-signs.mjs` redraws the simplified signs. Run the build after it.

Progress is stored in the browser under question and situation ids. Do not rename existing ids.

The website saves the videos for offline use in the background after the first visit. The single file contains them.

The simulator is a simplification: speeds, distances and traffic are tuned for practice, and some thresholds (for example the 1.25 s that count as following too closely) are set by this app, not by law.

Sources: VRV as of 1 April 2026 (lexfind.ch), SSV as of 1 October 2026 (juriup.ch) including the revision of 1 July 2026, SVG as of 1 July 2026, an older SSV copy for the road markings, ASTRA rule changes 2026/2027, TCS brochures 2026 for sign names, marking pictures and priority rules, Canton of Zurich and Lucerne for penalties and exam format.
Audited on 2026-12-29 by a separate agent against these sources. Not confirmed in the law text: stopping-distance rule of thumb, 15-minute nap, 1.5 m gap for cyclists, passing the stop line for an ambulance, transition rules for old signs. Law text was read through a summarising tool, not Fedlex itself.
Sign numbers: service signs moved to 5.58-5.66 on 1 July 2026. 1.29 now means helicopters. 1.17 was repealed in 2016.
Sign artwork: npm package @road-signs/ch 0.1.2 (MIT), from Wikimedia Commons. Entries whose artwork code starts with `x-` are own simplified drawings. Font: Istok Web (SIL Open Font License).
Third-party licences: `assets/THIRD-PARTY.md`.
