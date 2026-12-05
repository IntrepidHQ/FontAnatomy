# Craydl Type Co. — one TypeProject, variable remixes and motion specimens

A working, responsive implementation of the Craydl type foundry, isolated in `craydl/`. It does not touch the existing Brainstem app.

The product now has:

- **Three six-family packs** — 18 Craydl-named remixes and proof families.
- **A studio-first front door** — `/` is now the Craydl workbench. The storefront lives at `/storefront`.
- **Pack-specific cart, checkout, order and ZIP delivery.**
- **A shared TypeProject** — base or merge source, 17 DNA controls, per-character edits, name and version history persisted across Base, Merge, Bench, Custom and Motion.
- **A studio-first workbench** at `/` — current project, specimen and the five main paths: Brief, Base, Preview, Canvas, Export. The storefront is `/storefront`.
- **A full anatomy atlas** — 38 editable parts with per-font notes in Anatomy.
- **A floating live type preview** — a rounded, pannable, pinch-zoomable iOS-style card that appears when the Studio is scrolled.
- **A Base Remix studio** that starts from eight Google/OFL bases and downloads a new static OTF.
- **An original studio family** — Craydl Aperture, drawn from Craydl geometry, with a design brief, four proof styles and a release gate.
- **A variable remix compiler** — real CFF2 variable families for Kessel, Vantage and Quarto, with DNA baked in and axes preserved.
- **A Font Brief** — personality buttons, a sans→elegant→classical × mono/proportional matrix, and a clean **reference-master engine** built from actual Inter, Anybody, Instrument Serif and Baskerville outlines with Squeeze, Bloat and weight tweaks. No Craydl Geometry option.
- **A Preview Studio** — export six editorial specimen templates as PNGs from any project, merge child, Brief result or Craydl proof.
- **A Motion Canvas** where you add type, write preview copy, apply any of ten motions, and press Play to preview it.
- **A Motion Lab** that shows the fonts under ten purpose-built React Bits animation patterns, mapped to specific type traits.
- **A Project Library** that stores snapshots and exports from the same project, including saved merge children.
- **A Type Bench** with direct handles that write to the same project.
- **The Type Anatomy reference**, now set in Inter or Baskerville and previewing every Google base font with an Aa specimen.
- **A font QA gate** — proof fonts can ship as proof; release eligibility requires coverage, punctuation, Latin-1, kerning/GPOS, GSUB and metadata.
- **An honest proof storefront** — the existing packs are remix proof packs, not production families, and the original is not in the storefront.

## Run

```bash
cd craydl
npm install
npm run dev
```

Build and proof checks:

```bash
npm run build
npm run build:proof   # single proof OTF + QA
npm run build:original # Craydl Aperture original studio proof
npm run test:proof
npm run build:pack    # all 18 family proofs + three beta ZIPs + preview CSS
npm run test:pack
npm run test:qa      # proof/release gate over public font directories
npm run build:variable # Kessel/Vantage/Quarto variable families (requires fonttools; see scripts/requirements-variable.txt)
```

`build:pack` writes the storefront preview OTFs to `public/fonts/craydl/`, the generated `public/fonts/craydl-packs.css`, and the three ZIPs to `public/pack/`.

## Routes

| Route | Screen |
| --- | --- |
| `/` | Storefront home, three-pack selector, actual generated font tiles, tester, founding counter |
| `/pack` and `/pack/:packId` | Pack-specific browser, specimen, glyph map, licence picker and cart |
| `/checkout` | Guest checkout, inline validation, error summary, prototype order |
| `/order` | Confirmation, number and real beta ZIP for the chosen pack |
| `/studio` | Three-step DNA onboarding |
| `/studio/remix` | Base Remix: the primary design mode, eight OFL bases, 17 vector controls and live OTF preview |
| `/studio/merge` | Font Merge: two OFL parents become a named third family with a 1:1 glyph map and a downloadable OTF; the child can be saved as the shared project |
| `/studio/brief` | Font Brief: questionnaire + sans/elegant/classical × thin/bold matrix + generated proof OTF |
| `/studio/preview` | Preview Studio: six specimen templates, four palettes, three formats, PNG export |
| `/studio/original` | Original 01: Craydl Aperture studio proof with design brief, four proof styles and a blocked release gate |
| `/studio/canvas` | Motion Canvas: add type, write preview text, apply a motion, tune it and press Play |
| `/studio/deck` | Retired; redirects to Base Remix |
| `/studio/motion` | Motion Lab: TextPressure, VariableProximity, CountUp, TrueFocus, ScrollVelocity, DecryptedText, CurvedLoop, WarpText, TechText and Pixelate |
| `/studio/morph` | Retired; redirects to Motion Lab |
| `/studio/bench` | Type Bench: direct handles, node-level point editing, multi-select alignment, per-character saves, versions and alphabet |
| `/studio/settings` | Project settings: working name, output family name, style name and the catalog/working/variable name map |
| `/studio/custom` | Project Library: versions, restore, live project preview and OTF download |
| `/studio/effects` | Effects Lab, canvas previews, proof-set scope, budgets, licence guard |
| `/studio/anatomy` | Type-anatomy reference, 34 terms, parameter-to-part map |
| `/studio/build` | Proof-font build log, QA record and OTF download |

The Studio is a direct demo route. Deck and Style Atlas are formally retired; their old URLs redirect to the shared Base and Motion modes. The same `TypeProject` state persists across Base, Merge, Bench, Project Library, Canvas and Motion.

## Three packs, eighteen families

The founding pack and the two newer packs are Craydl-named remixes. Each family has its own base, parameter set and renamed outline result. The storefront specimens load the actual generated OTFs through `public/fonts/craydl-packs.css`.

| Pack | Families | Beta ZIP |
| --- | --- | --- |
| **01 Founding Pack** | Kessel (Funnel) · Vellum (Instrument) · Corso (Syne) · Quarto (Bodoni) · Miel (Nunito) · Vantage (Anybody) | `Craydl-Founding-Proof-Pack-BETA.zip` |
| **02 Civic Index** | Marrowfield (Inter) · Tramline (Anybody) · Bulletin (Bodoni) · Kiosk (Syne) · Siren (Funnel) · Relay (Inter) | `Craydl-Civic-Index-Proof-Pack-BETA.zip` |
| **03 Field Notes** | Cairn (Instrument) · Fathom (Bodoni) · Larkspur (Nunito) · Quarry (Anybody) · Drift (Instrument) · Mossbank (Bricolage) | `Craydl-Field-Notes-Proof-Pack-BETA.zip` |

Each family is one static proof style in the beta. Kessel, Vantage and Quarto also have real variable builds. The production release is still planned as a full static family set, a complete variable family and a WOFF2 kit.

### Base remixes and licensing

The catalog is now a remix library rather than a claim that every outline was drawn from zero. Eight **SIL Open Font License 1.1** bases are hosted locally in `public/fonts/base/`:

Funnel Display · Instrument Serif · Bricolage Grotesque · Syne · Bodoni Moda · Nunito Sans · Anybody · Inter.

The base TTF is instantiated through its variable axes where available, then the selected vector controls are applied and the result is compiled as a **new Craydl-named family**. Base copyright, attribution and the OFL text travel with the beta ZIP (`BASE-ATTRIBUTION.txt`, `OFL.txt`).

Examples: **Kessel** starts from Funnel Display, **Vellum** from Instrument Serif, **Quarto** from Bodoni Moda, **Miel** from Nunito Sans. The Remix Studio, Bench and Project Library all read one shared `TypeProject`.

### Variable builds

The variable compiler lives in `scripts/build-variable.mjs` + `scripts/build-variable.py`. It generates master fonts through the same remix engine, then merges them with `fontTools.varLib` into CFF2 variable families. Three builds ship today:

| Family | Axes | DNA baked in |
| --- | --- | --- |
| **Craydl Kessel Variable** | `wght 300–800`, `wdth 75–125` | display skeleton, no serif |
| **Craydl Vantage Variable** | `wght 300–800`, `wdth 75–125` | 8° slant, wide display |
| **Craydl Quarto Variable** | `wght 400–900`, `opsz 8–72` | serif length/thickness, contrast, curve |

These are the actual fonts used by TextPressure and VariableProximity. They are not the base Google faces under a new name: the static DNA was applied to every master before merging. Install `fonttools` and run `npm run build:variable` to rebuild them. Base copyright and attribution are in `public/fonts/variable/BASE-ATTRIBUTION.txt`.

This is a deliberate base-font workflow, not a claim that the result is legally indistinguishable from the base. The family is renamed and modified, and a formal trademark/design clearance is still required before sale.

### Legacy proof engine

The older Craydl construction engine still compiles the static proof build and the Type Anatomy examples. It is no longer a design door for Custom or Bench; those now use the shared base-remix project. Deck and Atlas are retired.

## Font Merge — two parents, one child

`/studio/merge` combines two OFL/Google bases into a new static family:

- **A supplies the skeleton. B supplies per-glyph widths, proportions and actual serif fragments.**
- Every one of the 65 characters is mapped one-to-one; the child inherits A's drawing, B's per-glyph widths, and B's actual serif fragments where the skeleton is sans and the donor is serif.
- Native serifs are protected. If A is sans and B is serif, the serif trait is added once. A serif is never layered on another serif.
- The child is named, previewed with a live FontFace, and downloadable as a real OTF.
- **Save child to project** writes `project.merge` into the shared TypeProject. Project Library then shows the merge source, Canvas uses the child as its current project font, and the OTF export reads the same source. **Open Canvas** appears only after that save.
- The default **Reference outline** mode blends equal outlines where contour topology matches and falls back to the feature composite where it does not. The old feature composite remains available as a second mode. The interface states which method produced the child.

![Font Merge](preview/font-merge.png)

## Bezier handles — the point editor boundary is closed

The Type Bench no longer stops at polygon nodes. Select an anchor, press **Bezier**, and two tangent handles appear. Dragging either control writes a true cubic `C` command into the child OTF. Handles move with their anchor, save into `glyphEdits`, survive Undo/Redo, and are included by the compiler.

![Bezier handles](preview/bezier-handles.png)

## Pixelate — any face as a pixel cut

**Pixelate** is a Canvas and Motion Lab effect. It samples the real outline into a low-resolution alpha field and expands it by nearest-neighbour blocks. It is not a separate pixel font, so it keeps the source face's counters, spacing and rhythm.

![Pixelate](preview/motion-canvas-pixel.png)

## Annotated font view — per-font notes

The Anatomy page now opens with an **Annotated View** for every font in the app: Google bases, Craydl proofs, the current project, and the Craydl reinterpretation studies. It shows R/g/a in the selected font with metric guides and part callouts for stem, counter, bowl, shoulder, leg, junction, serif, aperture, eye, terminal, descender and tail.

The stage parses the selected font’s actual outline with opentype.js. Labels are anchored to computed glyph geometry; counters and eyes use the real hole contours, and other parts are clipped to the glyph path. Hover, focus or click a label to highlight that part. Labels are placed on left/right rails in collision-aware order.

Select a callout or a part chip, then write a note in the panel. Notes save automatically in localStorage under `craydl-anatomy-notes-v1`, keyed by font and part. **Export JSON** downloads the selected font’s notes.

## Font effects — squeeze, bloat, extrude

Base Remix has a new **FX** group and Type Bench has per-character **GLYPH FX**:

- **Squeeze X** changes the horizontal stress and therefore the vertical-stem thickness and thick/thin contrast.
- **Squeeze Y** changes the vertical stress and horizontal-stroke thickness from the baseline.
- **Bloat** expands the outline with a rounded offset.
- **Extrude depth / angle** unions stepped outline copies into a solid 3D silhouette. The Preview Studio also has a **3D extrude** image template that renders layered depth.

Every effect stack can target:

- **Stroke** — the filled letter.
- **Outline** — a hollow contour band.
- **Counter** — the closed counters and the open negative space inside the glyph convex hull, including the aperture below R and K. Counter effects rebuild the black letter from the changed negative space.

These controls are real outline operations, so they create a new OTF on the next proof build. Per-character values live in `glyphEdits[char].effects` and override the global FX values. They remain proof-only.

## Font Brief — answer, position, generate

`/studio/brief` is the questionnaire-led font maker:

- Seven design questions plus two detail toggles: use, voice, weight, width, contrast, terminal, optical size, mono and italic.
- The **matrix** runs horizontally from **sans → elegant hybrid → classical serif** and vertically from **thin → bold**. Mono is a separate system toggle.
- Answers set the initial point; dragging or arrow-keying the matrix changes the live generated proof.
- The preview is a real OTF from a reference master, not a live-traced Envato outline. The Brief produces a proof OTF and a QA report; release eligibility is still gated.

The reference cards below the generator analyse the submitted Envato fonts without bundling their files. They are a design vocabulary, not a copy source.

![Font Brief](preview/font-brief.png)

![Per-character FX](preview/glyph-fx.png)

![Global FX](preview/effects-panel.png)

![3D extrude](preview/preview-extrude.png)

## Preview Studio — specimen images, not just specimens

`/studio/preview` turns a font into a shareable image without opening Figma:

- **Poster:** oversized type, metadata, colour block.
- **Waterfall:** size ladder from display to caption.
- **Glyph set:** uppercase, lowercase, figures and punctuation grid.
- **Editorial:** headline, two-column body, folio.
- **Construction:** metrics, grid and skeleton lines.
- **Type test:** headline, text and detail registers.

It supports the current project, a saved merge child, a Brief result, Craydl Aperture and the Craydl proof families. Format is 4:5, 1:1 or 16:9; palettes are Paper, Ink, Sage and Clay; every output is a PNG.

![Preview Studio](preview/preview-studio.png)

## Original 01 — Craydl Aperture

The first original Craydl drawing system is in the Studio, not the storefront.

- **Brief:** a flared humanist display face for editorial interfaces, 28–96 px.
- **Voice:** quietly opinionated, open apertures, single flared terminal system.
- **System:** humanist skeleton, 540/1000 x-height, 700/1000 cap height, Regular / Medium / Semibold / Italic.
- **Proof:** 86 characters, generated as a studio proof; release eligibility is still gated.
- **Release gate:** blocked. 86 characters is enough for a display proof, not a production release. The gate requires Latin-1, production punctuation, GPOS/GSUB, class kerning and metadata.

The page is `/studio/original`. The family is available in Motion Canvas as **Aperture · original proof**, but it is deliberately absent from the storefront.

![Craydl Aperture](preview/original-aperture.png)

## QA gate

`src/engine/fontQa.js` separates **proof** from **release**:

- Proof requires a valid OpenType file, the basic Latin set and a basic proof image.
- Release requires 260+ glyphs, Latin-1, production punctuation, 300+ kern pairs, **GPOS**, **GSUB**, and non-zero underline/metadata.
- `scripts/qa-fonts.mjs` audits `public/fonts/craydl` and `public/fonts/original`.
- `scripts/build-pack.mjs` records the proof/release result in every font manifest.
- `FontQa` is shown in Project Library, Merge and the original family page.

Current storefront fonts are **PROOF ONLY**. The original is **PROOF ONLY** too. Neither is represented as a production release.

## Onboarding DNA handoff

Onboarding now writes directly into the shared project:

- voice maps to an OFL base;
- tension maps to serif axis, contrast, width, x-height, curve and spacing;
- serif length and bracket map to serif thickness and roundness;
- Base also consumes an older pending `craydl-dna` payload as a fallback.

A user who finishes the DNA steps arrives at Base with the same project, not defaults.

## Motion Canvas — write it, move it

`/studio/canvas` is the authoring surface the product was missing:

- Start with an empty canvas and click **Add type**. The preview-text field in the inspector takes focus.
- Choose any Craydl font, including the **current project** with its per-character edits.
- Choose a stage (Paper, Ink, Sage, Clay), size and alignment.
- Apply one of ten motions, tune its controls, then press **Play**. Pause returns to static type; Restart replays.
- The effect runs on the text you actually typed. It is not a fixed demo word.

The ten effects are the same components used by Motion Lab, including the real OGL/WebGL Warp lens. The Canvas uses the current project as a font option and supports the new muted stage themes.

![Motion Canvas](preview/motion-canvas.png)

### Base controls: scroll and locks

The Base Remix control rail is a fixed-height, scrollable panel. **Randomise unlocked** sits at the top and stays visible while the rail scrolls. Every parameter has a lock button; locked values are skipped by randomise and survive a reload. The lock state is stored in `craydl-param-locks`.

![Base locks](preview/remix-locks.png)

### Colour

The palette is still black, white and paper, with a muted gray-orange and gray-green layer:

- **Orange** — meters, link underlines, primary selection, active motion.
- **Green** — eyebrows, section planes, selected toggles, canvas accents.
- **Paper / Ink** — unchanged foundation.

![Home colour system](preview/home.png)

## Motion Lab — the specimen is the product

The primary presentation layer is now `/studio/motion`. Each effect is paired with the trait it proves, rather than being dropped in as decoration:

| Effect | Job in the specimen | Family shown |
| --- | --- | --- |
| TextPressure | variable width/weight/italic pressure | Craydl Kessel Variable (VF) |
| VariableProximity | optical-size serif under the pointer | Craydl Quarto Variable (VF) |
| CountUp | tabular figures and edition counters | Craydl Miel |
| TrueFocus | editorial reading rhythm | Craydl Vellum |
| ScrollVelocity | wide display marquee | Craydl Vantage |
| DecryptedText | technical QA/proof texture | Craydl Relay |
| CurvedLoop | slanted display on an arc | Craydl Siren |
| WarpText | true WebGL lens distortion | Craydl Quarto |
| TechText | geometric outline and metrics | Craydl Corso |

TextPressure and VariableProximity run on the actual Craydl variable families. Warp is now a real OGL/WebGL lens shader with radial magnification, chromatic refraction, ambient drift and click ripples; Tech selection is hover-driven and vertically centered. CountUp is a looping countdown in Motion. The arc specimen carries a longer phrase. The rest of the effects run on the static Craydl remixes. All effects respect reduced-motion preferences and are keyboard/screen-reader labelled.

The home page now carries a live specimen marquee and an animated founding counter, and the Studio navigation is grouped as one **Type Lab**: Base, Merge, Canvas, Bench, Export, with Motion, Custom, Effects and Anatomy as secondary tools; Deck and Atlas are retired redirects.

![Motion Lab](preview/motion-lab.png)

See [`REFACTOR.md`](REFACTOR.md) for the objective audit, the one-project target model and the remaining migration work.

## Shared TypeProject

`src/project/TypeProjectContext.jsx` is the single source of truth:

```
{ baseId, name, familyName, styleName, params, glyphEdits, merge, versions }
```

It persists to localStorage and is consumed by Base Remix, Type Bench, Project Library, Project Settings and the current-project chip in Motion. Parameter changes and snapshots in one mode are visible in the next. The old independent state stores are gone.

### Naming

There are now three deliberate names:

- **Catalog family** — the shipped static face, e.g. `Craydl Kessel`.
- **Working project** — the editable study, default `Kessel Study`.
- **Variable build** — a fixed-axis artifact, e.g. `Kessel VF` / `Craydl Kessel Variable`.

`/studio/settings` edits the working name, output family name and style name, and shows the full name map. That removes the “three Kessels” ambiguity.

### Base Remix

The Base editor writes the project. Its live preview is a static OTF compiled in the browser; for arbitrary parameters that is the honest live output. Three fixed-DNA variable families are downloadable from the same panel and power Motion. The 17 controls include an **Add serifs** amount that unions slab feet/top serifs onto a sans, stronger **Curve tension**, a visible **Roundness** outline, and a **Seed** that changes the jitter pattern.

![Base Remix](preview/base-remix.png)

### Project Library

`/studio/custom` is now the project library rather than a second generator: live FontFace preview from the shared project, active DNA summary, static OTF download, and snapshots with restore/delete. The old 14-control primitive studio is retired.

### Type Bench

`/studio/bench` draws the selected character from the **base source through the remix engine**. Seven direct handles write to the shared 17 controls; the full DNA remains in Base. Point Edit exposes every node of the selected contour: click or shift-click to multi-select, drag to move, align left/center/right/top/middle/bottom, Smooth, **Simplify** redundant points, or Curve-subdivide. **Undo/Redo** covers every edit; **Link characters** propagates a normalized curve drag to nearby normalized points in the other glyphs when enabled. Per-character overrides are stored in `glyphEdits` and included in the downloaded OTF. Versions and the alphabet follow the same project.

## Retired tools

`/studio/deck` redirects to Base; `/studio/morph` redirects to Motion. The Control Deck and Style Atlas components remain in the repository as historical reference but are not routed and not part of the primary product. The Style Atlas’s primitive engine is therefore formally retired rather than presented beside the production catalog.

## The proof engine


The catalog and Base/Bench use `src/engine/remix.js` and `src/engine/base-fonts.js`: OFL base loading, axis instancing, affine/serif transforms, Clipper outline offsets and CFF compilation. Variable output uses `scripts/build-variable.*` and `fontTools.varLib`.

The older construction engine in `src/engine/glyphs.js` still drives:

- `/studio/build` proof output.
- The anatomy examples.
- The historical control deck (`ControlDeck.jsx`, archived).

`proof-font.js` remains the proof compiler and browser FontFace validator.

Current proof output:

- 65 characters / 66 glyphs per font
- A–Z, a–z, 0–9, space, hyphen, period
- 942 contours and 7,900 points at Kessel defaults
- 26 basic kerning pairs
- OpenType/CFF, 1,000 UPM, cap 700, x-height 512, ascender 750, descender −250
- About 27.8 KB per OTF

## Beta pack delivery

`public/pack/` holds three real ZIPs. Each contains:

- Six OTFs
- `README.txt`
- Beta evaluation `LICENSE.txt`
- `BASE-ATTRIBUTION.txt` and `OFL.txt` for the OFL bases
- `manifest.json` with SHA-256, family, style, glyph count and kerning checks

The order page picks the ZIP from `lastOrder.packId`; Chromium and WebKit both downloaded it successfully. The three packs are roughly 84–109 KB zipped.

No payment is processed. The beta ZIP download is real; the production family set, complete variable family, WOFF2 kit, specimen PDF and production licence are still planned.

## What is implemented

- **Pack selection**: home volume cards, pack-specific routes, pack switcher on the pack page, pack-specific cart name/price and checkout summary.
- **Pack-specific order**: buyer number is derived from the pack's claimed count; the ZIP link is pack-specific.
- **Actual previews**: 18 generated OTFs loaded via `@font-face`; the catalogue, tester, pack browser and order specimen use them.
- **Base Remix**: eight OFL Google bases, 17 vector controls including a serif toggle, renamed downloadable OTF, live FontFace preview and OFL attribution. This is now the primary design door, not the legacy Control Deck.
- **Variable builds**: Kessel, Vantage and Quarto compile to real CFF2 variable families with `wght`/`wdth`/`opsz` axes and fixed DNA across masters.
- **Project Library**: live shared project preview, version save/restore, OTF download and active DNA summary.
- **Per-character edits**: point changes are stored in `glyphEdits` and included in the compiled OTF.
- **Undo/redo**: the shared project keeps an 80-step history; Base and Bench expose Undo/Redo.
- **Point tools**: multi-select, alignment, Smooth, Simplify (remove redundant points), Curve subdivision, Linked Characters and per-character saves.
- **Naming settings**: working name, output family and style are editable at `/studio/settings`.
- **Accessibility**: visible focus, labelled controls, adequate mobile target sizing, error summary and focus transfer, modal trap, skip link, reduced motion, no colour-only state.
- **Responsive**: no horizontal page overflow at 320, 390, 768 or 1440 on home, packs, Base, Bench, Project Library, Motion, checkout, order, proof and anatomy.
- **Retired tools**: Control Deck and Style Atlas redirect to Base and Motion; their components are archived, not routed.
- **Type Bench**: direct handles on the shared project, node point editing, shift multi-select, alignment tools, smooth/simplify/curve subdivision, per-character saves, undo/redo, optional linked-character edits, versions and alphabet.
- **Base-remixed catalog**: Kessel from Funnel, Vellum from Instrument, Quarto from Bodoni, Miel from Nunito, and the remaining families from the other OFL bases.
- **Motion Canvas**: empty canvas, add-type flow, preview-text field, font/stage/size controls, ten motions, Play/Pause/Restart and muted stage palettes.
- **Motion Lab**: ten effects, purpose-matched to family traits, with an OGL/WebGL Warp lens, GSAP-driven Tech hover, a looping countdown, Pixelate and reduced-motion behaviour.
- **Studio**: Anatomy, Effects Lab and build/QA page.

## What is intentionally simulated or incomplete

- **The production pack is not built.** The beta is six proof faces per pack; it has no accents, extended punctuation, GPOS class kerning, OpenType features, hinting, fontbakery/OTS pass, a full variable family set or WOFF2 kit. The point editor now has true cubic tangent handles on selected anchors, but it is still an outline editor, not a full production pen tool with per-segment drawing and non-destructive corner modes.
- **The Effects Lab previews are canvas approximations.** Production needs one vector effect implementation in Python + skia-pathops/fontTools.
- **Checkout is a demo.** No payment is processed and no card data is sent.
- **Arbitrary variable export from the browser** is not serverless. The three shipped variable families are build-time output; a server-side job is the next step for arbitrary projects.
- **The production faces do not exist yet.** The beta proves the engine and pack pipeline; it is not a production release.
- **No legal clearance has been run.** The catalog now uses OFL bases; renaming and modification are not the same thing as trademark or design clearance.

## Verification

- `npm run test:proof` passes: 66 glyphs, 65-character cmap, lowercase, 26 kern pairs, finite outlines, positive advances, vertical metrics, name table.
- `npm run test:pack` passes for all three packs; all 18 OTFs pass the proof gate and are correctly marked release-blocked.
- `npm run test:qa` passes: storefront proof files pass proof QA; original studio proof files pass proof QA; release-ready files: 0.
- `unzip -t` passes on each beta ZIP.
- Browser downloads were verified in Chromium and WebKit.
- `fc-query` reports `Craydl Proof`, the correct style and `charset=20 2d-2e 30-39 41-5a 61-7a`.
- `fontkit` applies `AV` and `To` kerning in the generated files.
- Axe WCAG 2.2 AA: **0 violations** on home, Motion Lab, Base Remix, Project Library, Type Bench, Project Settings, all pack pages, anatomy, proof build, checkout, order, cart and export guards (desktop and mobile where applicable).
- No horizontal overflow at 320, 390, 768 or 1440 on the pack/storefront/custom pages.
- Base Remix OTF downloads were exercised with Funnel Display and Instrument Serif bases; the generated files parse with 66 glyphs and 65 characters.
- Motion Lab, Base, Project Library, Bench and Settings pass axe with 0 violations and no horizontal overflow at 390 and 320 px.
- Project Library OTF download, snapshot save/restore and shared Base → Bench → Custom state were exercised in a real browser.
- Type Bench direct-handle drag and arrow-key stepping were exercised.

## Reference screenshots

Final captures are in `preview/`:

- `preview/home.png` — three-pack home with the muted orange/green colour planes
- `preview/motion-canvas.png` — Motion Canvas in Play preview
- `preview/motion-canvas-empty.png` — Add type empty state
- `preview/motion-canvas-mobile.png` — Canvas at mobile
- `preview/font-merge.png` — Font Merge child in progress
- `preview/original-aperture.png` — Craydl Aperture original studio proof
- `preview/font-brief.png` — questionnaire and sans/elegant/classical matrix
- `preview/preview-studio.png` — Preview Studio poster output
- `preview/preview-waterfall.png` — Preview waterfall
- `preview/preview-editorial.png` — Preview editorial spread
- `preview/preview-glyph-set.png` — Preview glyph grid
- `preview/preview-mobile.png` — Preview Studio at mobile
- `preview/anatomy-fonts.png` — Anatomy with all Google font options
- `preview/anatomy-peek.png` — floating type preview while scrolled
- `preview/advanced-menu.png` — collapsed Advanced menu
- `preview/pack-qa.png` — proof-only storefront QA marker
- `preview/font-brief-mobile.png` — Font Brief at mobile
- `preview/remix-locks.png` — Base controls with locks and scrolling
- `preview/bezier-handles.png` — true cubic tangent handles
- `preview/motion-canvas-pixel.png` — Pixelate effect
- `preview/onboarding.png` — live vector DNA preview
- `preview/home-mobile.png`
- `preview/home-civic.png` — home switched to Civic Index
- `preview/pack.png` — Founding Pack browser
- `preview/pack-civic.png` — Civic Index browser
- `preview/pack-civic-mobile.png`
- `preview/custom-project.png` — shared Project Library
- `preview/type-bench-project.png` — direct handles on the shared project
- `preview/point-editor.png` — vector point editor with alignment, undo/redo, simplify and Linked Characters
- `preview/settings.png` — naming settings
- `preview/motion-lab.png` — ten-effect Motion Lab
- `preview/motion-lab-mobile.png`
- `preview/base-remix.png` — Google base remix studio
- `preview/base-remix-mobile.png`
- `preview/base-remix-serif.png`
- `preview/order.png` — pack-specific delivery
- `preview/order-mobile.png`
- `preview/checkout.png`
- `preview/anatomy.png`
- `preview/anatomy-mobile.png`
- `preview/proof-build.png`
- `preview/proof-font.png`

## Motion credits

Effect patterns and component starting points are adapted from **React Bits** (`reactbits.dev`): TextPressure, VariableProximity, ScrollVelocity, TrueFocus, DecryptedText, CurvedLoop, WarpText, TechText and CountUp. GSAP drives Tech entrance and rhythm; OGL powers the true Warp lens shader. The local versions are tuned for self-hosted Craydl/OFL fonts, reduced motion, no external Google Fonts CSS, and the Craydl lab shell. Review the upstream component licences before redistribution.

## Next engineering steps

1. **Server-side variable export** for arbitrary browser projects. Keep the build-time compiler as the reproducible pipeline, but move arbitrary project jobs behind a queue.
2. **Full variable family set** for all 18 pack families, plus variable-ready pack ZIPs and WOFF2.
3. **Production glyph work**: accents, extended punctuation, GPOS class kerning, hinting and fontbakery/OTS.
4. **A single project schema version** and migration path for saved TypeProject revisions.
5. **Real checkout**: Stripe, signed delivery and production licence.
6. **Finish the Effects Lab** or retire it like Deck and Atlas.
7. **A launch narrative**: Choose a base → set DNA → see it move → ship the family.