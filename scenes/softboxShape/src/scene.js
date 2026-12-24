import {scene, solid, lib, glsl, knob} from '../../../js/scenegen/index.js';
import {metal, metals, quadLight} from '../../../js/presets/index.js';

const width = knob('boxWidth', {label: 'Panel half-width', min: 0.12, max: 1.8, value: 1.3});

// The panel extends from its center in both directions along u and v.
const panel = quadLight({
    at: [0, 0.65, 0],
    u: glsl`vec3(${width}, 0, 0)`,
    v: [0, 0.4, 0],
    power: 0.85,
});

export default scene({
    lights: [panel],
    objects: [solid('floor', {
        at: [0, -0.06, 1.3],
        shape: lib.box({halfSize: [1.88, 0.06, 1.4]}).round(0.025),
        material: metal({specular: metals.copper, roughness: 0.1}),
    })],
    sky: {type: 'solid', color: [0.10, 0.19, 0.31]},
});
