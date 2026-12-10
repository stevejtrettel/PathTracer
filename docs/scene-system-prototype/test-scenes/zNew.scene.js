import {scene, object, lib, knob, glsl, clip, carve, radial, repLim, union, placed, round} from '../../../js/scenegen/index.js';
import {room, sphereLight, matte, gloss, glass} from '../../../js/presets/index.js';

const eaten = (seed) => ({octaves: 6, erosion: 0.85, gain: 0.5, blend: 0.15, seed});
const stone = (c) => gloss({diffuse: c, gloss: 0.03, roughness: 0.5});

export default scene({
    boundPlaced: true,
    objects: [
    //1. two shapes blended into one object, the second one placed and turned inside it
    object('blob', {at: [-4.0, 1.4, -1.5],
        shape: union(lib.sphere({radius: 1.1}),
                     placed(lib.box({halfSize: [0.5, 0.5, 0.5]}), {at: [1.1, 0.5, 0.0], rotate: {axis: [0, 0, 1], angle: 30}}),
                     {blend: 0.4}),
        material: stone([0.3, 0.5, 0.46])}),

    //2. carve one box, then repeat it round: every flute the same
    object('same', {at: [-0.6, 1.2, 0.6],
        shape: radial(carve(lib.box({halfSize: [0.35, 1.2, 0.35]}), eaten(17.0)), {n: 7}),
        material: stone([0.72, 0.68, 0.6])}),

    //3. repeat the box round, then carve the whole column: every flute different
    object('whole', {at: [3.2, 1.2, 1.8],
        shape: carve(radial(lib.box({halfSize: [0.35, 1.2, 0.35]}), {n: 7}), eaten(17.0)),
        material: stone([0.72, 0.68, 0.6])}),

    //4. a tilted, stretched, carved box with NO bound written: the bound is derived in its own frame
    object('tilted', {at: [3.6, 1.6, -2.6], rotate: {axis: [1, 0, 1], angle: 35}, scale: [1.0, 1.6, 0.7],
        shape: carve(lib.box({halfSize: [0.8, 0.8, 0.8]}), eaten(3.0)),
        material: stone([0.78, 0.26, 0.22])}),

    //5. a row of beads, each one cut flat (the cut inside the repeat)
    object('eachCut', {at: [-2.2, 0.5, 3.2],
        shape: repLim(clip(lib.sphere({radius: 0.4}), {to: lib.plane({normal: [0, 1, 0]}), at: [0, 0.15, 0]}), {spacing: 1.0, limit: [1, 0, 1]}),
        bound: glsl`length(q) - 2.2`,
        material: stone([0.1, 0.2, 0.7])}),

    sphereLight({name: 'lamp', at: [-4.0, 8.5, 5.0], radius: 1.4, color: [1.0, 0.95, 0.88], power: 30}),
    room({center: [0.0, 6.0, 0.0], half: [10.0, 6.0, 10.0], knobs: {roomLight: {max: 3, value: 1.0}}}),
]});
