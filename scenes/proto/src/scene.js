//=====================================================================
// PROTO — the first scene of the region system.
//
// The kitchen sink: a tumbler with its drink (two regions from one call,
// written in tumbler.glsl beside this file), a marble whose material varies
// over its surface, a displaced rock, a traced lamp, and the room — marched
// and traced objects mixed in one scene.
//=====================================================================

import {scene, solid, lib, shapes, glsl, knob, field, absorbFor} from '../../../js/scenegen/index.js';
import {room, sphereLight, fbm2Height, glass, gloss} from '../../../js/presets/index.js';

import tumblerSource from './tumbler.glsl?raw';

const {tumbler} = shapes(tumblerSource);


const polish = knob('polish', {label: 'Marble Polish', min: 0, max: 1, step: 0.01, value: 0.25});

//knob-less: proto's rock is frozen — the live-knob version lives in scenes/rock
const rockHeight = fbm2Height('rockHeight', 2.5);

//thin marble veins, 0 off a vein and 1 on it
const veining = field(glsl`
    float veining(vec3 q){
        float sheet = sin(3.5*(q.x + 0.6*q.y) + 5.*fbm(3.5*q));
        return pow(1.-abs(sheet), 4.);
    }
`);


export default scene({
    objects: [

        //a glass and its drink: two regions from one call (tumbler.glsl). cup comes
        //first, so the glass owns the finish of the wall they share.
        solid('tumbler', {
            at:    [-2.9, 1.3, 0.0],
            shape: tumbler(),
            materials: {
                cup:   glass({absorb: absorbFor([0.86, 0.9, 0.88], 1.2), ior: 1.5}),
                drink: glass({absorb: absorbFor([0.75, 0.22, 0.12], 0.8), ior: 1.34}),
            },
        }),

        solid('marble', {
            at:    [0.0, 1.3, 0.0],
            shape: lib.ball({radius: 1.3}),
            //veined marble: ivory stone, rough slate veins, the polish fading on the veins.
            //Every value reads the same veining field, sampled fresh at every hit
            material: gloss({
                diffuse:   glsl`mix(vec3(0.93, 0.90, 0.85), vec3(0.25, 0.30, 0.42), ${veining}(q))`,
                gloss:     glsl`${polish}*(1.0 - 0.7*${veining}(q))`,
                roughness: glsl`sq(mix(0.02, 0.4, ${veining}(q)))`,
            }),
        }),

        solid('rock', {
            at:    [2.9, 1.35, 0.0],
            shape: lib.ball({radius: 1.05}).displace(rockHeight, 0.18),
            material: gloss({
                diffuse:   glsl`mix(vec3(0.38, 0.35, 0.32), vec3(0.55, 0.52, 0.47), fbm(4.0*q))`,
                gloss:     0.03,
                roughness: 0.3025,
            }),
        }),
    ],

    lights: [
        sphereLight({
            name: 'lamp',
            at: [-1.5, 8.2, 3.5], radius: 0.9,
            color: [1.0, 0.94, 0.86],
            power: knob('lampPower', {label: 'Lamp Power', min: 0, max: 80, step: 0.5, value: 30}),
        }),
    ],

    environment: room({
        center: [0.0, 6.0, 0.0], half: [10.0, 6.0, 10.0],
        knobs: {roomLight: {max: 3, value: 0.35}},
    }),
});
