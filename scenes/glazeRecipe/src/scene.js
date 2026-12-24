import {scene, solid, profile, knob} from '../../../js/scenegen/index.js';
import {recipe, studio} from '../../../js/presets/index.js';
import source from './speckle.glsl?raw';

const frequency = knob('frequency', {
    label: 'Right frequency',
    min: 2,
    max: 12,
    value: 6,
});

const glaze = recipe(source, {
    frequency: 10,
    base: [0.87, 0.73, 0.52],
    gloss: 0.09,
    roughness: 0.12,
});

const bowl = profile.arc({radius: 1, halfAngle: 65})
    .rotate(-90)
    .translate([0, 1.07])
    .round(0.07)
    .revolve();

export default scene({
    objects: [
        solid('ivory', {
            at: [-1.06, 0, 0],
            shape: bowl,
            material: glaze(),
        }),
        solid('green', {
            at: [1.06, 0, 0],
            shape: bowl,
            material: glaze({frequency, base: [0.18, 0.56, 0.43]}),
        }),
    ],
    environment: studio(),
});
