//-------------------------------------------------
// THE WHITE-SKY ENERGY TEST (the "white furnace")
// (run: node scripts/render-diff.mjs --energy)
//
// Most cases use an object that absorbs nothing, under a sky of radiance exactly
// 1 in every direction. Light can bounce around inside and between surfaces as
// much as it likes, but none is lost and none is made — so every pixel must
// average to exactly 1, whatever the geometry or the material. A pixel darker
// than 1 is light the tracer lost; brighter is light it invented.
// The glowing slab gets its unit of light from its two faces under a black sky.
//
// The expected answer is known exactly, so unlike the render-diff references
// this means the same thing on any machine, and runs in CI.
//
// Most cases are EXACT: every path returns exactly 1 (all weights are 1), so
// the average is 1 to rounding and even a one-pixel dark ring fails. Cases
// marked `noisy` carry per-sample weights that only average to 1 — spectral
// tints or light-aiming weights — and are checked on
// the image mean alone.
//
// maxBounces is 100, not the engine's 50: light trapped in rough or frosted
// glass takes long paths, and past the cap the roulette tail stops them with
// a small, deliberate loss (rough glass averaged 0.998 at 50, 0.9999 at 100).
// That trade-off is the engine's by design; this test is after everything else.
//
// Each case is a function (built only when its page loads). It was a failing
// case that first found each of: the black rim on marched glass (grazing
// self-hits) and the light lost inside frosted glass (Sep 2026).
//-------------------------------------------------

import {scene, solid, surface, lib, trace, glsl, material, variety} from '../../js/scenegen/index.js';
import {julia, mandelbrot, newtonCubic, curvature, matte, glass, gradedIndex, metal, gloss, subsurface, fog} from '../../js/presets/index.js';

const WHITE = [1.0, 1.0, 1.0];
const CLEAR = [0.0, 0.0, 0.0];

// An opaque dielectric reflects according to its index relative to its surroundings.
const whitePlastic = material({
    surface: {diffuse: WHITE, roughness: 0.09},
    medium: {ior: 1.5},
});

// A unit ellipsoid exercises a different SDF from the ball cases.
// Keep the historical Analytic case names usable from the CLI.
const ball  = () => lib.ellipsoid({radii: [1.0, 1.0, 1.0]});

//a scene of `objects` (a function: nodes are built when the case loads) under
//the white sky, the camera framing the unit ball to fill most of the image
function furnace(objects, {ui = {}, ambient, sky = WHITE, noisy = false, lights = []} = {}){
    return () => ({
        noisy,
        description: scene({objects: objects(), lights, ambient, sky: {type: 'solid', color: sky}}),
        settings: {
            uiParams: {aperture: 0, focusDistance: 6, exposure: 1, fov: 20, maxBounces: 100, ...ui},
            //camera at (0, 0, 6), looking down -z
            camera: {position: [0, 0, 6], facing: [1, 0, 0, 0, 1, 0, 0, 0, 1]},
        },
    });
}

//one object at the origin
const one = (shape, mat, opts) => furnace(() => [solid('thing', {at: [0, 0, 0], shape: shape(), material: mat()})], opts);

function whiteLamp(name, at, radius){
    return trace.ball(name, {
        at, radius,
        material: material({surface: {emit: WHITE, diffuse: CLEAR}}),
    });
}

// Two-sided white emitter. Its lower edge crosses the horizon of some
// shading points, and the second half-edge skews the sampling footprint.
function whitePanel(){
    return trace.quad('panel', {
        at: [1.6, 1.1, 0.8],
        u:[0, 1, 0],
        v:[0, 0.35, 0.8],
        material: material({surface: {emit: WHITE, diffuse: CLEAR}}),
    });
}

// Every ray hits the sheet head-on.
function lampSheet(){
    // The camera is inside. Swapping the faces should turn the image black.
    return surface('lamp', {
        at: [0, 0, 6], shape: lib.ball({radius: 6}),
        rotate: {axis: [0, 1, 0], angle: 90},
        front: material({surface: {diffuse: CLEAR}}),
        back: material({surface: {emit: WHITE, diffuse: CLEAR}}),
    });
}

//The camera starts 0.00025 inside the surface, closer than GEO_EPS.
//At near-normal incidence absorption should exactly cancel the extra glow.
function closeSurface(shape){
    const glow = Math.exp(1000 * 0.00025);
    return furnace(() => [solid('shell', {
        at: [0, 0, 6.99975], shape: shape(),
        material: material({surface: {emit: [glow, glow, glow], diffuse: CLEAR},
                            medium: {absorb: [1000, 1000, 1000]}}),
    })], {sky: CLEAR, ui: {fov: 1}});
}

// The frame is filled by an emissive surface. A wrong derivative or a
// missed keep test leaves a dark pixel against the black background.
function geometryCheck(shape, keep, expected){
    return furnace(() => {
        const paint = glsl`
            ${expected}
            float delta = sqrt(max(0., H*H-K));
            bool ok = geometryData.regular && abs(geometryData.K-K) < 0.0001
                && abs(geometryData.H-H) < 0.0001
                && abs(geometryData.kMin-(H-delta)) < 0.0001
                && abs(geometryData.kMax-(H+delta)) < 0.0001;
            Material m = defaultMaterial();
            m.surface.diffuse = vec3(0.);
            m.surface.emit = vec3(ok ? 1. : 0.);
            return m;
        `;
        return [surface('testSheet', {shape: shape(), keep, front: paint, back: paint})];
    }, {sky: CLEAR, ui: {fov: 5}});
}

export default {
    // White exactly when all orbit checks pass. For c=0 the nth iterate
    // is z^(2^n), so each stack section is a circle of known radius.
    complexOrbits: furnace(() => [solid('orbitTest', {
        shape: ball(), material: glsl`
            QuadraticOrbit periodTwo = ${mandelbrot([-1,0], 9)};
            QuadraticOrbit boundary = ${mandelbrot([-2,0], 10)};
            QuadraticOrbit outside = ${mandelbrot([1,0], 3)};
            QuadraticOrbit seed = ${julia([2,0], [0,0], 1)};
            bool ok = !periodTwo.escaped && periodTwo.z.x == -1. && periodTwo.trap == 0.
                && !boundary.escaped && outside.escaped && outside.steps == 3
                && outside.z.x == 5. && seed.escaped && abs(seed.smoothSteps-2.) < 1.e-5;
            NewtonOrbit pole = ${newtonCubic([0,0])};
            NewtonOrbit east = ${newtonCubic([2,0])};
            NewtonOrbit upper = ${newtonCubic([-1,1])};
            NewtonOrbit lower = ${newtonCubic([-1,-1])};
            ok = ok && pole.root == -1 && east.root == 0 && upper.root == 1 && lower.root == 2;
            float radius = exp2(2./32.);
            float x = 1. + 0.15*q.x;
            float d = juliaStackDistance(vec3(x,0.,q.z), vec2(0.), vec2(0.), 5);
            ok = ok && abs(d) <= abs(x-radius)+1.e-6 && d*(x-radius) >= -1.e-9
                && (abs(x-radius)<0.001 || abs(d)>1.e-7);
            // Same circular section, capped on both sides at h = 0.2.
            float wall = juliaCutoutDistance(vec3(x,0.,0.), vec2(0.), 5, 0.2);
            ok = ok && abs(wall-d)<1.e-6
                && abs(juliaCutoutDistance(vec3(0.,0.,-0.3), vec2(0.), 5, 0.2)-0.1)<1.e-6
                && mandelbrotCutoutDistance(vec3(-1.,0.,0.), 12, 0.2)<0.
                && mandelbrotCutoutDistance(vec3(1.,0.,0.), 12, 0.2)>0.
                && abs(mandelbrotCutoutDistance(vec3(0.,0.,0.3), 12, 0.2)-0.1)<1.e-6;
            Material m = defaultMaterial();
            m.surface.diffuse = vec3(0.);
            m.surface.emit = vec3(ok ? 1. : 0.);
            return m;
        `,
    })], {sky: CLEAR, ui: {fov: 10}}),

    // w = 0 in inverse stereographic coordinates is a sphere. Evaluate
    // the reference at the actual hit radius, including march tolerance.
    curvatureSphere: geometryCheck(() => variety('w').scale(0.5), curvature.positive, glsl`
        float H = 1./length(q);
        float K = H*H;
    `),
    // A rejected foreground sheet must let the ray reach the light.
    curvatureCut: furnace(() => {
        const dark = matte({diffuse: CLEAR});
        return [surface('screenSheet', {
            shape: variety('z-2-x*y'), keep: curvature.positive, front: dark, back: dark,
        })];
    }, {sky: CLEAR, ui: {fov: 5}, lights: [whiteLamp('lamp', [0,0,0], 1)]}),
    curvatureSaddle: geometryCheck(() => variety('z-x*y'), curvature.negative, glsl`
        float r = inversesqrt(1. + dot(q.xy, q.xy));
        float H = q.x*q.y*r*r*r;
        float K = -r*r*r*r;
    `),


    closeAnalytic: closeSurface(() => lib.ball({radius: 1})),
    closeMarched:  closeSurface(ball),
    // A dark wall at the far limit must leave the lamp 0.05 in front visible.
    distantLamp: furnace(() => [
        solid('wall', {
            at: [0, 0, -94],
            shape: lib.halfSpace({normal: [0, 0, 1]}),
            material: matte({diffuse: CLEAR}),
        }),
    ], {sky: CLEAR, lights: [whiteLamp('lamp', [0, 0, 6], 99.95)]}),

    //---- opaque surfaces ------------------------------------------------
    matte:         one(ball, () => matte({diffuse: WHITE})),
    matteAnalytic: one(() => lib.ball({radius: 1.0}), () => matte({diffuse: WHITE})),
    gloss:         one(ball, () => gloss({diffuse: WHITE, gloss: 0.3, roughness: 0.16})),
    plastic:       one(ball, () => whitePlastic),
    roughMirror:   one(ball, () => metal({specular: WHITE, roughness: 0.25})),

    //Check the material controls directly. A white sky alone cannot tell
    //whether a ray reflected with the right probability or turned too far.
    materialControls: one(ball, () => glsl`
        bool matte = reflectChance(1., 0., 0.) == 0.;
        bool rim = reflectChance(1., 0., 0.2) == 1.;
        bool glass = abs(reflectChance(1.5, 1., 0.) - 0.04) < 0.00001;

        vec3 x = vec3(1., 0., 0.);
        vec3 y = vec3(0., 1., 0.);
        vec3 expected = normalize(3.*x + y);
        bool linear = length(blurDirection(x, y, 0.25) - expected) < 0.00001;

        Material m = defaultMaterial();
        m.surface.diffuse = vec3(matte && rim && glass && linear ? 1. : 0.);
        return m;
    `),

    //Draw until a half-weight path survives. The ball should be white: a
    //survivor is restored to unit weight, and a black path never survives.
    roulette: one(ball, () => glsl`
        Path test;
        for(int i = 0; i < 64; i++){
            test = initializePath(Ray(p, n));
            test.throughput = vec3(0.5);
            roulette(test);
            if(test.keepGoing) break;
        }

        Path dark = initializePath(Ray(p, n));
        dark.throughput = vec3(0.0);
        roulette(dark);

        Material m = defaultMaterial();
        m.surface.diffuse = test.keepGoing && !dark.keepGoing ? test.throughput : vec3(0.0);
        return m;
    `),

    //A long flight is still a scattering flight, even beyond the sky cutoff.
    scatteringDistance: one(ball, () => glsl`
        Path test = initializePath(Ray(p, n));
        test.region = 0;
        bool clear = test.medium.meanFreePath == 0. && !inScatteringMedium(test);
        test.medium.meanFreePath = 2.*maxDist;
        bool longFlight = inScatteringMedium(test);

        Material m = defaultMaterial();
        m.surface.diffuse = vec3(clear && longFlight ? 1. : 0.);
        return m;
    `),

    //Five units of absorbing air cancel the lamp's extra glow.
    //Leaving out meanFreePath must not introduce fog.
    absorbingAir: one(() => lib.ball({radius: 1}),
                      () => material({surface: {emit: [Math.E, Math.E, Math.E], diffuse: CLEAR}}),
                      {ambient: {absorb: [0.2, 0.2, 0.2]}, sky: CLEAR, ui: {fov: 1}}),

    //Weak absorption should add up over many short steps.
    shortSteps: one(ball, () => glsl`
        Path whole = initializePath(Ray(p, n));
        whole.medium.absorb = vec3(0., 0.00005, 0.00007);
        Path pieces = whole;

        applyMedium(whole, 32.);
        for(int i = 0; i < 32; i++) applyMedium(pieces, 1.);

        vec3 expected = exp(-whole.medium.absorb * 32.);
        bool oneStep = length(whole.throughput - expected) < 0.00001;
        bool manySteps = length(pieces.throughput - expected) < 0.00001;
        Material m = defaultMaterial();
        m.surface.diffuse = vec3(oneStep && manySteps ? 1. : 0.);
        return m;
    `),

    //Faint glow through clear, weakly absorbing and strongly absorbing channels.
    emission: one(ball, () => glsl`
        Path test = initializePath(Ray(p, n));
        test.medium.emit = vec3(0.00003);
        test.medium.absorb = vec3(0., 0.00005, 0.03125);
        Path pieces = test;

        applyMedium(test, 32.);
        for(int i = 0; i < 32; i++) applyMedium(pieces, 1.);

        //Integrated glow at optical depths 0, 0.0016 and 1.
        vec3 expected = vec3(0.00096, 0.0009592324, 0.0006068357);
        bool whole = length(test.radiance - expected) < 0.0000002;
        bool split = length(pieces.radiance - expected) < 0.0000002;

        test.hit.objectID = 0;
        test.hit.surface.emit = vec3(0.0001);
        emitFromSurface(test);
        bool surface = length(test.radiance - expected - test.throughput * 0.0001) < 0.0000002;

        //An unclaimed landing must not emit again from the previous surface.
        vec3 before = test.radiance;
        test.hit.objectID = ID_NONE;
        emitFromSurface(test);
        bool unclaimed = test.radiance == before;

        Material m = defaultMaterial();
        m.surface.diffuse = vec3(whole && split && surface && unclaimed ? 1. : 0.);
        return m;
    `),

    //---- glass: refraction, total internal reflection, frost ------------
    glass:         one(ball, () => glass({absorb: CLEAR, ior: 1.5})),
    glassAnalytic: one(() => lib.ball({radius: 1.0}), () => glass({absorb: CLEAR, ior: 1.5})),
    diamond:       one(ball, () => glass({absorb: CLEAR, ior: 2.4})),
    //a material function written by hand: its interior (the ior the exit
    //needs) is read off the body, not written a second time
    handWritten:   one(ball, () => glsl`
        Material m = defaultMaterial();
        m.surface.transmit = 1.0;
        m.medium.ior  = 1.5;
        return m;
    `),
    roughGlass:    one(ball, () => material({surface: {transmit: 1.0, roughness: 0.16}, medium: {ior: 1.5}})),
    frosted:       one(ball, () => glass({absorb: CLEAR, ior: 1.5, transmit: 0.5})),
    frostedCube:   one(() => lib.box({halfSize: [0.7, 0.7, 0.7]}), () => glass({absorb: CLEAR, ior: 1.5, transmit: 0.5})),
    spectralGlass: one(ball, () => glass({absorb: CLEAR, ior: 1.5}),
                       {ui: {dispersion: 0.1}, noisy: true}),

    //---- regions: nesting, sheets, curved light, scattering --------------
    nestedGlass:   furnace(() => [
        solid('core',  {at: [0, 0, 0], shape: lib.ellipsoid({radii: [0.5, 0.5, 0.5]}),
                         material: glass({absorb: CLEAR, ior: 2.0}), nestedIn: 'shell'}),
        solid('shell', {at: [0, 0, 0], shape: ball(), material: glass({absorb: CLEAR, ior: 1.4})}),
    ]),
    //a lacquer is a layer of glass: an opaque body (index-matched to the
    //layer, so only the outer face reflects) nested in a clear shell
    lacquered:     furnace(() => [
        solid('core',  {at: [0, 0, 0], shape: lib.ellipsoid({radii: [0.8, 0.8, 0.8]}),
                         material: whitePlastic, nestedIn: 'shell'}),
        solid('shell', {at: [0, 0, 0], shape: ball(), material: glass({absorb: CLEAR, ior: 1.5})}),
    ]),
    radialSheet: furnace(() => [lampSheet()], {sky: CLEAR}),

    // The outer wall has a more negative distance than the nearby sheet.
    sheetInsideGlass: furnace(() => [
        lampSheet(),
        solid('shell', {at: [0, 0, 6], shape: lib.ball({radius: 5}), scale: 2,
                        material: glass({absorb: CLEAR, ior: 1.5})}),
    ], {sky: CLEAR}),

    //an index-matched sheet with a gloss sheen: reflects or passes, bends nothing
    glossSheet:    furnace(() => [surface('bubble', {at: [0, 0, 0], shape: ball(),
        front: material({surface: {transmit: 1.0, gloss: 0.3}}),
        back:  material({surface: {transmit: 1.0, gloss: 0.3}})})]),
    luneburgLens:  one(() => lib.ball({radius: 1.0}),
                       () => gradedIndex({ior: glsl`sqrt(max(2.0 - dot(q, q), 0.0))`})),

    //From the center of a radial lens every ray travels one radius.
    //The surface glow cancels absorption over exactly 0.25 units.
    absorbingLens: furnace(() => [solid('lens', {
        at: [0, 0, 6], shape: lib.ball({radius: 0.25}),
        material: material({
            surface: {emit: [Math.E, Math.E, Math.E], diffuse: CLEAR},
            medium: {ior: glsl`1.25 - 4.0*dot(q, q)`, absorb: [4, 4, 4]},
        }),
    })], {sky: CLEAR}),

    //Both faces emit half a unit. A long push after entry skips the far face.
    thinSlab: one(() => lib.box({halfSize: [5, 5, 0.0045]}),
                  () => material({surface: {transmit: 1, emit: [0.5, 0.5, 0.5]}}),
                  {sky: CLEAR}),

    //Both faces of this slab emit half a unit. The black sky adds nothing.
    //A walk that skips the exit surface only gives half the expected light.
    glowingSlab: one(() => lib.box({halfSize: [5, 5, 1]}),
                     () => material({surface: {transmit: 1, emit: [0.5, 0.5, 0.5]},
                                     medium: {meanFreePath: 0.2, scatter: 0}}), {sky: CLEAR}),

    subsurface:    one(ball, () => subsurface({absorb: CLEAR, ior: 1.5, meanFreePath: 0.1, scatter: 1.0})),
    roughSubsurface: one(ball, () => material({surface: {transmit: 1.0, roughness: 0.25},
                                               medium: {ior: 1.5, meanFreePath: 0.05, scatter: 0.64}})),
    fog:           one(ball, () => matte({diffuse: WHITE}), {ambient: fog({meanFreePath: 4.0, scatter: 0.49})}),

    //---- thin lens with open aperture ------------------------------------
    //camera-independent by construction (every direction sees 1), so this
    //checks the aperture-disc rays are all valid: no NaN, none lost
    thinLensCamera: one(ball, () => matte({diffuse: WHITE}), {ui: {aperture: 0.2, focusDistance: 5}}),

    //---- light aiming ------------------------------------------------------
    //a lamp of radiance exactly 1 (it emits 1 and reflects nothing) beside the
    //ball: every direction still sees 1, so however diffuse bounces aim at the
    //lamp, their weights must average back to exactly 1
    aimedLight:    furnace(() => [
        solid('thing', {at: [0, 0, 0], shape: ball(), material: matte({diffuse: WHITE})}),
    ], {noisy: true, lights: [
        whiteLamp('lamp', [1.6, 1.1, 0.8], 0.5),
    ]}),

    aimedPanel: one(ball, () => matte({diffuse: WHITE}), {
        noisy: true, lights: [whitePanel()],
    }),
    mixedLights: one(ball, () => matte({diffuse: WHITE}), {
        noisy: true, lights: [whitePanel(), whiteLamp('lamp', [3.2, 2.2, 1.6], 1.0)],
    }),

    //Two lights in the same direction and another on the far side of the ball.
    overlappingLights: furnace(() => [
        solid('thing', {at: [0, 0, 0], shape: ball(), material: matte({diffuse: WHITE})}),
    ], {noisy: true, lights: [
        whiteLamp('nearLamp', [1.6, 1.1, 0.8], 0.5),
        whiteLamp('farLamp', [3.2, 2.2, 1.6], 1.0),
        whiteLamp('backLamp', [-2, 0, -1], 0.4),
    ]}),

    //At the origin the two tiny lamps cover the same cap, with sin(angle)
    //equal to 0.0001. Its cosine rounds to 1 in float32. Check the density
    //directly, with aiming disabled for the actual render of the test ball.
    tinyCones: furnace(() => [
        solid('thing', {at: [0, 0, 0], shape: ball(), material: glsl`
            vec3 origin = vec3(0.);
            vec3 up = vec3(0., 0., 1.);
            LightCone cone;
            bool valid = lightCone(lightSphere(0), origin, up, cone);
            vec3 dir = sampleCone(cone, vec2(0.25, 0.));
            bool spread = abs(length(dir - up) - 0.00005) < 1e-7;

            float density = lightPDF(origin, up, dir, 1./PI, -1);
            bool overlap = abs(density * (3.*PI*1e-8) - 2.) < 0.0001;

            //Just outside both cones only the unavailable lamp contributes.
            vec3 outside = normalize(vec3(0.0002, 0., 1.));
            float fallback = lightPDF(origin, up, outside, 1./PI, -1);
            bool below = abs(fallback - 1./(3.*PI)) < 1e-6;

            Material m = defaultMaterial();
            m.surface.diffuse = vec3(valid && spread && overlap && below ? 1. : 0.);
            return m;
        `}),
    ], {ui: {aimLights: false}, lights: [
        whiteLamp('nearLamp', [0, 0, 10], 0.001),
        whiteLamp('farLamp', [0, 0, 20], 0.002),
        whiteLamp('backLamp', [0, 0, -10], 1),
    ]}),
};
