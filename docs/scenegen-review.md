# Scene generator review

The goal is to publish this intentionally naive path tracer in a form a
reader can understand from scratch. Favor simple mathematics, explicit
formulas and readable code. Preserve both handwritten GLSL scenes and
generated JavaScript scenes. Keep tracer upgrades for a future version.

## Where to resume

Review [emit.js](../js/scenegen/emit.js) and the generator's error messages
before repository housekeeping and documentation.
Commit at meaningful checkpoints.

## Decisions so far

- Keep over-relaxed tracing. Straight rays take the minimum absolute
  distance across marched regions. Curved rays follow the signed field
  of their own medium. Keep `nestedIn` for subsurface containment.
- Collect knobs and fields from the objects and GLSL fragments each scene
  uses. Interpolate them in JavaScript templates so the scene can find them.
  Keep controls in declaration order.
- Call named formulas directly, e.g. `varieties.kummer()` or
  `tangle({params: {c}})` from `formulas(source)`. Keep `variety()` for
  inline equations and handwritten GLSL.
- Shapes use named arguments and chained operations. A ball encloses a
  volume, a plane is a surface, and a half-space has an inside. Keep
  sharp clipping distinct from solid intersection.
- JavaScript materials fill the GLSL surface and medium fields directly.
  Use `glass` for uniform indices and `gradedIndex` for a function of
  local position. Metal reflectances live in the `metals` table.
- Procedural recipes and the stochastic `mixMaterial` helper live in the
  [example scene](../scenes/materialFields/src/materials.js). Reserve
  shared presets for a small collection of polished, reusable materials.
- Keep both expression strings and self-contained float functions. A file
  can hold several formulas, each using only built-in math and its own
  locals. Prioritize correct, efficient dual arithmetic in the generated
  GLSL. Preserve the grouping the author chose.
- Resize varieties with the same `.scale(s)` operation as other shapes.
  To migrate an old variety with `{scale: k}`, use `.scale(1/k)` before
  shelling or clipping. This preserves the zero set. The damping in the
  distance estimate now scales with the rest of the shape.
- Use `dMul`, `dSqr`, `dSin` and the same convention for other dual operations.
  Keep `dualNumbers.glsl` focused on automatic differentiation. Projection
  and distance estimation belong in `variety.glsl`.

## Checks

Install dependencies with `npm ci` if needed. Run these from the repository root.

```sh
node scripts/gen.mjs --checks
node scripts/gen.mjs --equations
node scripts/gen.mjs --goldens
```

Inspect any generated GLSL differences before updating goldens. The saved
render references predate the cleanup. Leave them alone during this review.
Where Chrome is available, use `npm run render-diff -- --smoke` and
`npm run render-diff -- --energy`.

After the generator review, continue with repository housekeeping,
documentation and finally a curated collection of rendered scenes.
