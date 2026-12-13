# Formulas for varieties

Each file groups a mathematical family. A scene selects a formula by
name, so moving it between files leaves the scene code unchanged.

| File | What to look for |
| --- | --- |
| [cubics.glsl](cubics.glsl) | Clebsch, Cayley and other cubic surfaces |
| [quartics.glsl](quartics.glsl) | Kummer, Riemann two-branch, Vis-à-vis and Iris |
| [nodal.glsl](nodal.glsl) | Highly nodal surfaces of degrees 5–12 by Togliatti, Barth, Labs, Endrass, Escudero and Sarti |
| [singularities.glsl](singularities.glsl) | Whitney umbrella, Kolibri, Dingdong and Eistüte |
| [discriminants.glsl](discriminants.glsl) | Cuspidal edge, swallowtail, elliptic and hyperbolic umbilics |
| [nonorientable.glsl](nonorientable.glsl) | Klein bottle, Möbius bands, cross-cap and Steiner's Roman surface |
| [character.glsl](character.glsl) | Markoff levels for the one-holed torus and Goldman cubics for the four-holed sphere |
| [elliptic.glsl](elliptic.glsl) | Two views of an elliptic fibration |
| [cyclides.glsl](cyclides.glsl) | Dupin cyclides in normal form and by inversion of a displaced torus |
| [minimal.glsl](minimal.glsl) | Catenoid, helicoid, Scherk's two surfaces and Enneper |
| [periodic.glsl](periodic.glsl) | Fourier approximations to triply periodic minimal surfaces |
| [misc.glsl](misc.glsl) | The three Sauermann formulas, Calyx, Daisy, Thistle and Herz |

For Aₙ, Dₙ and the exceptional E types, the [ADE preset](../../../../docs/varieties.md#real-ade-singularities)
generates the equation from its rank and real signs.

## Writing a formula

Equations for algebraic and transcendental surfaces, each an ordinary
float GLSL function:

```glsl
float <name>(float x, float y, float z[, float w], ...its own parameters)
```

These files are never compiled as they stand. For the formulas a scene uses,
the generator writes a translation that gives the value and the gradient
together. How a formula is written, what it may contain, the two views of a
formula in four coordinates, and the test that checks every translation
against its original: [docs/varieties.md](../../../../docs/varieties.md).

- A formula in `x, y, z` is drawn where it is.
- A formula in `x, y, z, w` is homogeneous. It is drawn as the stereo double
  cover (the default) or where `w = 1` (`view: 'affine'`).
- Parameters after the coordinates are set by a scene. Give the usual value
  with `//@default <formula>.<parameter> <value>`.

Use from a scene: `varieties.<name>({view, params, level})`.
`npm run gen -- --catalogue` lists everything here. Adding a formula is
writing one function in the file of its family.

`algVariety-reference.md` is the math archive: the published projective
forms these were flattened from, with sources and provenance.
