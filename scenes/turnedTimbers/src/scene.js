import {scene, solid, profile, knob} from '../../../js/scenegen/index.js';
import {walnut, maple, oak, burl, studio} from '../../../js/presets/index.js';

const scale = knob('woodScale', {
    label: 'Grain scale',
    min: 0.4,
    max: 3,
    value: 1.45,
});
const roughness = knob('woodPolish', {
    label: 'Roughness',
    min: 0.04,
    max: 0.6,
    value: 0.21,
});

const cup = profile
    .arc({radius: 1, halfAngle: 77})
    .rotate(-90)
    .translate([0, 1.12])
    .round(0.068);
const foot = profile.circle({radius: 0.09}).translate([0.34, 0.09]);
const bowl = cup.union(foot).revolve();

function sample(name, x, z, timber) {
    return solid(name, {
        at: [x, 0, z],
        shape: bowl,
        material: timber({scale, roughness}),
    });
}

export default scene({
    objects: [
        sample('walnutBowl', -1.1, 1.1, walnut),
        sample('mapleBowl', 1.1, 1.1, maple),
        sample('oakBowl', -1.1, -1.1, oak),
        sample('burlBowl', 1.1, -1.1, burl),
    ],
    environment: studio({color: [0.19, 0.22, 0.23]}),
});
