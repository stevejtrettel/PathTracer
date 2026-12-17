// A pierced brass screen. The distance to the wall sets the shadow offset.
import {scene, solid, lib, knob, glsl} from '../../../js/scenegen/index.js';
import {hyperbolicTiling, gloss, metal, sphereLight} from '../../../js/presets/index.js';

const wire = knob('wire', {
    label: 'Brass width',
    min: 0.012,
    max: 0.11,
    value: 0.044,
});
const studs = knob('studs', {
    label: 'Turquoise radius',
    min: 0,
    max: 0.24,
    value: 0.115,
});
const brass = metal({specular: [0.99, 0.58, 0.21], gloss: 0.66, roughness: 0.23});
const turquoise = gloss({diffuse: [0.012, 0.42, 0.34], gloss: 0.12, roughness: 0.17});

export default scene({
    objects: [
        solid('lace', {
            shape: hyperbolicTiling([5, 4], {
                faces: false,
                edges: wire,
                vertices: studs,
                depth: 0.009,
                relief: 0.007,
            }),
            material: brass.where(glsl`tileData.x == 2.0`, turquoise),
        }),
        solid('rim', {
            shape: lib.torus({ringRadius: 1, tubeRadius: 0.022}),
            material: brass,
        }),
        solid('wall', {
            at: [0, 0, -0.095],
            shape: lib.halfSpace({normal: [0, 0, 1]}),
            material: gloss({diffuse: [0.21, 0.085, 0.044], gloss: 0.01, roughness: 0.5}),
        }),
    ],
    lights: [
        sphereLight({at: [-2, 2.5, 2.6], radius: 1.35, power: 3.6}),
    ],
    sky: {type: 'gradient', top: [0.67, 0.81, 1], bottom: [0.14, 0.095, 0.08]},
    march: {epsilon: 0.000018, normalEpsilon: 0.000036, maxSteps: 500},
});
