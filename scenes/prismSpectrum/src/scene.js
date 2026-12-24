import {scene, solid, lib, trace, glsl, material} from '../../../js/scenegen/index.js';
import {glass} from '../../../js/presets/index.js';

// A single white slit. Dispersion in settings.js separates the colors.
const slit = glsl`abs(q.x + 1.0) < 0.10`;
const screen = trace.halfSpace('screen', {
    at: [0, 0, -3],
    normal: [0, 0, 1],
    material: material({diffuse: [0, 0, 0], emit: [0.012, 0.021, 0.04]})
        .where(slit, material({diffuse: [0, 0, 0], emit: [3, 3, 3]})),
});

export default scene({
    objects: [
        solid('prism', {
            shape: lib.triangle({radius: 1.5, halfDepth: 0.7})
                .rotateZ(-90)
                .rotateX(90)
                .rotateY(19),
            material: glass({ior: 1.52}),
        }),
    ],
    environment: screen,
    sky: {type: 'gradient', top: [0.5, 0.68, 1], bottom: [0.005, 0.01, 0.02]},
});
