//=====================================================================
// SPHERE FRACTAL — four tangent chrome spheres at the vertices of a
// regular tetrahedron, enclosed by three glowing RGB triangular walls.
//
// Light bouncing infinitely between the four mirrored spheres forms an
// Apollonian gasket / Wada-basin reflection fractal, colour-coded by
// which of the three glowing walls each ray last came from.
//=====================================================================

import {scene, object, lib, glsl, knob} from '../../../js/scenegen/index.js';
import {room, sphereLight, metal, gloss} from '../../../js/presets/index.js';


const emission = knob('emission', {label: 'Wall Emission', min: 0.0, max: 1.0, step: 0.01, value: 0.368});

//vertices of a unit regular tetrahedron, and the radius where all four spheres touch
const rad = Math.sqrt(6) / 3;
const v1  = [ Math.sqrt(8 / 9),  0,               -1 / 3];
const v2  = [-Math.sqrt(2 / 9),  Math.sqrt(2 / 3), -1 / 3];
const v3  = [-Math.sqrt(2 / 9), -Math.sqrt(2 / 3), -1 / 3];
const v4  = [ 0,                 0,                1    ];

const scale3 = (v, s) => v.map(x => x * s);

//axis-angle rotation that takes +z onto unit vector v (for orienting a triangular wall)
function faceNormal(v){
    const axis = [-v[1], v[0], 0];
    const len  = Math.hypot(...axis);
    if(len < 1e-6) return {axis: [0, 0, 1], angle: -90};
    return {axis: axis.map(x => x / len), angle: Math.acos(v[2]) * 180 / Math.PI};
}

const mirror  = metal({specular: [0.8, 0.8, 0.8], roughness: 0.0});
const wallMat = (col) => gloss({diffuse: col, gloss: 0.5, roughness: 0.01})
    .withSurface({emit: glsl`(0.1*${emission})*${col}`});

const skyWall = [0.15*171/255, 0.15*203/255, 0.15*240/255];


export default scene({
    objects: [
        ...[v1, v2, v3, v4].map((v, i) => object(`sphere${i + 1}`, {
            at:       v,
            shape:    lib.sphere({radius: rad}),
            material: mirror,
        })),

        //three glowing RGB walls behind the tetrahedron; the fourth face stays open for the camera
        object('wallRed', {
            at:       scale3(v2, -1.25),
            rotate:   faceNormal(v2),
            shape:    lib.triangle({side: 4 * rad, thickness: 0.1}),
            material: wallMat([0.7, 0.2, 0.2]),
        }),
        object('wallGreen', {
            at:       scale3(v3, -1.25),
            rotate:   faceNormal(v3),
            shape:    lib.triangle({side: 4 * rad, thickness: 0.1}),
            material: wallMat([0.2, 0.7, 0.2]),
        }),
        object('wallBlue', {
            at:       scale3(v4, -1.25),
            rotate:   faceNormal(v4),
            shape:    lib.triangle({side: 4 * rad, thickness: 0.1}),
            material: wallMat([0.2, 0.2, 0.7]),
        }),
    ],

    lights: [
        sphereLight({at: [-10.0, 5.0, -5.0], radius: 1.5, color: [0.9, 0.9, 0.9], power: 50}),
    ],

    environment: room({
        center: [-5.75, 5.5, -5.0], half: [14.25, 8.5, 15.0],
        knobs: {
            roomLight:  {value: 0.5},
            floorColor: {value: skyWall},
            wallColor:  {value: skyWall},
            warmColor:  {value: skyWall},
            coolColor:  {value: skyWall},
        },
    }),
});
