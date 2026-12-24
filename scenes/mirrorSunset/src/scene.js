import {scene, solid, shapes, knob, trace, glsl, lib} from '../../../js/scenegen/index.js';
import {metal, metals, matte, light} from '../../../js/presets/index.js';
import source from './mirrors.glsl?raw';

const {mirrors} = shapes(source);
const rise = knob('rise', {
    label: 'Mirror curvature', min: 0, max: 0.24, value: 0.029,
});
const shift = knob('shift', {
    label: 'Hyperbolic translation', min: -1.2, max: 1.2, value: 0,
});

export default scene({
    objects: [
        solid('frame', {
            shape: lib.torus({ringRadius: 1.005, tubeRadius: 0.022}),
            material: metal({specular: metals.gold, roughness: 0.24}),
        }),
        solid('heptagons', {
            shape: mirrors({rise, shift}),
            material: metal({specular: metals.silver, roughness: 0.037}),
        }),
    ],
    environment: [
        trace.halfSpace('backing', {
            at: [0, 0, -0.01], normal: [0, 0, 1],
            material: matte({diffuse: [0.084, 0.081, 0.093]}),
        }),
        trace.halfSpace('horizon', {
            at: [0, 0, 4], normal: [0, 0, -1],
            material: light({emit: glsl`dusk(q.xy/4.0)`}),
        }),
    ],
    glsl: [glsl`
        vec3 dusk(vec2 u){
            u.y += 0.49;
            vec3 sky = mix(vec3(2.2, 0.45, 0.14), vec3(0.018, 0.085, 0.23), smoothstep(0., 0.62, u.y));
            sky += vec3(12., 8., 3.)*(1.-smoothstep(0.026, 0.029, length(u-vec2(-0.16,0.18))));
            for(int i=0; i<4; ++i){
                float ridge = 0.27*fbm(vec3(u.x*4., float(i)*12., 0.5)) - 0.105*float(i);
                if(u.y < ridge) sky = vec3(0.35, 0.085, 0.075)*exp(-1.4*float(i)) + vec3(0.004,0.009,0.027);
            }
            return sky;
        }
    `],
    sky: {type: 'gradient', top: [0.035, 0.14, 0.26], bottom: [0.004, 0.005, 0.008]},
    march: {epsilon: 0.000012, normalEpsilon: 0.000024, maxSteps: 400},
});
