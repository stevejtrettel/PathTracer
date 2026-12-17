// Two drinks at the front, framed against the gin, vermouth and Campari.
import {scene, solid, lib, trace, glsl, knob} from '../../../js/scenegen/index.js';
import {glass, gloss, walnut, quadLight, pointCloudDistance} from '../../../js/presets/index.js';
import {rocksGlass, pour} from './rocksGlass.js';
import {barRoom, bottle, polish} from '../../bar.js';

const cut = knob('facetDepth', {
    label: 'Crystal cuts',
    min: 0,
    max: 0.045,
    step: 0.001,
    value: 0.028,
});
const strength = knob('strength', {
    label: 'Bitters',
    min: 0.3,
    max: 2,
    step: 0.01,
    value: 1,
});

const melt = knob('iceMelt', {
    group: 'Ice',
    label: 'Melt depth',
    min: 0,
    max: 0.055,
    step: 0.001,
    value: 0.032,
});
const pits = knob('icePits', {
    group: 'Ice',
    label: 'Dimple depth',
    min: 0,
    max: 0.016,
    step: 0.001,
    value: 0.005,
});

const crystal = rocksGlass(cut);
const blank = lib.box({halfSize: [0.455, 0.49, 0.455]}).round(0.125);
const bubbles = lib.ball({radius: 0.04}).translate([0.15, 0.23, 0.29])
    .union(lib.ball({radius: 0.018}).translate([0.19, 0.30, 0.27]))
    .union(lib.ball({radius: 0.03}).translate([-0.21, 0.37, 0.18]));

function rocks(name, x, z, yaw, level, absorb, seed){
    // Broad melt first, then the much shallower dimples that break up
    // the highlights. Both cuts follow the cube when it tilts.
    const cube = blank
        .weather({scale: 0.38, depth: melt, layers: 0, seed})
        .hammer({scale: 0.135, depth: pits, seed});
    const at = [x, 0.0004, z];
    const floatCube = shape => shape
        .rotate([0, 0, 1], 12)
        .rotate([0, 1, 0], yaw)
        .translate([-0.04, level - 0.39, 0]);

    // A cheap cylinder bounds each of the two revolved profiles.
    const bound = glsl`cylinderSlab(q - vec3(0, 1.05, 0), 1.12, 1.06)`;
    return [
        solid(name + 'Glass', {
            at,
            bound,
            shape: crystal,
            material: glass({ior: 1.56, absorb: [0.013, 0.006, 0.004]}),
        }),
        solid(name + 'Ice', {
            at,
            shape: floatCube(cube.subtract(bubbles)),
            material: glass({ior: 1.31, absorb: [0.04, 0.018, 0.01], roughness: 0.045}),
        }),
        // Use the same worn exterior for displacement so the bubbles stay dry.
        solid(name, {
            at,
            bound,
            shape: pour(level).subtract(floatCube(cube)),
            material: glass({ior: 1.36, absorb: glsl`${strength}*${absorb}`}),
        }),
    ];
}

// The little points on the far wall become discs through the open lens.
const lamps = pointCloudDistance('barLamps', [
    [-5.55, 1.45, -11], [-4.94, 1.8, -11], [-3.8, 2.25, -11],
    [2.45, 2.06, -11], [3.35, 1.63, -11], [3.95, 1.76, -11],
]);
const glow = glsl`vec3(0.012, 0.125, 0.155)*(0.28 + 0.72*exp(-0.42*p.y))
    + vec3(6., 2.76, 0.57)*(1. - smoothstep(0.074, 0.09, ${lamps}(p)))`;

export default scene({
    objects: [
        ...rocks('negroni', 1.10, 0, 26, 1.49, [0.2, 2.18, 3.5], 0.39),
        ...rocks('secondDrink', -1.43, -1.4, -32, 1.46, [0.18, 1.65, 3.1], 2.73),
        bottle('gin', 3.85, -4.6, {
            baseRadius: 1.1, baseHeight: 1.42, neckHeight: 1.3, fill: -0.12,
            tint: [0.52, 0.14, 0.08], absorb: [0.03, 0.015, 0],
        }),
        bottle('vermouth', -3.7, -6, {
            baseRadius: 0.86, baseHeight: 2.5, neckHeight: 1.75, fill: 0.84,
            tint: [0.68, 0.34, 1.4], absorb: [0.43, 0.95, 1.72],
        }),
        bottle('campari', -0.35, -7.8, {
            baseRadius: 0.93, baseHeight: 3.25, neckHeight: 1, fill: 0.55,
            absorb: [0.32, 2.85, 2.05],
        }),
    ],
    lights: [
        trace.quad('backdrop', {
            at: [0, 5, -11],
            u: [12, 0, 0],
            v: [0, 5, 0],
            material: gloss({diffuse: [0, 0, 0], gloss: 0, emit: glow}),
        }),
        quadLight({
            name: 'edge',
            at: [-5.45, 2.3, -3.05],
            u: [0, 2.2, 0],
            v: [0, 0, 0.8],
            color: [0.52, 0.8, 1],
            power: 7,
        }),
        quadLight({
            name: 'key',
            at: [-4.8, 2.6, 1.3],
            u: [0, 2.45, 0],
            v: [0, 0, 0.44],
            color: [1, 0.86, 0.68],
            power: 8,
        }),
        quadLight({
            name: 'strip',
            at: [5.5, 2.4, 0.5],
            u: [0, 2.3, 0],
            v: [0, 0, 0.31],
            color: [0.74, 0.88, 1],
            power: 9,
        }),
        quadLight({
            name: 'back',
            at: [0.3, 4.4, -3.5],
            u: [2.2, 0, 0],
            v: [0, 0, 0.68],
            color: [1, 0.69, 0.43],
            power: 11,
        }),
    ],
    environment: barRoom(0.38, walnut({
        point: glsl`p`,
        scale: 2.6,
        figure: 0.48,
        pigment: [0.56, 0.61, 0.68],
        gloss: 0.16,
        roughness: polish,
    })),
    march: {epsilon: 0.00011},
});
