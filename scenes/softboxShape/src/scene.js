import {scene, solid, lib, trace, glsl, knob} from '../../../js/scenegen/index.js';
import {metal, metals, matte, quadLight} from '../../../js/presets/index.js';

const width = knob('boxWidth', {
    label: 'Panel half-width',
    min: 0.55,
    max: 3.2,
    value: 0.72,
});

// Both panels have the same area. The right one changes shape.
const copper = metal({specular: metals.copper, roughness: 0.06});
const shape = lib.ball({radius: 1});

export default scene({
    objects: [
        solid('copperBall', {
            at: [0, 1, 0],
            shape,
            material: copper,
        }),
    ],
    lights: [
        quadLight({
            name: 'squarePanel',
            at: [-3, 3.6, 2.4],
            u: [0, 0, 1.3],
            v: [0, 1.3, 0],
            power: 4,
        }),
        quadLight({
            name: 'variablePanel',
            at: [3, 3.6, 2.4],
            u: glsl`vec3(0., 0., ${width})`,
            v: glsl`vec3(0., 1.69 / ${width}, 0.)`,
            power: 4,
        }),
    ],
    environment: trace.halfSpace('ground', {
        normal: [0, 1, 0],
        material: matte({diffuse: [0.095, 0.11, 0.13]}),
    }),
    sky: {type: 'gradient', top: [0.65, 0.72, 0.82], bottom: [0.02, 0.025, 0.03]},
});
