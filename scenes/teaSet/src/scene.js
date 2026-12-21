import {scene, solid, profile, lib, glsl, knob} from '../../../js/scenegen/index.js';
import {celadon, stoneware, gloss, glass, oak, maple, walnut, windowRoom} from '../../../js/presets/index.js';

// A side-handled teapot in a hare's-fur glaze and two celadon cups, set out
// on a slatted tea tray. Every drawing is [radius, height] and stands on y = 0.

const sheen = knob('glaze', {
    label: 'Glaze roughness',
    min: 0.03,
    max: 0.4,
    value: 0.11,
});
const rust = knob('rust', {
    label: 'Rust in the glaze',
    min: 0,
    max: 1,
    value: 0.55,
});
const level = knob('teaLevel', {
    label: 'Tea level',
    min: 0.2,
    max: 0.86,
    value: 0.74,
});

const slice = (low, high) => profile.box({halfSize: [3, (high - low)/2]}).translate([0, (low + high)/2]);
const line = (a, b, thickness) => profile.segment({a, b}).round(thickness);
const ring = (r, y, halfWidth, halfHeight) => profile.box({halfSize: [halfWidth, halfHeight], rounding: 0.015})
    .translate([r, y]);


// --- teapot ---

// The body is a flattened ball: a circle set out from the axis and turned,
// which leaves a flat floor and a flat shoulder as wide as that offset.
const belly = 0.62;                 // radius of the circle
const flat = 0.42;                  // how far it sits from the axis
const middle = 0.72;                // height of its center
const shoulder = middle + belly;    // the flat top
const collar = flat + 0.07;         // the raised ring the lid sits in
const body = profile.circle({radius: belly}).translate([flat, middle])
    .union(profile.box({halfSize: [flat, belly]}).translate([0, middle]))
    .union(ring(0.4, 0.05, 0.05, 0.05), {blend: 0.03})
    .union(ring(collar, shoulder + 0.02, 0.035, 0.05), {blend: 0.04})
    .revolve();

// The lid is a shallow dome inside the collar, with a flat button to lift it by.
const dome = 1.1;
const reach = Math.asin((collar - 0.05)/dome);
const crown = shoulder + 0.04 + dome*(1 - Math.cos(reach));
const lid = profile.arc({radius: dome, halfAngle: reach*180/Math.PI})
    .rotate(90)
    .translate([0, crown - dome])
    .round(0.03)
    .union(line([0, crown], [0, crown + 0.1], 0.04))
    .union(profile.box({halfSize: [0.11, 0.035], rounding: 0.035}).translate([0, crown + 0.14]), {blend: 0.04})
    .revolve();

// The spout is short and fat where it leaves the body, and narrows to its
// mouth. It is drawn upright, leaned over and bored along its length.
const spoutTilt = 52;
const spoutAt = [-1.12, 0.98, 0];
const spout = lib.cone({halfHeight: 0.4, radiusLow: 0.3, radiusHigh: 0.105})
    .round(0.02)
    .rotateZ(spoutTilt)
    .translate(spoutAt);
const bore = lib.capsule({a: [0, 0, 0], b: [0, 0.7, 0], radius: 0.07})
    .rotateZ(spoutTilt)
    .translate(spoutAt);

// The handle stands out at a right angle to the spout. It is a hollow
// sleeve, far longer than the spout, that opens into a trumpet at its end.
const sleeve = line([0.12, 0], [0.145, 0.78], 0.03)
    .union(line([0.145, 0.78], [0.215, 1.04], 0.03), {blend: 0.12})
    .revolve();
const handle = sleeve.rotateX(68).translate([0, 0.84, 0.78]);

const pot = body
    .union(spout, {blend: 0.1})
    .union(handle, {blend: 0.08})
    .subtract(bore);

// Hare's fur: streaks of rust run down through a black glaze, and gather
// high on the pot where the glaze is thinnest. The seam of the angle is
// turned to the handle side, where the handle hides it.
const fur = glsl`
    vec3 hareFur(vec3 q, float rust){
        float around = atan(q.x, -q.z);
        float streak = fbm(vec3(64.*around, 1.1*q.y, 2.*length(q.xz)));
        float thin = smoothstep(0.5, 1.6, q.y);
        float amount = smoothstep(0.74, 0.98, streak + 0.4*thin + 0.45*rust - 0.2);
        return mix(vec3(0.016, 0.011, 0.009), vec3(0.4, 0.13, 0.03), amount);
    }
`;
const tenmoku = gloss({diffuse: glsl`hareFur(q, ${rust})`, gloss: 0.09, roughness: sheen});
const clay = stoneware({scale: 0.6, pigment: [0.5, 0.36, 0.28], iron: 0.2, roughness: 0.5});
// The glaze stops in a wavering line above the foot.
const footline = (height, wobble) => glsl`q.y < ${height} + ${wobble}*valueNoise(25.*q)`;


// --- cups ---

// A cup is a floor, a wall that opens a little toward the rim, and a foot ring.
const cupHeight = 0.95;
const cup = line([0, 0.11], [0.42, 0.11], 0.05)
    .union(line([0.46, 0.14], [0.53, cupHeight], 0.035), {blend: 0.05})
    .union(ring(0.3, 0.035, 0.04, 0.035), {blend: 0.02})
    .revolve();
// The tea fills the inside of that wall up to its level.
const tea = lib.cone({halfHeight: 0.36, radiusLow: 0.421, radiusHigh: 0.482})
    .translate([0, 0.52, 0])
    .intersect(lib.halfSpace({normal: [0, 1, 0]}).translate([0, level, 0]));

const ironRim = gloss({diffuse: [0.16, 0.06, 0.022], roughness: 0.22});
const jade = celadon({pigment: [0.92, 1.12, 1.02], cells: 6, crackle: 0.45, roughness: sheen})
    .where(glsl`q.y > ${cupHeight + 0.012} + 0.008*(valueNoise(14.*q) - 0.5)`, ironRim)
    .where(footline(0.1, 0.012), clay);


// --- tray ---

// Slats lie side by side inside a frame, with gaps between them for spilled
// tea to drain through. The tray is hollow underneath.
const trayHalf = [3.3, 1.95];       // half its width and depth
const trayTop = 0.36;
const rail = 0.16;                  // width of the frame
const count = 9;
const pitch = 2*(trayHalf[1] - rail)/count;
const gap = 0.05;
const edge = 0.02;
const frame = lib.box({halfSize: [trayHalf[0] - edge, trayTop/2 - edge, trayHalf[1] - edge]})
    .round(edge)
    .subtract(lib.box({halfSize: [trayHalf[0] - rail, 1, trayHalf[1] - rail]}))
    .translate([0, trayTop/2, 0]);
const slatHalf = 0.05;
const slats = lib.box({halfSize: [trayHalf[0] - rail, slatHalf - edge, (pitch - gap)/2 - edge]})
    .round(edge)
    .repeat({spacing: pitch, limit: [0, 0, (count - 1)/2]})
    .translate([0, trayTop - slatHalf - 0.015, 0]);

// Each slat is cut from a different part of the plank.
const bamboo = maple({
    textured: true,
    bump: 0.0006,
    scale: 0.7,
    figure: 0.25,
    ringsPerUnit: 18,
    pigment: [1.0, 0.76, 0.42],
    offset: glsl`vec3(5.3, 0.37, 0.)*floor(q.z/${pitch} + 0.5)`,
    roughness: 0.3,
});
const darkWood = walnut({textured: true, bump: 0.0006, scale: 0.8, pigment: [0.72, 0.6, 0.52], roughness: 0.34});

const rest = trayTop - 0.014;       // the top of the slats
const potAt = [0.35, rest, -0.4];
const potTurn = {axis: [0, 1, 0], angle: 55};
const fullAt = [-1.75, rest, 0.8];
const emptyAt = [2.2, rest, 0.95];
const cupSize = 0.8;         // the cups are small beside the pot

export default scene({
    objects: [
        solid('frame', {at: [0, 0.001, 0], shape: frame, material: darkWood}),
        solid('slats', {at: [0, 0.001, 0], shape: slats, material: bamboo}),
        solid('pot', {
            at: potAt,
            rotate: potTurn,
            shape: pot,
            material: tenmoku.where(footline(0.12, 0.02), clay),
        }),
        solid('lid', {
            at: potAt,
            rotate: potTurn,
            shape: lid,
            material: tenmoku,
        }),
        solid('tea', {
            at: fullAt,
            scale: cupSize,
            shape: tea,
            material: glass({ior: 1.33, tint: [0.86, 0.84, 0.32], depth: 0.6}),
        }),
        solid('fullCup', {at: fullAt, scale: cupSize, shape: cup, material: jade}),
        solid('emptyCup', {
            at: emptyAt,
            scale: cupSize,
            rotate: {axis: [0, 1, 0], angle: 70},
            shape: cup,
            material: jade,
        }),
    ],
    environment: windowRoom({
        table: oak({scale: 1.3, rays: 0.2, pigment: [0.6, 0.6, 0.62], roughness: 0.46}),
        power: 6.5,
        fill: 2.4,
        windowZ: -1.4,
    }),
    glsl: [fur],
    march: {epsilon: 0.00008},
});
