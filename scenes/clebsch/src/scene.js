// The thickened Clebsch cubic from the May 2024 scene (17dbd4a).
import {scene, solid, lib, trace, varieties} from '../../../js/scenegen/index.js';
import {matte, light, subsurface} from '../../../js/presets/index.js';

const cubic = varieties.clebschCubic().scale(1/1.8);

const bounds = {at: [-6.75, 6.45, 9], halfSize: [13.25, 7.55, 21]};
const panel = (name, outward) => trace.roomPanel(name, {
    ...bounds,
    outward,
    material: light({emit: [1.7, 1.7, 1.7]}),
});

export default scene({
    objects: [
        solid('clebsch', {
            at: [0, 0.3, 0],
            // The old distance was abs(d + 0.02) - 0.02, all on the inside.
            shape: cubic.shell({inward: 0.04, outward: 0}).intersect(lib.ball({radius: 1})),
            material: subsurface({
                absorb: [1.2, 5.4, 5.7],
                meanFreePath: 0.018,
                scatter: 0.73,
                ior: 1.35,
                roughness: 0.49,
            }),
        }),
    ],

    lights: [panel('ceiling', [0, 1, 0]), panel('left', [-1, 0, 0])],
    environment: trace.room('room', {
        ...bounds,
        material: matte({diffuse: [0.24, 0.275, 0.31]}),
    }),
    march: {epsilon: 0.00012},
});
