// A polished comfort-fit wedding band.
import {scene, solid, lib, profile, knob} from '../../../js/scenegen/index.js';
import {metal, metals, walnut, quadLight} from '../../../js/presets/index.js';

// Revolve a section with a domed outside and a gentler inside curve.
// At a 19 mm bore the band is 5.6 mm tall and 1.4 mm thick at its crown.
const crown = profile.circle({radius: 0.92}).translate([0.15, 0]);
const bore = profile.circle({radius: 1.8}).translate([2.73, 0]);
const band = crown.intersect(bore)
    .intersect(profile.box({halfSize: [1.2, 0.28]}), {blend: 0.035})
    .revolve();

const roughness = knob('satin', {
    label: 'Gold roughness',
    min: 0,
    max: 0.35,
    step: 0.001,
    value: 0.016,
});

export default scene({
    objects: [
        solid('band', {
            at: [0, 0.2802, 0],
            shape: band,
            material: metal({specular: metals.gold, gloss: 1, roughness}),
        }),
        solid('table', {
            shape: lib.halfSpace({normal: [0, 1, 0]}),
            material: walnut({
                scale: 0.92,
                figure: 0.56,
                ringsPerUnit: 14,
                pigment: [0.62, 0.72, 0.83],
                gloss: 0.055,
                roughness: 0.32,
            }),
        }),
    ],
    lights: [
        quadLight({name: 'key', at: [-2, 3, 1], u: [0.8, 0, 0], v: [0, 0, 2], power: 4}),
        quadLight({name: 'rim', at: [2, 1.8, -2], u: [0.2, 0, 0], v: [0, 0, 1.5], power: 8}),
        quadLight({name: 'strip', at: [3, 1.4, 1], u: [0, 1.35, 0], v: [0, 0, 0.36], power: 3}),
        quadLight({name: 'edge', at: [-2.2, 1.5, 2.6], u: [0.19, 0, 0.19], v: [0, 1.45, 0], power: 3}),
    ],
    sky: {type: 'gradient', top: [0.64, 0.68, 0.75], bottom: [0.012, 0.01, 0.008]},
    march: {epsilon: 0.00006},
});
