import {scene, solid, lib, glsl, knob} from '../../../js/scenegen/index.js';
import {gloss, metal, metals} from '../../../js/presets/index.js';
import {glassStudio} from '../../shared/studios/glassStudio.js';

// Below asin((1-r)/(1+r)) the geodesic crosses every parallel.
const angle = knob('launch', {label: 'Degrees from meridian', min: 0, max: 23, step: 0.01, value: 22.38});
const turns = knob('turns', {label: 'Trips around tube', type: 'int', min: 1, max: 60, value: 27});
const width = knob('width', {label: 'Thread width', min: 0.002, max: 0.024, value: 0.009});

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

        bool threadAt(vec3 p){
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
            return distanceAlong*sqrt(rho*rho - h*h) < ${width};
        }
    `],
    objects: [
        solid('porcelain', {
            shape: lib.torus({ringRadius: 1, tubeRadius: 0.43}),
            material: gloss({diffuse: [0.004, 0.012, 0.028], gloss: 0.055, roughness: 0.19})
                .where(glsl`threadAt(q)`, metal({specular: metals.gold, roughness: 0.23, gloss: 0.72})),
        }),
    ],
    environment: glassStudio({glow: [0.29, 0.15, 0.07], center: [1, 0]}),
});
