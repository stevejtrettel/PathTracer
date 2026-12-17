import {scene, solid, lib, varieties} from '../../../js/scenegen/index.js';
import {studio, subsurface} from '../../../js/presets/index.js';

// x² = y z². Above the pinch two sheets cross. Below it only the y-axis remains.
const umbrella = varieties.whitneyUmbrella().scale(1/1.85);

export default scene({
    objects: [
        solid('umbrella', {
            at: [-0.57, 0.78, 0],
            rotate: {axis: [0, 1, 0], angle: 54},
            shape: umbrella.shell(0.007).intersect(lib.ball({radius: 1}).translate([0, 0.22, 0])),
            material: subsurface({
                absorb: [3, 37, 38],
                ior: 1.35,
                meanFreePath: 0.0012,
                scatter: 0.73,
                roughness: 0.49,
            }),
        }),
    ],

    ...studio({color: [0.62, 0.67, 0.71]}),
    march: {interior: 'march', epsilon: 0.00008},
});
