import {scene, solid, profile, knob} from '../../../js/scenegen/index.js';
import {gloss, studio} from '../../../js/presets/index.js';

const sweep = knob('sweep', {
    label: 'Sweep (degrees)',
    min: 30,
    max: 360,
    step: 1,
    value: 180,
});

// Leave the ends open so the hexagonal cross-section is visible.
const side = 0.36;
const wall = 0.05;
const tube = profile.polygon({sides: 6, radius: side}).rotate(30).shell(wall);
const radius = 0.9;
const quarter = tube.bend({radius, angle: 90});
const partial = tube.bend({radius, angle: sweep});
const full = tube.revolve(radius);

const enamel = gloss({diffuse: [0.88, 0.35, 0.045], gloss: 0.09, roughness: 0.19});
const height = side * Math.sqrt(3) / 2 + wall;

function sample(name, shape, x, z) {
    return solid(name, {
        at: [x, height, z],
        shape: shape.rotateY(90),
        material: enamel,
    });
}

export default scene({
    objects: [
        sample('quarter', quarter, -2.91, 0.75),
        sample('partial', partial, -0.18, 0.32),
        sample('full', full, 2.84, 0),
    ],
    environment: studio({size: 1.7, color: [0.038, 0.095, 0.14]}),
});
