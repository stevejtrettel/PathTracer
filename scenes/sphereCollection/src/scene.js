import {scene, solid, lib} from '../../../js/scenegen/index.js';
import {gloss, metal, metals, studio} from '../../../js/presets/index.js';

const jade = gloss({diffuse: [0.025, 0.32, 0.28]});
const gold = metal({specular: metals.gold});

// The list sets the number of objects. Center the row on x = 0.
const radii = [0.18, 0.28, 0.36, 0.46, 0.36, 0.28, 0.18];
const middle = (radii.length - 1) / 2;
const spacing = 0.85;

const beads = [];
for (let i = 0; i < radii.length; i++) {
    const radius = radii[i];
    const x = (i - middle) * spacing;
    beads.push(solid('bead' + i, {
        at: [x, radius, 0],
        shape: lib.ball({radius}),
        material: i % 2 === 0 ? jade : gold,
    }));
}

export default scene({objects: beads, environment: studio()});
