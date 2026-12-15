import {scene, solid, lib, knob} from '../../../js/scenegen/index.js';
import {gloss, studio} from '../../../js/presets/index.js';

const width = knob('gap', {
    label: 'Gap width',
    min: 0,
    max: 0.065,
    step: 0.001,
    value: 0.032,
});
const scale = knob('fragmentSize', {
    label: 'Fragment size',
    min: 0.4,
    max: 1.2,
    value: 0.79,
});

const porcelain = gloss({diffuse: [0.85, 0.81, 0.72], roughness: 0.18});
const disc = lib.cylinder({radius: 1, halfHeight: 0.145, rounding: 0.035});

// Every cut follows the same seams. Only the last one goes all the way through.
const seams = {scale, width, seed: 0.73};
const shallow = disc.crack({...seams, depth: 0.019});
const deep = disc.crack({...seams, depth: 0.095});
const split = disc.crack({...seams, through: true});

function sample(name, shape, x, z) {
    return solid(name, {
        at: [x, 0.145, z],
        shape,
        material: porcelain,
    });
}

export default scene({
    objects: [
        sample('intact', disc, -1.18, -1.28),
        sample('shallow', shallow, 1.18, -1.28),
        sample('deep', deep, -1.18, 1.28),
        sample('split', split, 1.18, 1.28),
    ],
    environment: studio({size: 1.4, color: [0.022, 0.07, 0.095]}),
});
