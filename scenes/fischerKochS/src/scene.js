import {scene, surface, lib, varieties, knob} from '../../../js/scenegen/index.js';
import {gloss, portraitStudio} from '../../../js/presets/index.js';

// A shallow cut through the Fourier approximation, two periods wide.
const cell = knob('cell', {
    label: 'Period length',
    min: 0.8,
    max: 3.2,
    value: 2.1,
});
const porcelain = gloss({diffuse: [0.83, 0.72, 0.55], gloss: 0.07, roughness: 0.23});

export default scene({
    objects: [
        surface('fischerKoch', {
            shape: varieties.fischerKochS().scale(1/(2*Math.PI)).scale(cell),
            clip: lib.box({halfSize: [2.1, 1.05, 0.46]}),
            front: porcelain,
            back: porcelain,
        }),
    ],
    environment: portraitStudio({
        size: 1.65, color: [0.016, 0.023, 0.028], key: 9, rim: 10, fill: 1,
    }),
    march: {epsilon: 0.000045, maxSteps: 850},
});
