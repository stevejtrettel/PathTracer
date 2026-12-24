import {scene, solid, lib, knob} from '../../../js/scenegen/index.js';
import {gloss, studio} from '../../../js/presets/index.js';

const count = knob('count', {
    label: 'Sectors',
    type: 'int',
    min: 3,
    max: 12,
    step: 1,
    value: 8,
});
const radius = knob('radius', {
    label: 'Ring radius',
    min: 1.4,
    max: 2.02,
    value: 1.65,
});

// Move one petal off the y axis before repeating it around that axis.
const petal = lib.ellipsoid({radii: [0.62, 0.28, 0.31]});

export default scene({
    objects: [
        solid('petals', {
            at: [0, 0.28, 0],
            shape: petal.translate([radius, 0, 0]).radial(count),
            material: gloss({diffuse: [0.88, 0.33, 0.045], roughness: 0.2}),
        }),
    ],
    environment: studio({size: 1.6, color: [0.026, 0.11, 0.16]}),
});
