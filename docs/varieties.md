# Varieties

A shape given by an equation: the surface where a polynomial (or any smooth
formula) is zero. How to use one in a scene is in
[scene-authoring.md](scene-authoring.md) §10. This file says what is worked
out from the equation, how a formula is written, and what was decided along
the way.

The designs this grew from are in [history/variety-builder.md](history/variety-builder.md)
and [history/equation-transpiler.md](history/equation-transpiler.md).

---

## 1 · From an equation to a shape

Only the equation is written. Four things are worked out from it:

1. **The gradient.** The generator writes GLSL that computes the value and
   the gradient together, in one evaluation (§4).
2. **The distance.** In `glsl/shapes/variety.glsl`, `varietyDistance` passes
   the value and gradient length to `estimateVarietyDistance`.
   The first-order estimate is the value divided by the gradient length.
   The marcher takes a smaller step to reduce the risk of overshooting.
3. **Extent.** The equation may describe a bounded or unbounded surface.
   Use `clip:` to restrict the part you draw. A `bound:` is optional and
   must enclose the geometry you intend to render.
4. **Its thickness.** The signed value is a solid: the side where it is
   negative. Left as a surface it is a sheet, infinitely thin with two faces.
   `.shell({inward, outward})` makes a skin of that thickness.

Which of the three it is follows from how it is used, not from a setting:

| written as | it is |
|---|---|
| the `shape:` of a `solid` | the solid where the value is negative |
| the `shape:` of a `surface` | the surface itself, with a front and a back |
| `.shell({...})`, in a `solid` | a skin around the surface |

In every case the object's own distance stays signed, and `abs()` appears
only where the ray is marched ([generator.md](generator.md) §2.4). The sign
is the face and the gradient is the normal.

Thicken first and clip second: `variety(...).shell({...}).intersect(ball)`.
The other order would shell the clipping sphere too.

---

## 2 · Where a formula comes from

```js
variety(varieties.kummer, {view, params})       // a file in glsl/shapes/varieties/
variety(formulas(source).tangle, {params})      // a file beside the scene, imported with ?raw
variety('x^3 + y^3 + z^3 - 3*a*x*y*z', {params: {a}})  // written in place
variety(glsl`...`)                                     // not an equation at all (§5)
```

Use `.scale(s)` as for any other shape. The generator evaluates the formula
at `p/s` and multiplies the estimated distance by `s`. Doubling `s` doubles
the size of the surface. Use a positive number or a float knob with a
positive minimum for uniform scaling. Put `.scale(s)` before `.shell(...)`
to keep the shell thickness independent of the scale.

`params` gives a value to each parameter of the formula after its
coordinates: a number, or a knob. A knob there is a coefficient of the
equation, so moving it changes which surface this is.

`npm run gen -- --catalogue` lists every formula in the library.

---

## 3 · Writing a formula

A formula is an ordinary float GLSL function. It can be pasted into any
shader and it will run:

```glsl
//@default kummer.muSqr 1.5
float kummer(float x, float y, float z, float w, float muSqr){
    float lambda = (3.0*muSqr - 1.0)/(3.0 - muSqr);
    float s2 = sqrt(2.0);
    float p = z - w + x*s2;
    ...
    float fmu = x*x + y*y + z*z - muSqr*w*w;
    return fmu*fmu - lambda*p*q*r*s;
}
```

- Its first parameters are `float x, float y, float z`, or those and
  `float w`. Any after that are the formula's own, and a scene sets them
  with `params`.
- `//@default <formula>.<parameter> <value>` gives a parameter a value for a
  scene that sets none.
- The body is straight-line: `float a = ...;`, `a = ...;`, and a `return`.
  It may use `+ - * /`, brackets, and `sqrt sin cos tan exp`. An equation
  written as text in a scene may also use `^` with a nonnegative integer.
  Write `(x^2)^3` or `x^8` instead of chaining powers as `x^2^3`.
- There are no loops, no branches and no calls to other functions. A formula
  that needs one is written by hand (§5).

A file may hold several formulas. Each is known by its name, so no two in the
library may share one.

The formula files are never compiled as they stand. Only the translation is
(§4).

### Three coordinates or four

**What a formula can show is decided by its parameters, never by its body.**

- A formula in `x, y, z` is drawn where it is. That is its only view.
- A formula in `x, y, z, w` is homogeneous: a surface in projective space.
  It has two views. `'stereo'` (the default) draws all of it: the point is
  lifted to the 3-sphere and the formula evaluated there, which shows the
  double cover of the projective surface. `'affine'` shows the part where
  `w = 1`.

There is no step that turns a three-coordinate formula into a
four-coordinate one. Only a plain polynomial has a degree to homogenize by,
and a feature that works for some bodies and not others is the kind of thing
this design avoids. To see the stereo view, write the homogeneous form, which
is how these surfaces are published anyway.

Going the other way is always possible, since putting `w = 1` works for any
body. That is why four coordinates give both views.

---

## 4 · The translation

`js/scenegen/equations.js` writes the same function over dual numbers. A dual
number is a `vec4`: the value, then its three partial derivatives. Every
quantity that depends on the point becomes one, and the arithmetic on them is
in `glsl/shapes/dualNumbers.glsl` (`dMul`, `dSqr`, `dDiv`, `dInv`,
`dSqrt`, `dSin`, `dCos`, `dTan`, `dExp`):

```glsl
vec4 kummer(vec4 x, vec4 y, vec4 z, vec4 w, float muSqr){
    float lambda = (3.0*muSqr - 1.0)/(3.0 - muSqr);
    float s2 = sqrt(2.0);
    vec4 p = z - w + x*s2;
    ...
    vec4 fmu = dSqr(x) + dSqr(y) + dSqr(z) - dMul(muSqr*w, w);
    return dSqr(fmu) - dMul(dMul(dMul(lambda*p, q), r), s);
}
```

The coefficients `lambda` and `s2` stay floats. Each assignment takes its
type from the expression on the right. If a variable changes from a float
to a dual number or back, the translator introduces a fresh local.
A product like `x*x` uses the square rule `dSqr(x)`. The grouping of
`muSqr*w*w` stays as written.

Each object that uses the formula gets a small function that starts the
coordinates off and calls it. The affine view of a four-coordinate formula:

```glsl
vec4 data_chart(vec3 p){
    vec4 x = vec4(p.x, 1.0, 0.0, 0.0);
    vec4 y = vec4(p.y, 0.0, 1.0, 0.0);
    vec4 z = vec4(p.z, 0.0, 0.0, 1.0);
    vec4 w = vec4(1.0, 0.0, 0.0, 0.0);  //the affine patch: w = 1
    vec4 v = kummer(x, y, z, w, 1.5);
    return v.yzwx;
}
```

and the stereo view, where `invStereo` lifts the three to four:

```glsl
vec4 data_cover(vec3 p){
    vec4 x, y, z, w;
    invStereo(vec4(p.x, 1.0, 0.0, 0.0),
              vec4(p.y, 0.0, 1.0, 0.0),
              vec4(p.z, 0.0, 0.0, 1.0), x, y, z, w);
    vec4 v = kummer(x, y, z, w, 1.5);
    return v.yzwx;
}
```

Both return `vec4(gradient, value)`, which is what `varietyDistance` takes.

A translated formula is written once in a scene however many objects use it.
One from the library goes ahead of all the objects; one from a file beside
the scene goes in front of the first object that uses it. Two different
formulas under one name are refused.

An equation written as text has no function of its own: it is written
straight into the object's `data_` function.

---

## 5 · When it is not an equation

`` variety(glsl`...`) `` takes the body of `vec4 data(vec3 p)` directly. It
returns `vec4(gradient, value)` and does its own arithmetic. This is for a
formula with a loop or a branch, or a distance estimate that is not an
equation. `view` does not apply to it.

---

## 6 · The test

```
npm run gen -- --equations        (or: node render-tests/equations/check.mjs)
```

For every formula in the library, and the ones kept beside scenes, it
translates the formula, then *runs the translated GLSL text*, with GLSL's own
rules for `vec4` arithmetic, and compares with the float original at 200
random points:

- the value
- the gradient, against the original differentiated numerically
- for a formula in four coordinates, that it is homogeneous: `F(t*p)` must be
  `t^d * F(p)` for one whole number `d`

---

## 7 · Decided, and left out

- **Formulas are plain float GLSL, in `.glsl` files.** *Rejected:* formulas as
  strings in JS, in a notation of their own. A formula in GLSL can be read,
  highlighted, pasted into a shader, and checked against its translation.
- **The translator is small and reads straight-line formulas only.** The one
  before it was a second compiler: loops, branches, helper functions, and a
  JS interpreter of its own for checking. One formula file needed all that
  (the Chebyshev family, with a loop, a whole-number parameter and a shared
  helper), and it was removed. The Chmutov surface that used it is now the
  plain polynomial `8*x^4 - 8*x^2 + ... + 4` in `scenes/variety-pencil`.
- **Dual numbers, not finite differences.** They are exact, and one
  evaluation gives the value and all three derivatives.
- **Dual numbers, not a formula for the gradient worked out by algebra.** The
  product rule swells on a surface of degree twelve; forward mode costs a
  fixed multiple of the original.
- **No homogenizing** (§3).
- **The cubic-surface scenes are not varieties.** A general cubic's twenty
  coefficients are data produced by another program, not a formula, and one
  evaluation there feeds five regions. They are shapes of their own, in files
  beside their scenes.
- **Not built:** turning the 3-sphere before the formula is evaluated (the
  stereo `data_` function is where it would go); projections other than
  these two; a variety with one face, such as a Möbius band.

The mathematics of the surfaces themselves, with the published forms and
their sources, is in `glsl/shapes/varieties/algVariety-reference.md`.
