//=====================================================================
// STEINER RP² — Steiner's Roman surface (x²y² + y²z² + z²x² - xyz = 0),
// a self-intersecting map of the real projective plane into R³, shelled
// into teal frosted subsurface glass in a sky-blue ceiling-lit room.
//=====================================================================

import {scene, object, lib, variety, varieties, glsl, knob} from '../../../js/scenegen/index.js';
import {room, subsurface} from '../../../js/presets/index.js';


const sssScatter = knob('sssScatter', {label: 'Scatter', min: 0.0, max: 1.0, step: 0.01, value: 0.877});
const sssDensity = knob('sssDensity', {label: 'Density', min: 0.0, max: 1.0, step: 0.01, value: 0.607});

const skyWall = [0.3*171/255, 0.3*203/255, 0.3*240/255];


export default scene({
    objects: [
        object('steiner', {
            at:    [-2.0, 1.5, -2.0],
            shape: variety(varieties.romanSurfaceVar)
                .shell({inward: 0.0075, outward: 0.0})
                .clip(lib.sphere({radius: 5.0}), {blend: 0.065}),
            material: subsurface({
                absorb: [7.5, 19.5, 21.0],
                ior:    1.5,
                mfp:    glsl`0.2*${sssDensity}`,
                blur:   sssScatter,
            }).withSurface({roughness: 0.7}),
        }),
    ],

    environment: room({
        center: [-5.75, 4.25, 0.0], half: [14.25, 3.75, 10.0],
        knobs: {
            roomLight:  {value: 1.0},
            floorColor: {value: skyWall},
            wallColor:  {value: skyWall},
            warmColor:  {value: skyWall},
            coolColor:  {value: skyWall},
        },
    }),
});
