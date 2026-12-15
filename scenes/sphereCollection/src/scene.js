import {scene, solid, lib} from '../../../js/scenegen/index.js';
import {gloss, metal, metals, studio} from '../../../js/presets/index.js';

const jade = gloss({diffuse: [0.025, 0.32, 0.28]});
const gold = metal({specular: metals.gold});

// Each call creates a separate object. Give each one a unique name.
function bead(i, radius) {
    return solid('bead' + i, {
        at: [(i - 3) * 0.85, radius, 0],
        shape: lib.ball({radius}),
        material: i % 2 === 0 ? jade : gold,
    });
}

// The same list sets the rhythm and the number of beads.
const radii = [0.18, 0.28, 0.36, 0.46, 0.36, 0.28, 0.18];
const beads = [];
for (let i = 0; i < radii.length; i++) {
    beads.push(bead(i, radii[i]));
}

export default scene({objects: beads, environment: studio()});
