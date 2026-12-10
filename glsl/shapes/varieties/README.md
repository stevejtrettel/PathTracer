# Formulas for varieties

Equations for algebraic (and a few transcendental) surfaces, each an ordinary
float GLSL function:

```glsl
float <name>(float x, float y, float z[, float w], ...its own parameters)
```

These files are never compiled as they stand. For the formulas a scene uses,
the generator writes a translation that gives the value and the gradient
together. How a formula is written, what it may contain, the two views of a
formula in four coordinates, and the test that checks every translation
against its original: [docs/varieties.md](../../../docs/varieties.md).

- A formula in `x, y, z` is drawn where it is.
- A formula in `x, y, z, w` is homogeneous. It is drawn as the stereo double
  cover (the default) or where `w = 1` (`view: 'affine'`).
- Parameters after the coordinates are set by a scene. Give the usual value
  with `//@default <formula>.<parameter> <value>`.

Use from a scene: `variety(varieties.<name>, {scale, view, params})`.
`npm run gen -- --catalogue` lists everything here. Adding a formula is
writing one function in the file of its family.

`algVariety-reference.md` is the math archive: the published projective
forms these were flattened from, with sources and provenance.
