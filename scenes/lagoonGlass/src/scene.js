import {scene, solid, trace, lib, shapes, knob, glsl} from '../../../js/scenegen/index.js';
import {metal, light, glass, quadLight, concrete} from '../../../js/presets/index.js';
import source from './window.glsl?raw';

const {window: tracery} = shapes(source);

const shift = knob('shift', {
    label: 'Hyperbolic translation',
    min: -1.2,
    max: 1.2,
    value: 0,
});
const width = knob('width', {
    label: 'Lead half-width',
    min: 0.006,
    max: 0.025,
    value: 0.012,
});
const ripple = knob('ripple', {
    label: 'Glass ripple',
    min: 0,
    max: 0.01,
    step: 0.0001,
    value: 0.005,
});
const streaks = knob('streaks', {
    label: 'Color variation',
    min: 0,
    max: 2,
    value: 0.87,
});

const lead = metal({specular: [0.078, 0.067, 0.055], roughness: 0.34, gloss: 0.68});
const stone = concrete({scale: 0.42, pigment: [0.5, 0.41, 0.36], pores: 0.075});
const brass = metal({specular: [0.67, 0.37, 0.14], roughness: 0.29});
const ring = (name, r, t, z, material) => solid(name, {
    at: [0, 0, z],
    shape: lib.torus({ringRadius: r, tubeRadius: t}),
    material,
});

export default scene({
    objects: [
        solid('windowGlass', {
            shape: tracery({shift, width}),
            materials: {
                lead,
                pane: glass({
                    ior: 1.51,
                    absorb: glsl`windowDye(q, ${shift}, ${streaks})`,
                    roughness: 0.035,
                    bump: {pattern: glsl`glassRipple(q)`, depth: ripple},
                }),
            },
        }),
        ring('reveal', 1.01, 0.036, 0.012, brass),
        ring('moulding', 1.084, 0.055, 0.064, stone),
        solid('wall', {
            shape: lib.box({halfSize: [5, 5, 0.07]})
                .subtract(lib.cylinder({
                    radius: 1.035,
                    halfHeight: 0.25,
                    rounding: 0,
                }).rotateX(90)),
            material: stone,
        }),
    ],
    lights: [
        quadLight({
            name: 'reflection',
            at: [-1.52, 0.45, 1.2],
            u: [0.045, 0, 0],
            v: [0, 0.84, 0],
            power: 8,
            color: [0.72, 0.84, 1],
        }),
        quadLight({
            name: 'side',
            at: [-2.25, 0.8, 0.65],
            u: [0, 1, 0],
            v: [0, 0, 0.4],
            power: 3.2,
            color: [1, 0.77, 0.53],
        }),
    ],
    // A bright opening behind the window gives ripples something to refract.
    environment: trace.halfSpace('outside', {
        at: [0, 0, -2.4],
        normal: [0, 0, 1],
        material: light({emit: glsl`daylight(q)`}),
    }),
    glsl: [glsl`
        vec3 daylight(vec3 p){
            float sky = smoothstep(-1.4, 0.55, p.y + 0.28*p.x);
            float sun = exp(-1.35*dot(p.xy - vec2(-1.2, 0.95), p.xy - vec2(-1.2, 0.95)));
            return mix(vec3(0.42, 0.48, 0.61), vec3(2.2, 2.55, 3.1), sky) + vec3(4.2, 3.9, 3.5)*sun;
        }
    `],
    sky: {type: 'gradient', top: [0.065, 0.095, 0.14], bottom: [0.014, 0.009, 0.006]},
    march: {epsilon: 0.000012, normalEpsilon: 0.000024, maxSteps: 360},
});
