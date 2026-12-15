import {scene, solid, variety, knob} from '../../../js/scenegen/index.js';
import {gloss, studio} from '../../../js/presets/index.js';

// Revolve a Cassini oval around the x axis. The two factors are the
// squared distances to the foci at x = -1 and x = 1.
const level = knob('cassiniLevel', {label: 'Level', min: 0.4, max: 2, step: 0.01, value: 1.23});
const shape = variety('((x-1)^2 + y^2 + z^2) * ((x+1)^2 + y^2 + z^2)', {level});

// At the origin the product is 1. Lower the level through 1 to split the neck.
export default scene({
    objects: [
        solid('oval', {
            shape,
            material: gloss({diffuse: [0.57, 0.14, 0.045], roughness: 0.15}),
        }),
    ],
    ...studio({floor: -1}),
});
