import {scene, solid, shapes, knob, glsl} from '../../../js/scenegen/index.js';
import {gloss, metal, metals, quadLight} from '../../../js/presets/index.js';
import {glassStudio} from '../../shared/studios/glassStudio.js';

const offset = knob('offset', {
    label: 'Normal offset',
    min: 0.4,
    max: 3.2,
    step: 0.01,
    value: 2.75,
});
const guides = knob('guides', {
    label: 'Original surface',
    type: 'bool',
    value: true,
});

const layers = knob('layers', {
    label: 'Intermediate layers',
    type: 'bool',
    value: true,
});

const {parallelFold} = shapes(`
    // Translate the parabola (t, t²/2) along its unit normal.
    float toOffset(vec2 p, float t, float d){
        t = clamp(t, -3.2, 3.2);
        return length(p - vec2(t, 0.5*t*t) - d*normalize(vec2(-t, 1.0)));
    }

    float profileDistance(vec2 p, float d){
        // Endpoints and cusps are candidates even without a regular tangent.
        p.x = abs(p.x);
        float best = min(toOffset(p, 3.2, d), toOffset(p, -3.2, d));
        if(d >= 1.0){
            float cusp = sqrt(max(0.0, pow(d, 2.0/3.0) - 1.0));
            best = min(best, toOffset(p, -cusp, d));
        }

        // Every regular closest point lies on an original normal.
        // Solve t³ + 2(1-y)t - 2x = 0 and retain all real roots.
        float a = (2.0/3.0)*(p.y - 1.0);
        float disc = p.x*p.x - a*a*a;
        if(disc > 0.0){
            float u = pow(p.x + sqrt(disc), 1.0/3.0);
            best = min(best, toOffset(p, u + a/u, d));
        }else{
            float r = sqrt(max(0.0, a));
            float theta = acos(clamp(p.x/max(r*r*r, 1e-15), 0.0, 1.0))/3.0;
            for(int i = -1; i <= 1; i++){
                best = min(best, toOffset(p, 2.0*r*cos(theta + float(i)*(2.0*PI/3.0)), d));
            }
        }
        return best;
    }

    float parallelFoldDistance(vec3 p, float d, bool visible){
        if(!visible) return 30.0;
        // Revolve the profile about the vertical axis and expose the meridian.
        vec2 u = vec2(p.y, length(p.xz) - 1.35);
        return max(p.z, profileDistance(u, d) - 0.046);
    }
`);

const gold = metal({specular: metals.gold, roughness: 0.32, gloss: 0.56});

function layer(name, d, color, visible){
    return solid(name, {
        shape: parallelFold({d, visible}),
        material: gloss({diffuse: color, roughness: 0.21, gloss: 0.065})
            .where(glsl`q.z > -0.045`, gold),
    });
}

const studio = glassStudio({glow: [0.18, 0.09, 0.04], center: [-2, 0]});
studio.lights.push(quadLight({
    name: 'fill', at: [0, 4, 9], u: [4, 0, 0], v: [0, 4, 0], power: 0.85,
}));

export default scene({
    objects: [
        layer('original', 0, [0.009, 0.086, 0.13], guides),
        layer('jade', glsl`${offset}/3.0`, [0.012, 0.33, 0.28], layers),
        layer('ivory', glsl`2.0*${offset}/3.0`, [0.89, 0.65, 0.31], layers),
        layer('shells', offset, [0.71, 0.12, 0.028], true),
    ],
    environment: studio,
    march: {epsilon: 0.00012, normalEpsilon: 0.00024, maxSteps: 440},
});
