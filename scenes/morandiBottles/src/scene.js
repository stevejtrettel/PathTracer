import {scene, solid, profile, lib, trace, glsl, knob} from '../../../js/scenegen/index.js';
import {matte, gloss, celadon, stoneware, oak, quadLight} from '../../../js/presets/index.js';

// Seven glazed vessels crowded together on a shelf, arranged after
// Giorgio Morandi.

const sheen = knob('glaze', {
    label: 'Glaze roughness',
    min: 0.03,
    max: 0.5,
    value: 0.15,
});
const iron = knob('iron', {
    label: 'Iron spots',
    min: 0,
    max: 0.6,
    value: 0.28,
});

// Each drawing is [radius, height]. A block is a rectangle centered on the
// axis at height y, reaching r outward and h up and down.
const block = (r, y, h, rounding = 0) => profile.box({
    halfSize: [r, h],
    rounding,
}).translate([0, y]);
const mouth = (r, y) => block(r, y, 0.14, 0.02);

const tall = block(0.4, 0.78, 0.78, 0.14)
    .union(block(0.115, 2.0, 0.55, 0.02), {blend: 0.42})
    .union(block(0.15, 2.5, 0.05, 0.03))
    .subtract(mouth(0.075, 2.55));

const jar = block(0.64, 0.52, 0.52, 0.34)
    .union(block(0.33, 1.1, 0.14, 0.03), {blend: 0.12})
    .subtract(mouth(0.26, 1.24));

const cone = profile.triangle({a: [0, 0.85], b: [0.4, 0.85], c: [0, 2.55]});
const flask = block(0.4, 0.5, 0.5, 0.08)
    .union(cone, {blend: 0.1})
    .intersect(block(1, 0.95, 0.95))
    .union(block(0.125, 1.93, 0.06, 0.03))
    .subtract(mouth(0.07, 1.99));

// A small bowl on a foot and a short stem, drawn as one outline so the
// three parts are a single piece.
const bowl = profile.circle({radius: 0.43}).translate([0, 0.7])
    .intersect(block(1, 0.39, 0.39));
const cup = block(0.25, 0.035, 0.035, 0.015)
    .union(block(0.09, 0.2, 0.2), {blend: 0.09})
    .union(bowl, {blend: 0.12})
    .subtract(profile.circle({radius: 0.385}).translate([0, 0.71]));

// A dark bottle that stands behind the others and shows between them.
const dark = block(0.3, 0.6, 0.6, 0.1)
    .union(block(0.085, 1.65, 0.5, 0.02), {blend: 0.3})
    .union(block(0.12, 2.12, 0.045, 0.025))
    .subtract(mouth(0.05, 2.17));

// A ten-sided canister with a lid.
const canister = profile.polygon({sides: 10, radius: 0.4})
    .extrude(0.5)
    .rotateX(90)
    .round(0.015)
    .union(lib.cylinder({
        radius: 0.3,
        halfHeight: 0.05,
        rounding: 0.02,
    }).translate([0, 0.56, 0]))
    .union(lib.ball({radius: 0.07}).translate([0, 0.66, 0]));

// A slab-built square bottle with a short round neck.
const bottle = lib.box({halfSize: [0.42, 0.66, 0.27]}).round(0.03)
    .union(lib.cylinder({
        radius: 0.13,
        halfHeight: 0.1,
        rounding: 0.02,
    }).translate([0, 0.76, 0]));

// Bare clay shows wherever the glaze stops short.
const clay = stoneware({scale: 0.6, pigment: [0.56, 0.42, 0.34], iron, roughness: 0.55});
const ironRim = gloss({diffuse: [0.18, 0.067, 0.023], roughness: 0.22});

// A glaze thins to iron brown above \`rim\` and stops in a wavering line
// above the foot. Heights are measured from the bottom of the vessel.
const fired = (glaze, {rim, foot = 0.07, edge = ironRim, base = 0}) => glaze
    .where(glsl`q.y > ${base + rim} + 0.012*(valueNoise(12.*q) - 0.5)`, edge)
    .where(glsl`q.y < ${base + foot} + 0.014*valueNoise(27.*q)`, clay);

const paleCeladon = celadon({pigment: [1.25, 1.08, 1.02], cells: 9, crackle: 0.4, roughness: sheen});
const blueCeladon = celadon({pigment: [0.16, 0.3, 0.42], cells: 4, crackle: 0.35, roughness: sheen});
const honey = stoneware({offset: [2, 0, 0], pigment: [0.72, 0.43, 0.2], iron, roughness: sheen, gloss: 0.09});
const oatmeal = stoneware({scale: 0.82, iron, roughness: sheen, gloss: 0.095});
const bisque = stoneware({scale: 0.4, pigment: [0.9, 0.86, 0.8], iron: 0.07, roughness: 0.6, gloss: 0.02});

// Tenmoku: black where the glaze lies thick, rust where it runs thin.
const tenmoku = gloss({
    diffuse: glsl`mix(vec3(0.014, 0.01, 0.008), vec3(0.34, 0.1, 0.025),
        smoothstep(0.42, 0.75, fbm(vec3(9.*q.x, 1.5*q.y, 9.*q.z)) + 0.3*smoothstep(0.9, 2.1, q.y)))`,
    gloss: 0.09,
    roughness: sheen,
});
// A thin ash glaze picks up the blue of the square bottle.
const ash = stoneware({
    scale: 0.55, pigment: [0.47, 0.54, 0.51], iron: 0.09, roughness: sheen, gloss: 0.06,
});
const paleRim = gloss({diffuse: [0.62, 0.6, 0.5], roughness: sheen});

const vessel = (name, at, drawing, material) => solid(name, {
    at,
    shape: drawing.revolve(),
    material,
});

const plaster = matte({diffuse: glsl`vec3(0.5, 0.45, 0.37)*(0.92 + 0.16*fbm(1.3*p))`});

export default scene({
    objects: [
        vessel('dark', [0.08, 0, -0.62], dark, fired(tenmoku, {rim: 2.09})),
        vessel('tall', [-0.62, 0, -0.1], tall, fired(paleCeladon, {rim: 2.47})),
        vessel('flask', [0.8, 0, -0.25], flask, fired(oatmeal, {rim: 1.9})),
        vessel('jar', [0.2, 0, 0.3], jar, fired(honey, {rim: 1.2})),
        vessel('cup', [-0.85, 0, 0.68], cup, fired(ash, {rim: 0.73, edge: paleRim, foot: 0.09})),
        solid('canister', {
            at: [-1.5, 0.515, -0.05],
            rotate: {axis: [0, 1, 0], angle: 9},
            shape: canister,
            material: bisque,
        }),
        solid('bottle', {
            at: [1.42, 0.69, 0.25],
            rotate: {axis: [0, 1, 0], angle: 14},
            shape: bottle,
            material: fired(blueCeladon, {rim: 1.5, base: -0.69}),
        }),
        solid('shelf', {
            at: [0, -0.12, -0.2],
            shape: lib.box({halfSize: [7, 0.12, 1.7]}),
            material: oak({scale: 0.9, rays: 0.3, pigment: [0.62, 0.6, 0.58], roughness: 0.5}),
        }),
    ],
    lights: [
        quadLight({
            name: 'window', at: [-6, 4, 4.5],
            u: [1.6, 0, 1.6], v: [0, 2.4, 0],
            power: 5.5, color: [1, 0.93, 0.82],
        }),
        quadLight({
            name: 'fill', at: [7, 3, 5],
            u: [1.5, 0, -1.5], v: [0, 2, 0],
            power: 1.2, color: [0.85, 0.9, 1],
        }),
    ],
    environment: trace.halfSpace('wall', {at: [0, 0, -2.2], normal: [0, 0, 1], material: plaster}),
    sky: {type: 'solid', color: [0.2, 0.19, 0.17]},
});
