// Same glaze and light. Left is opaque, right scatters inside the wall.
import {trace, scene, solid, shapes, knob, glsl} from '../../../js/scenegen/index.js';
import {gloss, subsurface, sphereLight, matte} from '../../../js/presets/index.js';
import source from './bowl.glsl?raw';

const {flutedBowl} = shapes(source);

const wall = knob('wall', {
    label: 'Wall thickness',
    min: 0.02,
    max: 0.14,
    step: 0.001,
    value: 0.062,
});
const meanFreePath = knob('flight', {
    label: 'Mean free path',
    min: 0.006,
    max: 0.1,
    step: 0.001,
    value: 0.016,
});
const tint = knob('ivory', {type: 'color', label: 'Body tint', value: [0.95, 0.88, 0.75]});
const roughness = knob('satinBlur', {
    label: 'Glaze roughness',
    min: 0.03,
    max: 0.7,
    value: 0.34,
});

const shape = flutedBowl({wall});
const glaze = {
    gloss: 0.055,
    roughness: glsl`${roughness}*(1. + 0.36*(fbm(3.5*q) - 0.47) + 0.12*(valueNoise(168.*q) - 0.5))`,
};

export default scene({
    objects: [false, true].map((scattering, i) => solid(scattering ? 'translucent' : 'opaque', {
        at: [(i - 0.5)*2.4, 1.085, 0],
        shape,
        material: scattering
            ? subsurface({...glaze, tint, depth: 0.14, meanFreePath})
            : gloss({...glaze, diffuse: tint}),
    })),
    lights: [
        sphereLight({name: 'back', at: [0, 4.8, -4.6], radius: 2.25, power: 5, color: [1, 0.91, 0.8]}),
        sphereLight({name: 'fill', at: [0, 5.4, 4], radius: 2.3, power: 3.2, color: [0.81, 0.9, 1]}),
    ],
    environment: trace.halfSpace('table', {
        normal: [0, 1, 0],
        material: matte({diffuse: [0.058, 0.069, 0.088]}),
    }),
    sky: {type: 'gradient', top: [0.34, 0.41, 0.51], bottom: [0.12, 0.11, 0.1]},
    march: {interior: 'march', epsilon: 0.00008},
});
