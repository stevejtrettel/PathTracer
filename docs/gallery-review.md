
# PathTracer gallery review

The public archive omits scenes featured in any collection, including Showcase. The [replacement list](../scripts/gallery-predecessors.mjs) pairs earlier versions with current gallery scenes. Search and direct links still reach the earlier versions. The original review below also grouped related subjects together. A different technique, such as writing a distance modifier or changing the index of a spherical lens, can still merit an archive entry.

At the time of review the local gallery contained 410 distinct scenes. Getting Started, Shapes, Materials and Math account for 136. Archive lists the other 274, including 27 Showcase pieces. coloredPencils appears in Materials and Showcase. The following decisions cover all 247 archive-only scenes once.

## Gallery structure

The five collections are Getting Started, Shapes, Materials, Math and Showcase. **Black Holes** gets its own section within Math. The scene choices below are recommendations.

### Getting Started

The 23 lessons follow the vase from construction (09) through reusable glazing (14) to the final photograph (23). A hinged book teaches how to place a pivot. Choose an environment before building a studio, then save the camera and image separately. The hinged book and layered walnut replace `localTransforms` and `grainDetail`. Keep `windowStillLife` for the bowl and chopsticks.

[Shape the light](../scenes/lightShapes/src/scene.js) compensates for the area of the lamp as it grows. Finish Building a world with [an optional beam in fog](../scenes/fogBeam/src/scene.js).

### Reference examples

Keep Elementary shapes, Eight metals, Four timbers, Building stones and Twelve trefoils in their subject sections. Label them Reference and identify the options in picture order so readers can choose a constructor or preset. Search for “reference” to find them together.

Getting Started covers booleans (07), gloss (10) and writing a glaze (14). These lessons replace `booleanStudy`, `lacquerGloss` and `plainEnamel`.

### Shapes

Keep the source short enough to copy. Show the reusable operation directly and leave basic transforms in Getting Started.

- **Solids and surfaces** — [Compare a solid and a sheet](../scenes/sheet/src/scene.js) using the same ball and clear finish. Only the solid encloses a medium.
- **Repetition** — Apply `.mirror()`, `.repeat()` and `.radial()` to one simple shape each. The lantern combines these operations.
- **Groups and assemblies** — [Group two solids](../scenes/groupAssembly/src/scene.js) with different materials and reuse the pair. Keep the nested lamp example in the archive.
- **Custom shapes** — Start with [an equation and a level](../scenes/fromEquation/src/scene.js) or [a local distance function](../scenes/customLink/src/link.glsl) and [its JavaScript call](../scenes/customLink/src/scene.js).

### Materials

The workshop has seven chapters. Each scene should teach a reusable technique or help readers choose a preset.

1. **Basic materials** — Pick a preset for the way light interacts with an object.
2. **Procedural materials** — Choose a wood, stone, ceramic or gem and control how its pattern fits the object.
3. **Material properties** — Change one property with `.with()` and compare the result under the same light.
4. **Custom materials** — [Write a JavaScript function](../scenes/enamelColors/src/scene.js), [vary color by position](../scenes/colorGradient/src/scene.js), [write a speckled glaze](../scenes/speckledGlaze/src/scene.js) and [package that glaze as a preset](../scenes/glazeRecipe/src/scene.js).
5. **Mathematical patterns** — Compare [height colors](../scenes/heightColors/src/scene.js), [grid lines](../scenes/coordinateGrid/src/scene.js) and [height contours](../scenes/contourLines/src/scene.js) on the same saddle. Curvature coloring lives in Math.
6. **Combining materials** — [Select whole finishes](../scenes/coloredPencils/src/scene.js), [assign materials to named regions](../scenes/bottleLiquid/src/scene.js) or [coat a translucent body](../scenes/porcelainTeacup/src/scene.js).
7. **Optics** — Compare refraction and absorption in glass, [split white light](../scenes/prismSpectrum/src/scene.js) and [write a spatial index](../scenes/indexCubes/src/scene.js).

The pencils also appear in Showcase. The speckled glaze replaces `customRecipe`. Keep `veinedGlass`, `frostedCrystal`, `drilledBlock`, `reflectedGrain` and `gildedWalnut` as archive references.

### Archive decisions

Keep `softShadow`, `softboxShape` and `splitLighting` as searchable lighting studies. Getting Started covers setting up the lights. Keep `bulbSampling` for the comparison with explicit light sampling. The prism and cube lessons supersede `prism` and `gradedLens` in the main gallery.

### Math handoff

Keep the 4D studies in the archive. The hypercube comparison belongs in Shapes and the 24-cell inversion example belongs in Limit sets.

Math is a separate design project. Start with the [current Math guide](math-gallery.md), the `math` category in [the gallery](../scripts/gallery.mjs) and the archive recommendations below. The remaining priorities are suggestions for the Math designer.

For parallel work, keep Math edits in the `math` category, Math scenes, their previews and Math-specific docs. Other gallery work covers Getting Started, Shapes and Materials. Coordinate changes to shared layout, navigation or generator code. Keep detailed Math plans in the Math guide.

| Area | Design questions |
|---|---|
| Singularities | Can `cassini` and `nodeSmoothing` introduce topology change before `swallowtail`? |
| Curvature | Where do principal directions become ambiguous? Follow `principalGallery` with `umbilics`. |
| Complex dynamics | Can `mandelbrotRelief` and `juliaStack` share a parameter marker? |
| Algebraic geometry | Could the cubic studies form a guided tour starting at `clebschLines`? |
| Packings and limit sets | Show the Apollonian puzzle, enamel and shell in Circle and sphere packings. Consider grouping close-ups of the trefoil limit as related views. |

#### Black Holes

[Afternoon light](gallery/blackholeWindow.jpg) opens the section. Two lamp studies, [Eclipse](gallery/blackholeEclipse.jpg), [Negroni for Two](gallery/blackholeBar.jpg) and [Event Horizon](gallery/graphInfall.jpg) lead into [three paperweight studies](math-gallery.md#other-math-groups). The original grid backgrounds remain optical tests.

## Other recommendations

Try honeyPot in Showcase. Link the finished pieces back to their lessons.

### New scene ideas

- **Materials · Optics** — Focus sunlight through a water glass onto a table. Cut away a telescope to show the optical path.
- **Math** — Trace geodesics and mark the sign of Gaussian curvature.
- **Showcase** — Inlay a mathematical pattern into a familiar object and link back to its construction.

## How to read the review

Revive means schedule a gallery edit or reshoot. Develop means prototype before choosing. Related means keep one click from a main scene. Superseded means another scene fills its teaching or visual role. Reserve means leave searchable. Keep the sources and existing URLs throughout.

The review uses the current gallery definition, existing images and selected scene sources. A dagger marks a scene without an image in the review sheets. Local test images can be noisy or stale. These are editorial decisions, not a render verification.

## Revive · 17

| Destination or family | Scenes | Editorial decision |
|---|---|---|
| Shapes and Materials | `sheet`, `bottleLiquid` | Two different questions. Does the surface enclose anything? Which material owns a shared wall? The bottle is in Combining materials. |
| Archive · studio | `softShadow`, `softboxShape`, `splitLighting` | The course covers the same light types. Retain as standalone lighting studies. |
| Archive · sampling | `bulbSampling` | End with a same-sample comparison. Link back to finalRender and forward to opalLamp. |
| Materials · Optics · bending light | `gradedLens`, `luneburg` | Compare a variable gradient with a lens that focuses parallel rays on its far surface. Rework the washed-out lens preview. |
| Math · Black Holes | `blackhole`, `blackholeMulti` | Compare the shadows and repeated images of the same grid. |
| Materials · Optics · color | `prism` | Make a clearly resolved spectrum the test for promotion. The old preview does not sell it. |
| Math · topology change | `cassini`, `nodeSmoothing` | Put these before swallowtail. Split the neck at level one, then compare the three local models at level zero. |
| Math · curvature | `umbilics`† | Follow principalGallery with the places on an ellipsoid where principal directions cease to be distinguished. Check framing first. |
| Math · complex dynamics | `mandelbrotRelief`, `juliaStack` | Present parameter space beside a family of dynamical planes. Give both a matching parameter marker before newtonBasins. |
| Math · packings | `descartes` | Standalone scene deleted. Use the shared seed constructor in the library. |

## Develop · 34

| Destination or family | Scenes | Editorial decision |
|---|---|---|
| Materials · fields | `reflectedGrain`, `frostedCrystal`, `gildedWalnut` | Use one texture to control roughness, frosting or material choice. Pick one per property. The gray reflection is especially instructive. |
| Materials · volumes | `alabasterLight`, `jadeBangles`, `honeyAgate`, `celadonLight` | Choose the lamps first for the surface versus interior comparison. Keep the others as related examples. |
| Archive · atmosphere | `fog` | Arrange an occluder and a visible beam. The existing thumbnail is hard to read. |
| Math · Black Holes | `blackholeCube` | Show where the index profile ends and the block meets air. |
| Materials · Optics · applications | `roundBrilliant` | Follow prism dispersion with a faceted cut. |
| Math · cubic geometry | `sixPoints`, `doubleSix`, `tritangent`, `eckardt`, `clebschHessian` | A separate guided tour linked from clebschLines. Start with the three lines forming a triangle versus meeting at one point. |
| Math · quartics | `kummerTrope`, `kummerDoubleCover` | Lead with the circle of contact and its six nodes. Link from kummerNodes. |
| Math · discrete dynamics | `markoff`, `vietaOrbit` | First change the level, then keep it fixed and iterate the involutions. A strong two-scene story. |
| Math · curves and surfaces | `mobius`, `whitneyUmbrella`, `cuspidalEdge` | Show how to follow one side, distinguish crossing sheets and find a pinch. Give each a clear path or section. |
| Math · inversion | `invertedTorus`, `invertedLattice` | Move the center of inversion through a familiar shape before showing a lattice. |
| Math · symmetry | `permutohedronDiamond` | An appealing 3D example of symmetry. Explain the six squares and eight hexagons. |
| Math · fractals | `menger`, `sierpinski` | Pair only if the construction is visible step by step. Distinguish deletion from the existing reflection stories. |
| Math · packings | `apollonianEnamel`, `apollonianPuzzle` | Both are now in Circle and sphere packings. |
| Showcase · mathematical craft | `pearlBox`, `indigoCuff`, `lotusEnamel` | Audition one piece of jewelry or patterned craft in a new light setup. Check scale and close-up detail before adding. |
| Showcase · workshop | `nutsAndBolts` | Keep as a reserve. Make the fit of the thread visible before adding another metal still life. |
| Showcase · food | `honeyPot` | The best everyday addition to try first. The maple grooves and transparent honey could connect bowlStages to bottleLiquid. Give the honey a visible meniscus or a suspended strand. |

## Related · 67

| Destination or family | Scenes | Editorial decision |
|---|---|---|
| Materials · combining finishes | `drilledBlock` | Use the radius of a cut to select a brass lining. |
| Shapes · assemblies | `groupStudy` | A nested assembly with a hinged lamp head for readers who have tried groupAssembly. |
| Math · knot construction | `torusKnots` | Compare winding numbers with the specialized torus knot constructor. |
| Math · further singularities | `adeA`, `adeD`, `adeE`, `ellipticUmbilic`, `hyperbolicUmbilic` | A reference series once the reader has tried nodeSmoothing. Keep the catastrophe examples distinct from curvature on the ellipsoid. |
| Math · curvature | `curvature`, `curvatureLattice`, `umbilicDetail`†, `umbilicInversion`†, `cyclideFamily` | Use as alternate readings of principalGallery and umbilics. Promote only if the specific invariant is legible. |
| Math · knots | `openBook`, `cinquefoilPage`†, `genusThreePage`†, `trefoilPage`†, `e7GlassBook`†, `e7Milnor`†, `hopfAnnulus`†, `milnorLinks` | Compare page topology from openBookPage and e7Book. Keep a many-page overview as a toggle or link. |
| Math · knot construction | `cabledTrefoil`, `ribbonKnot`, `ropeRings` | Useful specialized constructions after torusKnots. |
| Math · Riemann surfaces | `inverseSine`†, `hyperelliptic`† | Extensions of logarithm and ellipticRoot. Add if the finite and infinite branching can be followed. |
| Math · hyperbolic space | `honeycombAtlas`, `honeycombHalfSpace`, `dodecahedralSection`†, `hyperbolicPolyhedra`, `cubicPlane`, `cubicPacking`†, `squareHoneycomb` | Keep model changes, sections and the atlas available as references alongside the current portraits. |
| Math · reflection families | `coxeter4`†, `coxeter5`†, `coxeter6`†, `coxeter7`†, `gasketFive`†, `gasketSix`†, `gasketMirrors`†, `gasketLimit`†, `gasketSphere`†, `gasketPortrait`†, `tangentMirrors`†, `tangentSection`†, `convexMirrors`† | A parameter comparison or companion to sevenMirrors through tangentLimit. Avoid another long row of related views. |
| Math · packings | `pappusChain`†, `pappusGap`†, `pappusDetail`†, `soddyLimit`, `icosahedralPacking`†, `icosahedralPackingDetail`† | Link constructions and details from pappusLace, soddyFoam and the inversion series. |
| Math · dynamics | `mandelbrot`, `julia` | Keep flat maps as locators for the sculptural scenes. |
| Materials · experiments | `materialFields`, `walnutLayers`, `moltenKnot`, `bottleTorusClearcoat` | Useful source examples for pattern channels, emission and coating. Link from the relevant property. |
| Implementation examples | `threeBalls`, `threeBallsJS`, `handwritten` | Keep the matching images as a deliberate JS versus GLSL comparison. They have a code purpose. |
| Math · cubic studies | `cubic`, `cubicLandscape`†, `cubicSurface`, `goldman` | Keep the custom cubic tools together. Link Goldman’s boundary traces from markoff. |
| Math · applied packings | `primeInlay`†, `primeInlayDetail`† | An alternative to the enamel disc if the replacement rule is easier to follow here. |

## Superseded · 66

| Destination or family | Scenes | Editorial decision |
|---|---|---|
| Shapes · introductory | `basicSolids`, `extendedPrimitives`, `primitives`, `platonicSolids`, `polyhedra` | elementaryShapes and polyhedronStudy already give a clearer comparison. |
| Shapes · construction | `csgCube`, `bendTwist`, `profiles`, `transform` | Use booleanForms, hingedBook, twistedExtrusions and profileRevolutions. |
| Shapes · modifiers | `carve`, `modifier`, `modifierStudy`, `modifierWorkshop`, `engravingStudy`, `fractureStudy`, `stoneWear` | The current copper, medals, sandstone, porcelain and kintsugi progression is easier to read. |
| Materials · surveys | `finishWorkshop`, `materialPlates`, `materialTrefoils`, `materialWorkshop`, `porcelainStudy`, `satinPorcelain`, `stoneSlab`, `woodSlab` | materialPortrait, ceramicPair, grainCut and the finish studies cover these roles. |
| Lighting and camera | `studio`, `lenses`, `windowLight` | buildStudio, lensFocus and vaseStillLife give these a place in the course. |
| Math · portraits | `barthSextic`, `clebsch`, `endrassOctic`, `steinerRP2`, `togliattiQuintic`, `kummerMarble`, `kummerPorcelain` | Prefer barthCloseup, clebschPortrait, octicCrystal, romanJade, togliattiWood and kummerNodes for the main page. |
| Math · minimal surfaces | `catenoidHelicoidStudy`, `costaDetail`†, `enneperMarble`, `enneperStar`†, `gyroid`, `gyroidSphere`, `pastelGyroid`, `periodicSurfaces`, `scherk` | Prefer the curated pairs, cutaway and labyrinths. Keep alternate crops available. |
| Math · knots and covers | `trefoil`, `glassTrefoil`†, `glassTrefoilDetail`†, `solomonLink`†, `hopfFibers`, `threefoldCover`† | Prefer trefoilGlass, solomonGlass, hopfPorcelain and threefoldWide. |
| Math · tilings and spaces | `belowArches`, `chamber`, `hexagonalPavilion`, `honeycombBall`, `honeycombMarble`, `honeycombVault`, `roseWindow`, `twinCitiesStone`†, `hyperbolic` | The current honeycomb and hyperbolic sections already carry these visual roles. |
| Showcase · variations | `beer`, `cocktail`, `dinner`, `filamentBar`, `limoncello`, `marbleBar`, `negroniForOne`, `stackedBowls` | Lead with winterBar, negroniForTwo, teaSet, pendantBulbs and celadonStack. |

## Reserve · 63

| Destination or family | Scenes | Editorial decision |
|---|---|---|
| Showcase · earlier candidates | `dominoes`, `hourglass`, `perfume`, `watchMovement` | Respect the prior shortlist passes. Revisit only with a new composition or teaching purpose. |
| Math · packing variations | `apollonian`, `apollonianGasket`, `apollonianGold`, `apollonianPlane`†, `apollonianRidge`, `apollonianShell`†, `packingRelief` | Shell is now in Circle and sphere packings. Reserve the inversion fractals for Limit sets. |
| Math · tiling variations | `bronzeScreen`†, `goldenLace`, `interwovenCircles`, `inversionPorcelain`†, `limestoneTiling`†, `mosaicBands`†, `mosaicDisk`†, `mosaicHalfPlane`†, `periodicLace`, `poincareBand`, `poincareDisk`, `poincareMarble`, `silkRings`, `stainedGlass`†, `starScreen`, `triangleTiling` | The existing three tilings are a good edited set. Revisit a disk and half-plane pair if the same motif can be tracked across the change of model. |
| Math · limit set variations | `kleinian`, `kleinianCoral`, `kleinianEscape`†, `kleinianFoam`†, `kleinianFoamJade`†, `kleinianJade`†, `kleinianLimit`, `kleinianMetals`†, `kleinianMineral`†, `kleinianMuseum`†, `kleinianMuseumJade`†, `kleinianOpal`†, `kleinianPorcelain`†, `kleinianPrint`†, `kleinianSeahorse`, `kleinianSpiral` | Keep a study collection behind kleinianDawn and kleinianJadePrint. Select for a distinct group or construction before adding another finish. |
| Math · alternate views | `schottkyRankTwoDetail`, `schottkySpirals`†, `schottkyTide`, `tangentGlassOrbit`†, `trefoilPearls`†, `wildTrefoil`†, `wildTrefoilDetail`† | Use as linked details of the Schottky, tangent and trefoil series. The current ending already has several close-ups. |
| Math · fractal alternatives | `juliaCutout`, `mandelbrotCutout`, `newtonLantern`, `sphereFractal` | Prefer the parameter comparisons and newtonBasins first. |
| Materials · references | `bottle`, `bottleTorus`, `chain`, `gem`, `glassball`, `goldBand`, `proto`, `rock`, `subsurface` | Keep as source studies. Prefer the current material comparisons or a clearly labeled bottle cross-section. |
