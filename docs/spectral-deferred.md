# Deferred wavelength: a design note

This is a plan, not a description of the program. It is listed as open work
in the [roadmap](../ROADMAP.md). The full derivation, written against an
earlier version of the tracer, is kept in
[history/spectral-deferred.md](history/spectral-deferred.md).

## The problem

With `dispersion > 0`, every camera path draws a wavelength when it starts
([main.glsl](../glsl/tracer/main.glsl)) and is tinted by `spectralWeight`, a
weight that swings between about 0 and 4 in each channel. The tints average to
white, so the image is correct. But most paths never bend at a dispersing
interface, and for those the wavelength changes nothing: the tint is pure
noise. A diffuse wall in a scene with one prism converges far more slowly than
it would with dispersion off, to the same picture.

## The idea

Draw the wavelength only when a path first needs it.

- A path starts unresolved: `wavelength` is 0.5, the throughput is untinted,
  and every index is its base value. Until it resolves, it is the same path
  the tracer follows with dispersion off.
- It resolves at the first transmission across an interface whose two indices
  differ, with `dispersion > 0`. There it draws `wavelength`, multiplies the
  throughput by `spectralWeight(wavelength)`, and recomputes the index ratio.
- After that the path is monochromatic. `iorAt` in
  [spectral.glsl](../glsl/tracer/rays/spectral.glsl) reads `wavelength`, so
  every later hit is shifted with no further change.

Reflections, diffuse bounces and entry into a scattering solid do not resolve.
Their directions do not depend on the wavelength.

This is correct because the wavelength is an independent uniform draw: taking
it at birth or at first use gives the same distribution for paths that
disperse. For the others the average over wavelength is exactly 1, and using 1
in place of a one-sample estimate removes their color noise entirely.

## What it touches

- [main.glsl](../glsl/tracer/main.glsl): start every path at `wavelength = 0.5`
  with no tint, and a flag saying it is unresolved.
- [scatter.glsl](../glsl/tracer/interact/scatter.glsl): in the transmit
  branch, resolve if needed. The ratio from `iorRatio` is computed before the
  branch is chosen, because Fresnel needs it, so the refracted direction must
  be recomputed from the new ratio after resolving. If the new ratio puts the
  angle past critical, the ray reflects.
- [spectral.glsl](../glsl/tracer/rays/spectral.glsl): the flag and the
  resolving function.

No material, scene or control changes.

## Two approximations

Both affect only how much light reflects, by an amount of order
`dispersion*(n - 1)`. Directions are exact.

- An unresolved path uses the Fresnel reflectance at the middle wavelength.
  The index is linear in wavelength, so this is the average to first order.
- The resolving hit chose to transmit with the middle wavelength's
  probability. The exact weight would correct for the resolved one. It is
  within a few percent except near grazing angles.

## How to check it

- With dispersion at zero, every scene renders exactly as before.
- A scene with no glass and `dispersion > 0` loses its color speckle and
  matches the dispersion-off render.
- [prism](../scenes/prism/src/scene.js) and [gem](../scenes/gem/src/scene.js)
  keep their spectra, and their walls and floors become clean.
- A material field that reads `wavelength` sees 0.5 on unresolved paths.
