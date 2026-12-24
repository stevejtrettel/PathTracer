import {scene, solid, profile, material} from '../../../js/scenegen/index.js';
import {studio} from '../../../js/presets/index.js';

function enamel(color) {
    return material({diffuse: color, gloss: 0.09, roughness: 0.12});
}

const bowl = profile.arc({radius: 1, halfAngle: 65})
    .rotate(-90)
    .translate([0, 1.07])
    .round(0.07)
    .revolve();

export default scene({
    objects: [
        solid('blue', {
            at: [-2.12, 0, 0],
            shape: bowl,
            material: enamel([0.04, 0.22, 0.38]),
        }),
        solid('red', {
            at: [0, 0, 0],
            shape: bowl,
            material: enamel([0.7, 0.04, 0.02]),
        }),
        solid('yellow', {
            at: [2.12, 0, 0],
            shape: bowl,
            material: enamel([0.94, 0.52, 0.04]),
        }),
    ],
    environment: studio(),
});
