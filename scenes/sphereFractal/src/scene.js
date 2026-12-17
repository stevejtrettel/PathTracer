import {scene, solid, lib, glsl, knob} from '../../../js/scenegen/index.js';
import {room, sphereLight, metal, gloss} from '../../../js/presets/index.js';

// Four tangent mirror spheres at the vertices of a regular tetrahedron, with
// three glowing walls behind them. Light bouncing between the spheres forms a
// Wada-basin fractal, coloured by the wall each ray last came from.
const emission = knob('emission', {
    label: 'Wall Emission',
    min: 0,
    max: 1,
    step: 0.01,
    value: 0.368,
});

// The vertices of a regular tetrahedron on the unit sphere, and the radius at
// which the four spheres touch.
const rad = Math.sqrt(6)/3;
const v1 = [Math.sqrt(8/9), 0, -1/3];
const v2 = [-Math.sqrt(2/9), Math.sqrt(2/3), -1/3];
const v3 = [-Math.sqrt(2/9), -Math.sqrt(2/3), -1/3];
const v4 = [0, 0, 1];

const scale3 = (v, s) => v.map(x => x*s);

// The rotation that takes +z onto the unit vector v, to orient a triangular wall.
function faceNormal(v) {
    const axis = [-v[1], v[0], 0];
    const len = Math.hypot(...axis);
    if (len < 1e-6) return {axis: [0, 0, 1], angle: -90};
    return {axis: axis.map(x => x/len), angle: Math.acos(v[2])*180/Math.PI};
}

const mirror = metal({specular: [0.8, 0.8, 0.8], roughness: 0});
const wallMat = (col) => gloss({
    diffuse: col,
    gloss: 0.5,
    roughness: 0.01,
    emit: glsl`(0.1*${emission})*${col}`,
});

const skyWall = [0.15*171/255, 0.15*203/255, 0.15*240/255];

export default scene({
    objects: [
        ...[v1, v2, v3, v4].map((v, i) => solid(`sphere${i + 1}`, {
            at: v,
            shape: lib.ball({radius: rad}),
            material: mirror,
        })),
        // The fourth face of the tetrahedron stays open for the camera.
        solid('wallRed', {
            at: scale3(v2, -1.25),
            rotate: faceNormal(v2),
            shape: lib.triangle({radius: 4*rad, halfDepth: 0.1}),
            material: wallMat([0.7, 0.2, 0.2]),
        }),
        solid('wallGreen', {
            at: scale3(v3, -1.25),
            rotate: faceNormal(v3),
            shape: lib.triangle({radius: 4*rad, halfDepth: 0.1}),
            material: wallMat([0.2, 0.7, 0.2]),
        }),
        solid('wallBlue', {
            at: scale3(v4, -1.25),
            rotate: faceNormal(v4),
            shape: lib.triangle({radius: 4*rad, halfDepth: 0.1}),
            material: wallMat([0.2, 0.2, 0.7]),
        }),
    ],
    lights: [
        sphereLight({at: [-10, 5, -5], radius: 1.5, color: [0.9, 0.9, 0.9], power: 50}),
    ],
    environment: room({
        center: [-5.75, 5.5, -5],
        half: [14.25, 8.5, 15],
        knobs: {
            roomLight: {value: 0.5},
            floorColor: {value: skyWall},
            wallColor: {value: skyWall},
            warmColor: {value: skyWall},
            coolColor: {value: skyWall},
        },
    }),
});
