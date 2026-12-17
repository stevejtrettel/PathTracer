import {scene, solid, shapes, knob, glsl} from '../../../js/scenegen/index.js';
import {gloss, metal, quadLight} from '../../../js/presets/index.js';
import {glassStudio} from '../../glassStudio.js';
import source from './star.glsl?raw';

const {star} = shapes(source);

export function saddle(angle, both) {
    const extent = knob('extent', {
        label: 'Disk radius',
        min: 0.55,
        max: 1.14,
        value: 1.08,
    });
    const weave = knob('weave', {label: 'Second family', type: 'bool', value: both});
    const count = knob('count', {
        label: 'Line density',
        type: 'int',
        min: 3,
        max: 26,
        value: 11,
    });
    const gold = metal({specular: [1, 0.65, 0.23], gloss: 0.74, roughness: 0.21});
    const studio = glassStudio({glow: [0.24, 0.10, 0.045], center: [-1.8, -1.5]});
    studio.lights.push(quadLight({
        name: 'fill',
        at: [0, 0, 6],
        u: [1.8, 0, 0],
        v: [0, 1, 0],
        color: [1, 0.96, 0.85],
        power: 2.6,
    }));
    return scene({
        objects: [
            solid('saddle', {
                shape: star({extent}),
                rotate: {axis: [0, 0, 1], angle},
                bound: glsl`length(q) - 1.8`,
                material: gloss({
                    diffuse: glsl`mix(vec3(0.012, 0.29, 0.24), vec3(0.006, 0.023, 0.072),
                        smoothstep(0.0, 1.0, length(chartData)))`,
                    gloss: 0.065,
                    roughness: 0.22,
                }).where(glsl`starLines(chartData)`, gold),
            }),
        ],
        environment: studio,
        glsl: [glsl`
            // The Hopf differential is proportional to w dw². Its square root
            // integrates to a multiple of w^(3/2), up to overall sign.
            bool starLines(vec2 w){
                float r = length(w);
                if(r < 0.019 || r > ${extent} - 0.005) return true;
                float a = 1.5*atan(w.y, w.x);
                vec2 uv = float(${count})*r*sqrt(r)*vec2(cos(a), sin(a));
                vec2 d = abs(fract(uv + 0.5) - 0.5);
                float width = 0.085*sqrt(r)/(1.0 + r*r*r*r);
                return d.x < width || (${weave} && d.y < width*0.74);
            }
        `],
        march: {epsilon: 0.000025, normalEpsilon: 0.00005, maxSteps: 400},
    });
}

export default saddle(-17, false);
