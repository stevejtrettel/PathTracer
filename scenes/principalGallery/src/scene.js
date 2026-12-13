// Three readings of one surface. Each principal axis is an unoriented
// line, so the enamel responds to absolute alignment with the pole.
import {scene, solid, varieties, knob, glsl, choose} from '../../../js/scenegen/index.js';
import {curvature as geo, colorRamp, isolines, gloss, metal, metals, gallery} from '../../../js/presets/index.js';

const positions = [-3.4,0,3.4];
const stage = gallery({positions, size: 1.45});
const c = knob('focalDistance', {label: 'Focal distance', max: 0.35, value: 0.24});
const angle = knob('poleAngle', {label: 'Pole tilt (°)', min: -90, max: 90, value: 36});
const pole = glsl`vec3(sin(radians(${angle})),0.,cos(radians(${angle})))`;
const alignment = dir => glsl`abs(dot(${dir},${pole}))`;
const values = [alignment(geo.dirMin), glsl`0.5+0.5*${geo.shapeIndex}`, alignment(geo.dirMax)];
const gilt = metal({specular: metals.gold, gloss: 0.74, roughness: 0.17});

function exhibit(value,i){
    const enamel = colorRamp(value, {min: 0, max: 1, from: [0.003,0.037,0.052], to: [0.125,0.69,0.49]});
    return solid('ring'+i, {
        // Turn the local x-axis upright. The left tip is at -a-mu-c.
        at: [positions[i], glsl`1.44 + ${c}`, 0],
        rotate: {axis: [0,0,1], angle: 90},
        shape: varieties.dupinCyclide({params: {c, mu: 0.44}}),
        material: choose(
            [isolines(glsl`5.*(${value})+0.5`, {width: 0.055}), gilt],
            gloss({diffuse: enamel, gloss: 0.12, roughness: 0.18}),
        ),
    });
}

export default scene({
    ...stage, objects: [...stage.objects, ...values.map(exhibit)],
    march: {epsilon: 0.00006, maxSteps: 500},
});
