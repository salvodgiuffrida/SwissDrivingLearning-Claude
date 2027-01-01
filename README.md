# Swiss driving theory

Offline study app for Swiss driving rules and signs, in English, German and Italian, with lessons, quizzes, short videos and a driving simulator seen from the driver's seat.

- `content/` lessons, signs, questions and interface texts. Every text is a row `[en, de, it]`. Edit here to change content.
- `src/` the app itself (plain JavaScript and CSS, no dependencies), `assets/` sign artwork, font, icons.
- `node build.mjs` writes `dist/swiss-driving-theory.html` (one file, open it in a browser) and `docs/`, the website version. Any static web host can serve `docs/`. Opened once on a phone, it can be added to the home screen and then works offline.
- `src/sim/` the driving simulator (three.js): `engine.js` geometry and traffic, `look.js` surfaces, trees, vehicles and people, `kit.js` roads, signs and pass/fail checks, `scenarios.js` the 78 situations, `game.js` car, camera and sequence. `src/drive.js` is its screen: list, side panel, notifications, videos. Texts are in `content/scenarios.js`.
- `node tools/test-scenarios.mjs` drives every situation with an automatic driver: correct driving must pass, careless driving must fail, and the long drive must finish. Run it after any change in `src/sim/`.
- `node tools/make-videos.mjs [ids]` renders the videos in `assets/videos/` from the simulator. Run it for a situation whose scene changed, then build. Both tools need Playwright, the videos also ffmpeg.
- `assets/sim.bin` holds the textures and models of the simulator. `tools/make-assets.mjs` made it from the free sources named in `assets/THIRD-PARTY.md` (the source files are not in this repository). `assets/three.min.js` is `tools/three-entry.mjs` bundled with esbuild (`--bundle --minify --format=iife --global-name=THREE`).
- `tools/draw-signs.mjs` redraws the simplified signs. Run the build after it.

Progress is stored in the browser under question and situation ids. Do not rename existing ids.

Sync between devices (website only): `src/sync.js` in the app, `worker/sync.js` on Cloudflare, set up by `wrangler.jsonc`. Each sync code has its own small SQLite database (a Cloudflare Durable Object, free plan), created on first use. Nothing needs to be set up by hand. The app sends its progress to `/api/sync` and gets the merged result back; the newest result wins for each question, situation and lesson, mock exams are added together. New kinds of progress need a key in `syRows`/`syApply` and in `valid` of the worker. Do not delete the `v1` migration or rename `SyncStore`: that would lose the stored progress. Try it locally with `npx wrangler dev` and test it with `node tools/test-sync.mjs` (needs Playwright; starts its own local server).

The website saves the videos for offline use in the background after the first visit. The single file contains them.

On phones and weaker computers the simulator uses smaller textures and fewer details.

The simulator is a simplification: speeds, distances and traffic are tuned for practice, and some thresholds (for example the 1.25 s that count as following too closely) are set by this app, not by law.

Sources: VRV as of 1 April 2026 (lexfind.ch), SSV as of 1 October 2026 (juriup.ch) including the revision of 1 July 2026, SVG as of 1 July 2026, an older SSV copy for the road markings, ASTRA rule changes 2026/2027, TCS brochures 2026 for sign names, marking pictures and priority rules, Canton of Zurich and Lucerne for penalties and exam format.
Tram rules (SVG 38, VRV 25 and 45) were read on 2026-12-31 in the VRV text, two Federal Court decisions (BGE 90 IV 257, 107 IV 138) and the TCS brochure on priority. The limit of 20 km/h beside a tram stop with an island is this app's choice.
Audited on 2026-12-29 by a separate agent against these sources. Not confirmed in the law text: stopping-distance rule of thumb, 15-minute nap, 1.5 m gap for cyclists, passing the stop line for an ambulance, transition rules for old signs. Law text was read through a summarising tool, not Fedlex itself.
Coverage check on 2026-12-31 against the exam syllabus (VZV Annex 11, version from 1 January 2027, justement.ch), the sign ordinance (SSV, version of 1 October 2026) and the UVEK ordinance on special markings: 291 signs, plates, markings and devices, 15 lessons, 128 rule questions, 78 situations. Left out on purpose: hiking, cycle-route, mountain-bike and tourist signposts (4.50.3-6, 4.51.x, 4.52.x), leisure and facility symbols from 5.32 to 5.73 without meaning for drivers, the vertical variant of the St Andrew's cross. Only in lessons and questions, not in the simulator: reversing on steep narrow roads, horses, first aid, alcohol, papers, loading, towing, accidents. The 60 km/h limit in the rain situation is this app's choice.
Sign numbers: service signs moved to 5.58-5.66 on 1 July 2026. 1.29 now means helicopters. 1.17 was repealed in 2016.
Sign artwork: npm package @road-signs/ch 0.1.2 (MIT), from Wikimedia Commons. Entries whose artwork code starts with `x-` are own simplified drawings. Font: Istok Web (SIL Open Font License).
Third-party licences: `assets/THIRD-PARTY.md`.
