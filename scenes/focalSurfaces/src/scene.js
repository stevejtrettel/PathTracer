import {scene, solid, shapes, knob, glsl} from '../../../js/scenegen/index.js';
import {gloss, metal, metals} from '../../../js/presets/index.js';
import {glassStudio} from '../../shared/studios/glassStudio.js';

const first = knob('first', {label: 'Short focal distances', type: 'bool', value: true});
const second = knob('second', {label: 'Long focal distances', type: 'bool', value: true});
const middle = knob('middle', {label: 'Middle semiaxis', min: 1.12, max: 1.5, value: 1.32});

const {focalSheet} = shapes(`
    // A normal sends x_i to p_i = (1-t/a_i²)x_i. The ellipsoid equation
    // becomes F(t) = sum (a_i p_i/(a_i²-t))² = 1. At a focus F' vanishes.
    float focalSheetDistance(vec3 p, float b, bool farSheet, bool visible){
        if(!visible) return 10.0;
        vec3 axes = vec3(1.0, 1.65, b);
        vec3 a2 = axes*axes;
        float lo = farSheet ? a2.z : a2.x;
        float hi = farSheet ? a2.y : a2.z;
        // F is convex between successive squared semiaxes.
        for(int i = 0; i < 18; ++i){
            float t = (lo + hi)*0.5;
            vec3 inv = 1.0/(a2 - t);
            vec3 x = axes*p*inv;
            if(dot(x*x, inv) < 0.0) lo = t;
            else hi = t;
        }
        vec3 w = axes/(a2 - (lo + hi)*0.5);
        vec3 u = p*w;
        float f = max(length(u), 0.00001);
        return 0.65*(f - 1.0)*f/max(length(u*w), 0.00001);
    }
`);

const gold = metal({specular: metals.gold, roughness: 0.32, gloss: 0.58});
export default scene({
    objects: [
        solid('short', {
            shape: focalSheet({b: middle, farSheet: false, visible: first}),
            material: gloss({diffuse: [0.015, 0.3, 0.32], roughness: 0.19})
                .where(glsl`abs(q.x) < 0.006`, gold),
        }),
        solid('long', {
            shape: focalSheet({b: middle, farSheet: true, visible: second}),
            material: gloss({diffuse: [0.83, 0.36, 0.095], roughness: 0.21})
                .where(glsl`abs(q.y) < 0.006`, gold),
        }),
    ],
    environment: glassStudio({glow: [0.25, 0.115, 0.046], center: [-2, -1]}),
    march: {maxSteps: 480, epsilon: 0.000025, normalEpsilon: 0.00005},
});
