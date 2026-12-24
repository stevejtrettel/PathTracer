import {scene, solid, lib, knob} from '../../../js/scenegen/index.js';
import {proceduralColor, gloss, studio} from '../../../js/presets/index.js';
import source from './waves.glsl?raw';

const bend = knob('bend', {label: 'Bend', min: 0, max: 0.36, value: 0.12});
// The function returns RGB. Use it as the pigment of any glossy finish.
const color = proceduralColor(source, {bend, ink: [0.01, 0.07, 0.35]});

export default scene({
    objects: [
        solid('sample', {
            at: [0, 0.14, 0],
            shape: lib.box({halfSize: [2.06, 0.1, 1.15]}).round(0.04),
            material: gloss({diffuse: color}),
        }),
    ],
    environment: studio(),
});
