import {scene, solid, lib, knob} from '../../../js/scenegen/index.js';
import {marble, glass, studio} from '../../../js/presets/index.js';

const width = knob('veinWidth', {label: 'Vein width', min: 0.01, max: 0.2, value: 0.09});
const depth = knob('depth', {label: 'Tint depth', min: 0.2, max: 2, value: 0.65});

const stone = marble({width, scale: 1.4, pigment: [0.36, 1, 0.86]});
// The color at the entry point sets absorption for the trip through the glass.
const crystal = glass({tint: stone.surface.diffuse, depth});
const block = lib.box({halfSize: [0.92, 0.92, 0.32]}).round(0.08);

export default scene({
    objects: [
        solid('marbleBlock', {
            at: [-1.12, 1, 0],
            shape: block,
            material: stone,
        }),
        solid('glassBlock', {
            at: [1.12, 1, 0],
            shape: block,
            material: crystal,
        }),
    ],
    environment: studio({color: [0.62, 0.57, 0.5]}),
});
