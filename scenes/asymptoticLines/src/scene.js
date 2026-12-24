import {scene, solid, shapes, lib, knob} from '../../../js/scenegen/index.js';
import {gloss, metal, metals, studio} from '../../../js/presets/index.js';

const count = knob('count', {
    label: 'Rods per family',
    type: 'int',
    min: 6,
    max: 60,
    value: 24,
});
const left = knob('left', {
    label: 'Gold rulings',
    type: 'bool',
    value: true,
});
const right = knob('right', {
    label: 'Silver rulings',
    type: 'bool',
    value: true,
});
const {rulings} = shapes(`
    float rulingsDistance(vec3 p, int n, float hand, bool visible){
        if(!visible) return 20.0;
        // Each line has radius squared 0.6² + (0.72 y)².
        float stepAngle = 2.0*PI/float(n);
        float slope = hand*0.72;
        float u = atan(p.z, p.x) - atan(slope*p.y, 0.6);
        float a = stepAngle*round(u/stepAngle);
        float d = 10.0;
        for(int j = -1; j <= 1; ++j){
            float t = a + float(j)*stepAngle;
            vec2 e = vec2(cos(t), sin(t));
            vec2 v = vec2(-e.y, e.x);
            float along = (p.y + slope*dot(p.xz, v))/(1.0 + slope*slope);
            float y = clamp(along, -1.35, 1.35);
            d = min(d, length(p - vec3(0.6*e.x + slope*y*v.x, y, 0.6*e.y + slope*y*v.y)));
        }
        return d - 0.014;
    }
`);
const gold = metal({specular: metals.gold, roughness: 0.21, gloss: 0.78});
const rim = Math.hypot(0.6, 0.72*1.35);

export default scene({
    objects: [
        solid('pedestal', {
            at: [0, 0.12, 0],
            shape: lib.cylinder({radius: 1.3, halfHeight: 0.12, rounding: 0.045}),
            material: gloss({diffuse: [0.027, 0.026, 0.028], roughness: 0.23}),
        }),
        ...[0.28, 2.98].map((y, i) => solid('rim' + i, {
            at: [0, y, 0],
            shape: lib.torus({ringRadius: rim, tubeRadius: 0.04}).rotateX(90),
            material: gold,
        })),
        solid('gold', {
            at: [0, 1.63, 0],
            shape: rulings({n: count, hand: 1, visible: left}),
            material: gold,
        }),
        solid('silver', {
            at: [0, 1.63, 0],
            shape: rulings({n: count, hand: -1, visible: right}),
            material: metal({specular: metals.silver, roughness: 0.18}),
        }),
    ],
    environment: studio({size: 1.6, color: [0.018, 0.035, 0.054]}),
    march: {epsilon: 0.00004, maxSteps: 360},
});
