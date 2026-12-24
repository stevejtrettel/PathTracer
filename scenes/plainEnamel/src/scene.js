import {scene, solid, profile, material} from '../../../js/scenegen/index.js';
import {studio} from '../../../js/presets/index.js';

const enamel = material({
    diffuse: [0.04, 0.22, 0.38],
    gloss: 0.09,
    roughness: 0.12,
});

const bowl = profile.arc({radius: 1, halfAngle: 65})
    .rotate(-90).translate([0, 1.07]).round(0.07).revolve();

export default scene({
    objects: [
        solid('dish', {shape: bowl, material: enamel}),
    ],
    environment: studio(),
});
