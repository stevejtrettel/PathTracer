import {scene, solid, profile, knob} from '../../../js/scenegen/index.js';
import {celadon, stoneware, studio} from '../../../js/presets/index.js';

const crackle = knob('glazeCrackle', {
    label: 'Crackle',
    value: 0.82,
});
const iron = knob('ironSpots', {
    label: 'Iron spots',
    max: 0.7,
    value: 0.33,
});

const body = profile.arc({radius: 0.93, halfAngle: 63}).translate([0, 0.98]).round(0.05);
const neck = profile.segment({a: [0.42, 1.79], b: [0.42, 2.04]}).round(0.05);
const base = profile.segment({a: [0, 0.08], b: [0.42, 0.08]}).round(0.08);
const vase = body.union(neck, {blend: 0.09}).union(base).revolve();

export default scene({
    objects: [
        solid('green', {
            at: [-1.06, 0, 0],
            shape: vase,
            material: celadon({crackle}),
        }),
        solid('speckled', {
            at: [1.06, 0, 0],
            shape: vase,
            material: stoneware({iron}),
        }),
    ],
    environment: studio({color: [0.11, 0.083, 0.067]}),
});
