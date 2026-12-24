import {scene, solid, shapes, knob} from '../../../js/scenegen/index.js';
import {gloss, studio} from '../../../js/presets/index.js';
import source from './link.glsl?raw';

const halfSpan = knob('halfSpan', {
    label: 'Half span',
    min: 0,
    max: 1,
    value: 0.7,
});

// linkDistance becomes link(). Its arguments after p become named options.
const {link} = shapes(source);
const radius = 0.7;
const thickness = 0.2;

export default scene({
    objects: [
        solid('loop', {
            at: [0, radius + thickness, 0],
            shape: link({halfSpan, radius, thickness}),
            material: gloss({diffuse: [0.86, 0.27, 0.045], roughness: 0.18}),
        }),
    ],
    environment: studio(),
});
