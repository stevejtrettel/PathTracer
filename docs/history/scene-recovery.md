# Scenes worth bringing back

Six studies are available in the gallery. Run `npm run dev marbleBar` to open one directly.

| Scene | Source | What to look for |
| --- | --- | --- |
| [negroniForTwo](../../scenes/negroniForTwo/src/scene.js) | 2011d7e7 | Two engraved tumblers with ice, framed by the original three spirits |
| [limoncello](../../scenes/limoncello/src/scene.js) | 4d569ab5 | Violet and lemon liqueurs among eight bottles |
| [filamentBar](../../scenes/filamentBar/src/scene.js) | d2f4f1b8 | Suspended glass lamps with five-lobed filaments |
| [marbleBar](../../scenes/marbleBar/src/scene.js) | a4a0b266 | Two mathematical marbles, a Negroni and gin |
| [permutohedronDiamond](../../scenes/permutohedronDiamond/src/scene.js) | f430bcfb | A turnable Wythoff construction with dispersion |
| [goldBand](../../scenes/goldBand/src/scene.js) | 189bd8a1 | Polished gold on walnut |

The four bar scenes share [vessel recipes](../../scenes/shared/bar/bar.js). For the December 30 close-up, the two drinks move together and the three bottles sit behind the plane of focus. The counter is now at y = 0, with new cameras, studio lighting and modern glass interfaces. The hanging lamps wind a luminous tube around a torus five times per lap. The two jewelry studies are new interpretations.

### Exploring the finishes

- **Crystal cuts** in `negroniForTwo` controls the depth of the diamonds. The [rocks glass](../../scenes/negroniForTwo/src/rocksGlass.js) revolves two cross-sections. It engraves the outside with a mirrored, repeated plane, then removes the inner profile. The drink reuses that profile, including the rounded bottom. Subtracting the full ice cube from the drink keeps the trapped bubbles dry. **Bitters** controls how strongly the drinks absorb light.
- In **Ice**, **Melt depth** softens the cube with broad weathering and **Dimple depth** adds small hammer marks. Set both to zero for clear, evenly rounded cubes. Each drink uses a different seed.
- In the other bar scenes, **Tumbler cut** varies the depth of the sixteen flat facets. At zero the glass is round. The [local shape](../../scenes/shared/bar/cutTumbler.glsl) starts with the shared filled glass and trims only its outside. Even at maximum cut the deepest point on the largest glass leaves 0.04 units of wall.
- **Counter roughness** softens reflections in the walnut or the cooler marble under the two mathematical spheres. The bottle collars use a material choice on the outer neck.
- **Gold roughness** takes the domed wedding band from a mirror finish to satin. Its profile uses separate arcs for the crown and the inside of the ring.
- **Edge radius** adds a raised glass bead along each edge of the diamond. Set it to zero for sharp facets. Use **Turn** to see the two long lights move across the facets.

The notes below describe the historical source. The active distance and intersection calls determine which objects appear in a scene.

## June 28, 2021 · A Negroni with two mathematical marbles

At `a4a0b266`, look in `glsl/newFrame/5Scene/`. Read `objects.glsl` alongside `varieties.glsl`. The gin bottle at (2, 0.4, 1) and Negroni at (−1, 0, −1.2) are both active. The two radius-one glass spheres share absorption (0.15, 0.025, 0.04) and IOR 1.4.

| Inside | Center | Equation multiplier | Front RGB | Back RGB |
| --- | --- | ---: | --- | --- |
| Barth sextic | (1, 0, 4) | 4 | 163, 124, 250 | 109, 194, 242 |
| Gyroid | (−3, 0, 2) | 10 | 250, 124, 163 | 255, 194, 130 |

Multiply both palettes by 0.7/255. The second sphere is labeled ENDRASS in a comment, but the active equation in `4Objects/varieties.glsl` is sin(x)cos(y) + sin(y)cos(z) + sin(z)cos(x). The old coordinate map multiplies the displacement from the center. Check that convention before translating scale. Keep the refracting spheres when adapting the sheets from `scenes/variety-barth` and the glass construction from `scenes/variety-glassMarble`.

### Other Barth versions

- June 16, 2021 · `c72c953c` hides the affine Barth polynomial at the origin inside `glsl/accShader/12trace.glsl` as `sexticEqn`. Searching scene names misses it.
- June 24 · `3a32c8aa` gives a simpler study in `glsl/newFrame/5Scene/varieties.glsl`. A violet sheet (0.21, 0.14, 0.42) sits in radius-1.5 glass at (−2.5, 0.2, −2), scale 2, IOR 1.3.
- May 24, 2024 · `c763f05e` switches to `sexticStereo(z,y,x)` in `src/glsl/tracer/4Objects/simple/varieties.glsl`. Preserve the axis swap and inverse stereographic projection for this version. The next commit, `6cbcabcd` (“redo sextic version”), only changes IDE metadata.

## December 30, 2020 · “great cocktail scene!”

Use `2011d7e7`, before the same-day object rewrite. In `glsl/accShader/`, read `10scene.glsl` for staging, `09objects.glsl` for vessel conventions and `01setup.glsl` for optics. Start a sibling of `scenes/negroniForOne` with two filled glasses and three filled bottles.

| Vessel | Center after offsets | Old dimensions and fill |
| --- | --- | --- |
| Negroni | (1.5, 0, −2.5) | radius 0.75, height 1.5, base 0.3 |
| Pale second drink | (−6, 0, −8) | radius 0.5, height 1.5, base 0.4 |
| Gin | (6, 1.7, −6.5) | body radius 1, height 2.5, fill 1.4 |
| Vermouth | (0, 1.8, −8) | body radius 0.6, height 2.5, fill 0.2 |
| Campari | (3, 3.5, −11) | body radius 0.75, height 4.5, fill 1 |

Both drinks stop at the glass center in Y. The old bottle shifted the liquid down by fill and reduced its half-height by fill. The corresponding signed waterline in the current bottle is `1 - 2*fill/mainHeight`, ignoring differences in rounding. Keep the first drink's absorption at twice the brown plus quarter-red mixture. The second uses (0.05, 0.02, 0). Both liquids have IOR 1.3.

Two gray planes (0.2) and two warm sphere lights frame the glass. The key at (15, 3, −5) has radius 2, RGB (255, 197, 143), intensity 50. The overhead at (0, 15.5, −5) has radius 3, RGB (255, 147, 41), intensity 3. Divide RGB by 255. Old camera settings were FOV 73, focal length 9.3, aperture 0.1, spectral off.

### Three more arrangements

Read `glsl/accShader/11scene.glsl` for each. The last part of the file can move an object between distance calls.

- January 1, 2021 · `dcbb43ae` remakes the trio with a Negroni and a shot glass using the revised compound objects.
- January 2 · `4d569ab5` expands to **eight bottles and four drinks**. Gin, Campari, violet and limoncello join four placements of vermouth. The Negronis sit at (−1, −0.5, −5) and (2, −0.5, −3). Two shots extend the composition to x = 10 and 11. Make separate instances for the repeated vessels.
- January 2 · `d2f4f1b8` returns to three bottles and two drinks, adds a third plane, two cords, two bulbs and a separate filament. Keep the visible emitters for the glass reflections.

## December 27, 2020 · Two small studies

Both use `glsl/accShader/04scene.glsl`.

- `f430bcfb` · A clear permutohedron with side parameter 3 and diamond IOR 2.43, surrounded by three lights and three planes.
- `189bd8a1` · A single yellow metal ring under two lights. Radius 1, tube radius 0.1, stretch 0.2, color (0.7, 0.7, 0.2), specularity 0.8 and roughness 0.05.

## Inspect without switching branches

```sh
git show 2011d7e7:glsl/accShader/10scene.glsl
git diff 4d569ab5 d2f4f1b8 -- glsl/accShader/11scene.glsl
git show a4a0b266:glsl/newFrame/5Scene/objects.glsl
git show a4a0b266:glsl/newFrame/5Scene/varieties.glsl
```
