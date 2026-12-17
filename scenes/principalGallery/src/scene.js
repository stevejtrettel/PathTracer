// Three readings of one surface. Each principal axis is an unoriented
// line, so the enamel responds to absolute alignment with the pole.
import {scene, solid, lib, trace, varieties, knob, glsl} from '../../../js/scenegen/index.js';
import {
    curvature as geo, colorRamp, isolines, gloss, metal, metals, matte, sphereLight,
} from '../../../js/presets/index.js';

const positions = [-3.4, 0, 3.4];
const size = 1.45;
const stone = gloss({diffuse: [0.048, 0.044, 0.04], gloss: 0.055, roughness: 0.29});
const plinths = positions.map((x, i) => solid('plinth' + i, {
    at: [x, -0.19*size, 0],
    shape: lib.cylinder({radius: 1.12*size, halfHeight: 0.19*size, rounding: 0.02*size}),
    material: stone,
}));

function lamp(name, control, label, value, position, radius, color){
    const power = knob(control, {
        group: 'Gallery lighting',
        label,
        min: 0,
        max: 18,
        step: 0.1,
        value,
    });
    return sphereLight({name, at: position.map(x => x*size), radius: radius*size, color, power});
}

const lights = [
    lamp('key', 'galleryKey', 'Warm key', 5, [-4, 6, 4], 2.6, [1, 0.87, 0.7]),
    lamp('rim', 'galleryRim', 'Edge light', 8, [1, 5, -4], 1.75, [1, 0.91, 0.81]),
    lamp('fill', 'galleryFill', 'Cool fill', 2, [5, 3, 3], 2, [0.58, 0.78, 1]),
];

const c = knob('focalDistance', {label: 'Focal distance', max: 0.35, value: 0.24});
const angle = knob('poleAngle', {
    label: 'Pole tilt (°)',
    min: -90,
    max: 90,
    value: 36,
});
const pole = glsl`vec3(sin(radians(${angle})), 0., cos(radians(${angle})))`;
const alignment = dir => glsl`abs(dot(${dir}, ${pole}))`;
const values = [alignment(geo.dirMin), glsl`0.5 + 0.5*${geo.shapeIndex}`, alignment(geo.dirMax)];
const gilt = metal({specular: metals.gold, gloss: 0.74, roughness: 0.17});

function exhibit(value, i){
    const enamel = colorRamp(value, {
        min: 0,
        max: 1,
        from: [0.003, 0.037, 0.052],
        to: [0.125, 0.69, 0.49],
    });
    return solid('ring' + i, {
        // Turn the local x-axis upright. The left tip is at -a-mu-c.
        at: [positions[i], glsl`1.44 + ${c}`, 0],
        rotate: {axis: [0, 0, 1], angle: 90},
        shape: varieties.dupinCyclide({params: {c, mu: 0.44}}),
        material: gloss({diffuse: enamel, gloss: 0.12, roughness: 0.18})
            .where(isolines(glsl`5.*(${value}) + 0.5`, {width: 0.055}), gilt),
    });
}

export default scene({
    objects: [...plinths, ...values.map(exhibit)],
    lights,
    environment: trace.halfSpace('floor', {
        at: [0, -0.38*size, 0],
        normal: [0, 1, 0],
        material: matte({diffuse: [0.025, 0.034, 0.05]}),
    }),
    sky: {type: 'gradient', top: [0.34, 0.42, 0.55], bottom: [0.018, 0.024, 0.036]},
    march: {epsilon: 0.00006, maxSteps: 500},
});
