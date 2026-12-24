import {scene, solid, lib, varieties, knob, glsl} from '../../../js/scenegen/index.js';
import {portraitStudio, walnut, metal, marble} from '../../../js/presets/index.js';

const cut = knob('cutRadius', {
    label: 'Cut radius',
    min: 2.95,
    max: 3.28,
    value: 3.1,
});
const radius = knob('nodeRadius', {
    label: 'Node radius',
    min: 0,
    max: 0.22,
    step: 0.005,
    value: 0.075,
});
const grain = knob('grain', {
    label: 'Metal grain',
    min: 0,
    max: 1,
    value: 0.72,
});

// Solve F = Fx = Fz = 0 on y = 0, where symmetry gives Fy = 0.
// Six points generate pentagons. One more lies on the rotation axis.
const seeds = [
    [-0.919011682,  0.283990228],
    [-0.665003100, -0.537998810],
    [ 0.665003100,  0.537998810],
    [ 0.919011682, -0.283990228],
    [ 1.075997619, -0.792007391],
    [ 2.406003820,  0.283990228],
];
const bead = lib.ball({radius});

function pentagon([x, z]){
    const ring = bead.translate([Math.abs(x), 0, z]).radial(5, {axis: 'z'});
    return x < 0 ? ring.rotateZ(36) : ring;
}
const pole = bead.translate([0, 0, 2.689994048]);
const nodes = seeds.map(pentagon).reduce((a, b) => a.union(b), pole);

const flecks = glsl`(fbm(95.0*q) - 0.5) * ${grain}`;
const pewter = metal({
    specular: glsl`vec3(0.36, 0.40, 0.44) * (1.0 + ${flecks})`,
    roughness: glsl`0.22 + 0.32*${flecks}`,
    bump: {pattern: flecks, depth: 0.002},
});
const wood = walnut({
    scale: 1.25, ringsPerUnit: 8, figure: 1.25, pigment: [1.65, 1.52, 1.42],
    gloss: 0.055, roughness: 0.28, textured: true, bump: 0.002,
});

const quintic = varieties.dervish({view: 'affine'});
const window = lib.ball({radius: cut});
const carving = quintic.intersect(window);
// Stand the positive z axis upright. The five feet meet the sphere
// about 0.48 units above its south pole. Seat them just inside the plinth.
const size = 0.6;
const top = -1.56;
const at = [0, glsl`${top} + ${size}*(${cut} - 0.51)`, 0];
const rotate = {axis: [1, 0, 0], angle: -90};

export default scene({
    objects: [
        solid('plinth', {
            at: [0, top - 0.16, 0],
            shape: lib.cylinder({radius: 1.25, halfHeight: 0.16, rounding: 0.018}),
            material: marble({scale: 0.8, roughness: 0.23})
                .where(glsl`abs(q.y + 0.1) < 0.013`, pewter),
        }),
        solid('nodes', {
            at,
            shape: nodes.scale(size),
            rotate,
            material: pewter,
        }),
        solid('quintic', {
            at,
            shape: carving.scale(size),
            rotate,
            material: wood,
        }),
    ],
    environment: portraitStudio({
        size: 1.9, floor: top - 0.32, color: [0.095, 0.119, 0.14], key: 10,
    }),
    march: {epsilon: 0.00008, maxSteps: 550},
});
