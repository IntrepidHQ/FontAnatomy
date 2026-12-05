# Craydl — objective review and refactor plan

## The honest diagnosis

The app accumulated six separate answers to the same question: “what is this typeface?”

1. **Catalog**: base remixes compiled from OFL fonts.
2. **Base Remix**: a second state machine with its own base/params.
3. **Control Deck / Custom Studio / Type Bench**: the older primitive proof engine, with its own parameters and output.
4. **Style Atlas**: a third generation path, with its own recipe state.
5. **Effects Lab**: canvas sketches that do not feed the product.
6. **Motion**: a presentation layer that did not exist, so specimens were static cards.

That is why the product feels disjointed. The screens are not modes of one object; they are separate demos. The Style Atlas was the most visible symptom: it was showing the primitive proof engine beside a catalog that had moved on to professional base remixes.

## The target model

**One project object, one lab, one output.**

```
TypeProject
  base:       Funnel Display | Instrument Serif | ...
  axes:       wght, wdth, opsz, slnt
  dna:        thickness, serif, serifs, contrast, width, spacing, ...
  identity:   working name, output family, style, pack id
  glyphEdits: per-character vector overrides
  history:    undo/redo stack (80 steps)
  versions:   named snapshots
  exports:    static OTF, variable build, proof, motion presets
```

- **Base** is the input vector source (OFL Google font).
- **DNA** is the set of decisions applied to it.
- **Motion** is a presentation preset, not a separate font.
- **Export** compiles the same project into an OTF/ZIP.

Every screen should read and write this one object:

| Mode | Job |
| --- | --- |
| Base / Design | Choose the source and set the DNA; this is one mode today |
| Merge | Combine two OFL parents into a named child |
| Brief | Answer a questionnaire, position a sans→elegant→classical matrix, generate a proof |
| Preview | Turn any project, merge child or Brief into a PNG specimen; includes a layered 3D extrude template |
| Anatomy | 38-part editable atlas, per-font notes, all Google/Craydl/current/study fonts |
| Original | First original Craydl drawing system and studio proof |
| Canvas | Write a line, apply a motion and preview it |
| Motion | Prove the face under real reading/display conditions |
| Bench | Inspect and edit individual glyphs |
| Export | Compile, QA and package |

This is now implemented: Base, Merge, Bench, Project Library, Canvas and Motion read and write the same persisted `TypeProject`. Brief and Original are separate generated-proof surfaces with their own QA gates. Control Deck and Style Atlas are formally retired.

## What changed

- The storefront catalog is now entirely base-remixed: **Kessel → Funnel Display**, **Vellum → Instrument Serif**, **Quarto → Bodoni Moda**, **Miel → Nunito Sans**, **Corso → Syne**, **Vantage → Anybody**, plus the Civic and Field families.
- Base Remix is a real vector compiler: eight bases, 17 controls, live FontFace preview, downloadable OTF, OFL attribution in the ZIPs.
- **TypeProject** state is now shared and persisted between Base, Bench, Project Library and Motion.
- **Variable builds** for Kessel, Vantage and Quarto are compiled with the DNA applied to every master.
- **Project Library** replaced the old Custom Studio; **Bench** draws the actual project glyphs.
- **Control Deck and Style Atlas are retired** and redirect to Base and Motion.
- **Type Bench point editing** stores per-character contours in `glyphEdits`; the compiler includes them in the OTF.
- **The serif amount** unions procedural feet/top serifs onto sans bases; Curve, Roundness and Seed now produce visible changes.
- **Project Settings** separates working name, output family, style, catalog family and VF artifact names.
- **GSAP** drives Tech entrances and rhythm; the **OGL/WebGL Warp shader** does real radial magnification, chromatic refraction, ambient drift and click ripple. Warp and Tech are vertically centered. The arc specimen carries a longer phrase. CountUp is a looping countdown and Tech responds on hover.
- **Undo/redo** is shared through the project history; **Simplify** removes redundant points and **Link Characters** propagates normalized curve drags to the other glyphs. Linked propagation currently applies to node drags, not every alignment operation.
- The Studio navigation is grouped as one **Type Lab** with five primary modes: Base, Merge, Canvas, Bench, Export. Motion is secondary. Custom, Effects and Anatomy are secondary. Deck and Atlas are retired redirects.
- The new **Motion Lab** maps each effect to a type trait instead of treating animation as decoration.
- The home page now has a real motion specimen band, an animated founding counter, and a single path into the lab.
- The catalog's primitive font tiles were replaced by the base-remixed output; the old overlap bug in the tiles was fixed.

## Effect-to-typeface mapping

| Effect | Typographic job | Family used |
| --- | --- | --- |
| TextPressure | variable display; width/weight pressure | Craydl Kessel Variable |
| VariableProximity | optical serif; weight + opsz under the hand | Craydl Quarto Variable |
| CountUp | tabular figures and counters | Miel / Nunito |
| TrueFocus | editorial reading rhythm | Vellum / Instrument |
| ScrollVelocity | wide display marquee | Vantage / Anybody |
| DecryptedText | technical proof/QA texture | Relay / Inter |
| CurvedLoop | slanted display on a path | Siren / Funnel |
| WarpText | true WebGL lens, chromatic refraction | Craydl Quarto |
| TechText | geometric outline and metrics | Corso / Syne |

TextPressure and VariableProximity now use **actual Craydl variable families**. The compiler applies the fixed DNA to every master, then merges them with `fontTools.varLib`; Kessel, Vantage and Quarto ship as CFF2 variable fonts. The point editor is a node/contour editor with optional true cubic tangent handles: select an anchor, press Bezier, drag the in/out controls, and the compiler writes `C` commands. It is not yet a full production pen tool with per-segment drawing and non-destructive corner modes.

## What still has to be fixed

1. **Arbitrary variable export.** The three shipped variable families are build-time output. A server-side or queued job is required to compile any browser project with `fontTools`.
2. **Full variable set.** Extend the compiler to all 18 families, especially Vellum, and ship variable-ready ZIPs and WOFF2.
3. **Motion presets in the project.** Save a chosen effect and its parameters with a TypeProject so the specimen is reproducible, not just demonstrated.
4. **Production QA.** Accents, extended punctuation, GPOS class kerning, hinting, fontbakery, WOFF2 and a formal licence review.
5. **One launch narrative.** “Choose a base, set DNA, see it move, ship the family.”

The structural migration is complete: one project, one lab, one variable compiler. The remaining work is production depth, not another parallel demo.
