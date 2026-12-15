import {scene, solid, lib, trace, glsl, knob} from '../../../js/scenegen/index.js';
import {glass, gloss, quadLight} from '../../../js/presets/index.js';

const heat = knob('emberPower', {
    label: 'Interior glow',
    min: 0,
    max: 7,
    value: 1.1,
});
const depth = knob('emberDepth', {
    label: 'Tint depth',
    min: 0.1,
    max: 2,
    value: 0.65,
});

const molten = glass({
    tint: [0.94, 0.21, 0.035],
    depth,
    roughness: 0.065,
    glow: glsl`${heat} * vec3(1., 0.115, 0.012)`,
});

const knot = lib
    .torusKnot({
        ringRadius: 1.15,
        orbitRadius: 0.48,
        tubeRadius: 0.32,
        turns: 2,
        twists: 3,
    })
    .rotate([0, 1, 0], 30);

export default scene({
    objects: [
        solid('trefoil', {
            at: [0, 0.8, 0],
            shape: knot,
            material: molten,
        }),
    ],
    environment: trace.halfSpace('floor', {
        normal: [0, 1, 0],
        material: gloss({diffuse: [0.042, 0.048, 0.062], roughness: 0.48}),
    }),
    sky: {type: 'solid', color: [0.1, 0.12, 0.18]},
    lights: [quadLight({at: [-4, 4, -2], u: [0, 0, 3], v: [1, 1, 0], power: 4})],
});
