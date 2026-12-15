// The trefoil is the common edge of every page of z² + w³.
import {scene, solid, surface, lib, knob, glsl} from '../../../js/scenegen/index.js';
import {milnor, metal, metals, gloss, sphereLight} from '../../../js/presets/index.js';

const book = milnor(2, 3);
const radius = knob('bindingRadius', {label: 'Gold binding', min: 0.025, max: 0.18, step: 0.005, value: 0.105});
const count = knob('pageCount', {label: 'Pages', type: 'int', min: 1, max: 6, value: 3});
const phase = knob('firstPage', {label: 'First page (turns)', max: 1, step: 0.001, value: 0.5});
const reach = knob('pageReach', {label: 'Page extent', min: 0.015, max: 1, step: 0.005, value: 0.65});

const gem = diffuse => gloss({diffuse, gloss: 0.12, roughness: 0.135});
const paint = gem([0.93,0.78,0.47])
    .where(glsl`pageData == 4`, gem([0.26,0.041,0.26]))
    .where(glsl`pageData == 3`, gem([0.62,0.24,0.043]))
    .where(glsl`pageData == 2`, gem([0.065,0.135,0.52]))
    .where(glsl`pageData == 1`, gem([0.58,0.048,0.085]))
    .where(glsl`pageData == 0`, gem([0.015,0.26,0.30]));

export default scene({
    objects: [
        solid('trefoil', {
            shape: book.binding({radius}),
            material: metal({specular: metals.gold, gloss: 0.74, roughness: 0.2}),
        }),
        surface('leaves', {
            shape: book.pages({count, phase}),
            // Reach selects |F| <= reach. The ball keeps the view finite
            // when one of the rays passes through F(north pole) = 1.
            clip: book.binding({radius: reach}).intersect(lib.ball({radius: 3.25})),
            front: paint, back: paint,
        }),
    ],
    sky: {type: 'gradient', top: [0.19,0.25,0.34], bottom: [0.012,0.022,0.045]},
    lights: [
        sphereLight({name: 'key', at: [-4,6,5], radius: 3.2, power: 5, color: [1,0.91,0.78]}),
        sphereLight({name: 'rim', at: [3,7,-4], radius: 2.1, power: 15, color: [0.68,0.86,1]}),
        sphereLight({name: 'fill', at: [4,-6,4], radius: 2.5, power: 3}),
    ],
    march: {epsilon: 0.00006, maxSteps: 650},
});
