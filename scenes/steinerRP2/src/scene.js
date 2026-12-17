import {scene, solid, lib, varieties, knob} from '../../../js/scenegen/index.js';
import {room, subsurface} from '../../../js/presets/index.js';

// Steiner's Roman surface, x²y² + y²z² + z²x² - xyz = 0, a self-intersecting
// image of the real projective plane in R³. A thin shell of it in frosted glass.
const sssScatter = knob('sssScatter', {
    label: 'Scatter',
    min: 0,
    max: 1,
    step: 0.01,
    value: 0.769129,
});
const sssMeanFreePath = knob('sssMeanFreePath', {
    label: 'Mean Free Path',
    min: 0.001,
    max: 0.2,
    step: 0.001,
    value: 0.1214,
});

const skyWall = [0.3*171/255, 0.3*203/255, 0.3*240/255];

export default scene({
    objects: [
        solid('steiner', {
            at: [-2, 1.5, -2],
            shape: varieties.romanSurfaceVar()
                .shell({inward: 0.022})
                .intersect(lib.ball({radius: 5}), {blend: 0.065}),
            material: subsurface({
                absorb: [7.5, 19.5, 21],
                ior: 1.5,
                meanFreePath: sssMeanFreePath,
                scatter: sssScatter,
                roughness: 0.49,
            }),
        }),
    ],
    environment: room({
        center: [-5.75, 4.25, 0],
        half: [14.25, 3.75, 10],
        knobs: {
            roomLight: {value: 1},
            floorColor: {value: skyWall},
            wallColor: {value: skyWall},
            warmColor: {value: skyWall},
            coolColor: {value: skyWall},
        },
    }),
    march: {interior: 'march'},
});
