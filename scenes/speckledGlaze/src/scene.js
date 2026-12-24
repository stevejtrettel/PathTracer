import {scene, solid, profile, material, glsl} from '../../../js/scenegen/index.js';
import {studio} from '../../../js/presets/index.js';

// Near each random point the glaze is dark. Farther away it is ivory.
const distance = glsl`worley(q, 10.0)`;
const blend = glsl`smoothstep(0.20, 0.24, ${distance})`;
const color = glsl`mix(vec3(0.04, 0.014, 0.006), vec3(0.87, 0.73, 0.52), ${blend})`;
const glaze = material({diffuse: color, gloss: 0.09, roughness: 0.12});

const bowl = profile.arc({radius: 1, halfAngle: 65})
    .rotate(-90)
    .translate([0, 1.07])
    .round(0.07)
    .revolve();

export default scene({
    objects: [
        solid('dish', {
            shape: bowl,
            material: glaze,
        }),
    ],
    environment: studio(),
});
