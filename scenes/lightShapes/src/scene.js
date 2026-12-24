import {scene, solid, lib, trace, knob, glsl} from '../../../js/scenegen/index.js';
import {
    metal,
    metals,
    gloss,
    matte,
    sphereLight,
    quadLight,
} from '../../../js/presets/index.js';

const radius = knob('lightSize', {
    label: 'Sphere radius',
    min: 0.25,
    max: 1.6,
    value: 0.88,
});
const panelPower = knob('panelPower', {
    label: 'Panel power',
    max: 14,
    value: 3,
});

// A larger sphere spreads the same light over an area proportional to r².
const power = glsl`13.16 / (${radius} * ${radius})`;

export default scene({
    objects: [
        solid('brass', {
            at: [-0.72, 1, 0],
            shape: lib.torus({ringRadius: 0.74, tubeRadius: 0.26}),
            material: metal({specular: metals.brass, roughness: 0.11}),
        }),
        solid('jade', {
            at: [1.02, 0.66, 0.3],
            shape: lib.ball({radius: 0.66}),
            material: gloss({diffuse: [0.025, 0.32, 0.28], roughness: 0.14}),
        }),
    ],
    environment: trace.halfSpace('floor', {
        normal: [0, 1, 0],
        material: matte({diffuse: [0.54, 0.48, 0.4]}),
    }),

    // Dim the sky so that the shadows and highlights come from the two lights.
    sky: {type: 'solid', color: [0.13, 0.15, 0.2]},
    lights: [
        sphereLight({name: 'key', at: [-3.5, 5, 2], radius, power}),
        // Each vector runs from the center to the midpoint of an edge.
        quadLight({
            name: 'panel',
            at: [4, 2.6, 0],
            u: [0, 1.8, 0],
            v: [0, 0, 1],
            power: panelPower,
        }),
    ],
});
