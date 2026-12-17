import {scene, solid, lib, trace, knob, glsl, material} from '../../../js/scenegen/index.js';
import {light, glass, gloss, quadLight} from '../../../js/presets/index.js';

const emit = knob('ringEmission', {
    label: 'Ring emission',
    type: 'color',
    value: [1, 0.31, 0.065],
});
const radius = knob('ringTube', {
    label: 'Ring tube radius',
    min: 0.1,
    max: 0.52,
    value: 0.36,
});
const heat = knob('emberPower', {
    label: 'Knot glow',
    min: 0,
    max: 7,
    value: 0.62,
});
const depth = knob('emberDepth', {
    label: 'Knot tint depth',
    min: 0.1,
    max: 2,
    value: 0.65,
});

// The same color is emitted once at the surface or per unit of distance inside.
function halo(name, x, material) {
    return solid(name, {
        at: [x, 1.42, 0],
        shape: lib.torus({ringRadius: 0.86, tubeRadius: radius}),
        material,
    });
}

// The knot emits throughout its volume, like the right ring. The glass
// bends the light and absorbs more blue and green than red.
const knotScale = 0.68;
const orbitRadius = 0.48;
const tubeRadius = 0.32;
const knot = lib.torusKnot({
    ringRadius: 1.15,
    orbitRadius,
    tubeRadius,
    turns: 2,
    twists: 3,
}).rotateY(90).scale(knotScale);
const molten = glass({
    tint: [0.94, 0.21, 0.035],
    depth,
    roughness: 0.065,
    glow: glsl`${heat} * vec3(1., 0.075, 0.008)`,
});

export default scene({
    objects: [
        halo('surfaceRing', -2.78, light({emit})),
        halo('volumeRing', 2.78, material({transmit: 1, glow: emit})),
        solid('trefoil', {
            at: [0, (orbitRadius + tubeRadius) * knotScale, 2.05],
            shape: knot,
            material: molten,
        }),
    ],
    environment: trace.halfSpace('floor', {
        normal: [0, 1, 0],
        material: gloss({diffuse: [0.14, 0.12, 0.13], roughness: 0.24}),
    }),
    lights: [quadLight({at: [0, 5, 2], u: [1.6, 0, 0], v: [0, 0, 0.22], power: 3})],
    sky: {type: 'gradient', top: [0.035, 0.05, 0.09], bottom: [0.002, 0.003, 0.006]},
});
