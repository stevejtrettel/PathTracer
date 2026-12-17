import {scene, solid, lib, glsl, knob} from '../../../js/scenegen/index.js';
import {room, sphereLight, gradedIndex} from '../../../js/presets/index.js';

// A Luneburg lens: a ball whose index is n(r) = sqrt(2 - (r/R)^2), from sqrt(2) at the
// center to 1 at the rim. Nothing refracts at the surface. Light bends inside the ball,
// and parallel rays focus to a point on the far side.
const lightPower = knob('lightPower', {
    label: 'Light Power',
    min: 0,
    max: 400,
    step: 1,
    value: 22,
});

const lensAt = [0, 3, 0];
const lensR = 3;

export default scene({
    objects: [
        solid('lens', {
            at: lensAt,
            shape: lib.ball({radius: lensR}),
            // Here R^2 = 9. The index stays smooth past the rim, and the max keeps the root real.
            material: gradedIndex({
                ior: glsl`sqrt(max(2.0 - dot(q, q)/9.0, 0.0))`,
            }),
        }),
    ],
    lights: [
        // A bright sphere behind the lens shows the bending. The pale floor catches the caustic.
        sphereLight({
            name: 'backlight',
            at: [6, 4, -14],
            radius: 6,
            color: [1, 1, 1],
            power: lightPower,
        }),
    ],
    // A large dark room with a pale floor and no ceiling light.
    environment: room({
        center: [0, 13, -6],
        half: [30, 15, 24],
        knobs: {
            roomLight: {value: 0},
            floorColor: {value: [0.55, 0.55, 0.55]},
            wallColor: {value: [0.015, 0.015, 0.015]},
            warmColor: {value: [0.015, 0.015, 0.015]},
            coolColor: {value: [0.015, 0.015, 0.015]},
        },
    }),
});
