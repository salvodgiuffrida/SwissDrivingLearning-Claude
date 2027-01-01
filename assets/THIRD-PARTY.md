# Third-party material

- Sign artwork in `signs.json` (all codes that do not start with `x-`): npm package `@road-signs/ch` 0.1.2 by Karl Norling, declared licence MIT, https://github.com/karlnorling/road-signs. The drawings come from Wikimedia Commons, category "SVG road signs in Switzerland".
- Font Istok Web: SIL Open Font License, see `istok-LICENSE.txt`.
- `three.min.js`: three.js 0.188.0, MIT licence, see `three-LICENSE.txt`. Bundled with esbuild from the parts the simulator uses.
- `qrcode.min.js`: qrcode-generator 2.0.4, Copyright (c) 2009 Kazuhiko Arase, MIT licence (text below). Bundled with esbuild.

`sim.bin` (made by `tools/make-assets.mjs`) contains changed (reduced, repacked, partly recoloured) versions of:

- Surfaces: ambientCG (CC0 1.0): Asphalt015, Road012A, Grass004, RoofingTiles012A, RoofingTiles013A, PaintedPlaster017. Poly Haven (CC0 1.0): leafy_grass, gravel_floor_02, snow_02.
- Skies: Poly Haven (CC0 1.0): kloofendal_48d_partly_cloudy_puresky, kloofendal_overcast_puresky.
- Cars longnote, broadside and skipjack: github.com/zuujis-cc0/free-game-assets-cars (CC0 1.0).
- People, roe deer and walking movements: Microsoft Rocketbox, Copyright (c) 2020 Microsoft, MIT licence.
- Trees: made with @dgreenheck/ez-tree 1.1.0 and its bark and leaf pictures, Copyright (c) Daniel Greenheck, MIT licence.

MIT licence, for the last two and `qrcode.min.js`:

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
