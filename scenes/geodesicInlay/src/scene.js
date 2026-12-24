import {scene, solid, lib, glsl, knob} from '../../../js/scenegen/index.js';
import {gloss, metal, metals} from '../../../js/presets/index.js';
import {glassStudio} from '../../shared/studios/glassStudio.js';

// Below asin((1-r)/(1+r)) the geodesic crosses every parallel.
const angle = knob('launch', {
    label: 'Degrees from meridian',
    min: 0,
    max: 23,
    step: 0.01,
    value: 22.38,
});
const turns = knob('turns', {
    label: 'Trips around tube',
    type: 'int',
    min: 1,
    max: 60,
    value: 27,
});
const width = knob('width', {label: 'Thread width', min: 0.002, max: 0.024, value: 0.007});

// A convex cross section catches a fine highlight along the gold.
const gold = metal({
    specular: metals.gold,
    roughness: 0.24,
    gloss: 0.87,
    bump: {pattern: glsl`pow(threadDistance(q)/${width}, 2.0)*${width}`, depth: 0.13},
});
const enamel = gloss({diffuse: [0.002, 0.014, 0.067], gloss: 0.052, roughness: 0.23});

export default scene({
    glsl: [glsl`
        // Integrate du/dv from Clairaut's relation rho sin(alpha) = h.
        float longitudeAt(float v, float h){
            float sum = 0.0;
            for(int i = 0; i < 40; ++i){
                float rho = 1.0 + 0.43*cos(v*(float(i) + 0.5)/40.0);
                sum += 1.0/(rho*sqrt(rho*rho - h*h));
            }
            return v*0.43*h*sum/40.0;
        }

        float threadDistance(vec3 p){
            float rho = length(p.xy);
            float h = 1.43*sin(radians(${angle}));
            float v = atan(p.z, rho - 1.0);
            float period = 2.0*longitudeAt(PI, h);
            float u = atan(p.y, p.x) - longitudeAt(v, h);
            if(v < 0.0) u -= period;
            float distanceAlong = PI;
            for(int i = 0; i < ${turns}; ++i){
                distanceAlong = min(distanceAlong, abs(mod(u + PI, 2.0*PI) - PI));
                u -= period;
            }
            return distanceAlong*sqrt(max(0.0, rho*rho - h*h));
        }
    `],
    objects: [
        solid('porcelain', {
            shape: lib.torus({ringRadius: 1, tubeRadius: 0.43}),
            material: enamel.where(glsl`threadDistance(q) < ${width}`, gold),
        }),
    ],
    march: {epsilon: 0.00003, normalEpsilon: 0.00007},
    environment: glassStudio({glow: [0.035, 0.105, 0.138], center: [7.0, -8.1]}),
});
