//=====================================================================
// VARIETY: TOGLIATTI — the record quintic with 31 ordinary double points
// (affine view), shelled into burgundy frosted subsurface glass inside a
// dark three-light studio.
//=====================================================================

import {scene, solid, lib, varieties, knob} from '../../../js/scenegen/index.js';
import {room, sphereLight, subsurface} from '../../../js/presets/index.js';


const varScale   = knob('varScale',   {label: 'Variety Scale', min: 1/6.0, max: 1.0, step: 0.001, value: 1/3.5});
const sssScatter = knob('sssScatter', {label: 'Scatter',       min: 0.0, max: 1.0, step: 0.01, value: 0.857476});
const sssMeanFreePath = knob('sssMeanFreePath', {label: 'Mean Free Path', min: 0.001, max: 0.2, step: 0.001, value: 0.1238});

const darkWall = [0.02, 0.02, 0.02];


export default scene({
    march: {interior: 'march'},
    objects: [
        solid('togliatti', {
            at:    [-2.0, 1.8, 0.0],
            shape: varieties.togliatti({view: 'affine'})
                .scale(varScale)
                .shell({inward: 0.08})
                .intersect(lib.ball({radius: 1.8}), {blend: 0.075}),
            material: subsurface({
                absorb: [1.125, 0.1875, 0.75],
                ior:    1.5,
                meanFreePath: sssMeanFreePath,
                scatter: sssScatter,
                roughness: 0.04,
            }),
        }),
    ],

    lights: [
        sphereLight({name: 'light1', at: [  7.0, 5.0, 10.0], radius: 1.2, color: [0.8, 0.8, 0.8], power: 140}),
        sphereLight({name: 'light2', at: [-10.0, 3.0, 10.0], radius: 1.0, color: [1.0, 1.0, 1.0], power: 120}),
        sphereLight({name: 'light3', at: [ -3.0, 5.0,  8.0], radius: 0.8, color: [1.0, 1.0, 1.0], power: 100}),
    ],

    environment: room({
        center: [-6.75, 6.625, 9.0], half: [13.25, 7.375, 21.0],
        knobs: {
            roomLight:  {value: 0.25},
            floorColor: {value: darkWall},
            wallColor:  {value: darkWall},
            warmColor:  {value: darkWall},
            coolColor:  {value: darkWall},
        },
    }),
});
