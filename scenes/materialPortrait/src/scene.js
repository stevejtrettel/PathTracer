import {scene, solid, lib, knob} from '../../../js/scenegen/index.js';
import {
    walnut, maple, oak, burl,
    marble, concrete, granite, slate,
    agate, lapis, celadon, stoneware,
    studio,
} from '../../../js/presets/index.js';

const scale = knob('patternScale', {
    label: 'Pattern scale',
    min: 0.25,
    max: 3,
    value: 1,
});

const knot = lib.torusKnot({
    ringRadius: 0.48,
    orbitRadius: 0.2,
    tubeRadius: 0.135,
    turns: 2,
    twists: 3,
}).rotateY(30);

// Rows run from back to front.
const rows = [
    [walnut, maple, oak, burl],
    [marble, concrete, granite, slate],
    [agate, lapis, celadon, stoneware],
];

const spacing = 1.72;
const objects = rows.flatMap((row, z) => row.map((finish, x) =>
    solid(`knot_${z}_${x}`, {
        at: [(x - 1.5) * spacing, 0.335, (z - 1) * spacing],
        shape: knot,
        material: finish({scale}),
    })
));

export default scene({
    objects,
    environment: studio({size: 1.6, color: [0.085, 0.095, 0.115]}),
});
