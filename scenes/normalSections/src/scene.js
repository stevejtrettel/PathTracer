import {
    scene, solid, surface, shapes, knob, glsl, material, lib,
} from '../../../js/scenegen/index.js';
import {gloss, metal, metals} from '../../../js/presets/index.js';
import {glassStudio} from '../../shared/studios/glassStudio.js';

const angle = knob('sectionAngle', {
    label: 'Section angle',
    min: 0,
    max: 180,
    step: 1,
    value: 22,
});
const show = knob('showPlane', {
    label: 'Show plane',
    type: 'bool',
    value: true,
});

const {saddle, slicePlane} = shapes(`
    float saddleDistance(vec3 p){
        // Bound the slope over the disk of radius 1.5.
        vec2 u = p.xz*min(1.0, 1.5/max(length(p.xz), 0.001));
        float slab = abs(p.y - 0.38*(u.x*u.x - u.y*u.y)) - 0.049;
        return max(slab/1.53, length(p.xz) - 1.5);
    }
    float slicePlaneDistance(vec3 p, float angle){
        return dot(p.xz, vec2(-sin(radians(angle)), cos(radians(angle))));
    }
`);
const gold = metal({specular: metals.gold, roughness: 0.21});
const border = gloss({diffuse: [0.12, 0.008, 0.003]});
const section = glsl`abs(slicePlaneDistance(q, ${angle}))`;

// The disk turns around the vertical normal through the saddle point.
const direction = glsl`vec2(cos(radians(${angle})), sin(radians(${angle})))`;
const pane = material({
    diffuse: [0.56, 0.87, 0.96],
    transmit: 1,
    gloss: 0.045,
    roughness: 0.04,
}).where(glsl`length(q) > 1.835 || abs(dot(q.xz, ${direction})) < 0.009`, gold);

export default scene({
    objects: [
        solid('saddle', {
            shape: saddle({}),
            material: gloss({diffuse: [0.73, 0.59, 0.4], roughness: 0.22})
                .where(glsl`length(q.xz) > 1.48`, gold)
                .where(glsl`${section} < 0.05`, border)
                .where(glsl`${section} < 0.021`, gold),
        }),
        surface('section', {
            shape: slicePlane({angle}),
            clip: lib.ball({radius: 1.86}),
            keep: glsl`${show} && saddleDistance(q) > 0.0001`,
            front: pane,
            back: pane,
        }),
    ],
    environment: glassStudio({glow: [0.14, 0.09, 0.06], center: [1, -1]}),
    march: {epsilon: 0.00004, maxSteps: 360},
});
