import {scene, solid, lib, field, glsl, knob} from '../../../js/scenegen/index.js';
import {metal, metals, studio} from '../../../js/presets/index.js';

const b = knob('constant', {
    label: 'Constant b',
    min: -0.6,
    max: 0.6,
    step: 0.005,
    value: 0.28,
});
const depth = knob('depth', {
    label: 'Groove depth',
    min: 0,
    max: 0.035,
    step: 0.001,
    value: 0.022,
});

const disc = lib.cylinder({radius: 1, halfHeight: 0.105, rounding: 0.04});
const rim = lib.torus({ringRadius: 0.94, tubeRadius: 0.029})
    .rotateX(90)
    .translate([0, 0.105, 0]);
const medal = disc.union(rim);
const brass = metal({specular: metals.brass, gloss: 0.76, roughness: 0.36});

// Stop both engravings inside the raised rim and leave the backs untouched.
const face = glsl`max(length(q.xz) - 0.86, -q.y)`;

// The minimum draws all three curves in one pass. The steeper field
// along the axes makes them finer than the parabola at the origin.
const graph = field(glsl`
    float parabolaGraph(vec3 q){
        float x = 1.8 * clamp(q.x, -1.0, 1.0);
        float y = 1.8 * (0.28 - q.z);
        float axes = 2.4 * min(abs(x), abs(y));
        float line = min(axes, abs(y - x*x));
        return max(line, 8.0 * ${face});
    }
`, {gradBound: 8});
const parabola = medal.engrave(graph, {width: 0.013, depth});

// On the horizontal face draw y² = x³ − x + b. Dividing by 1 + r² keeps
// the groove legible near the rim without changing where the curve lies.
const curve = field(glsl`
    float ellipticCurve(vec3 q){
        vec2 p = 1.85 * vec2(q.x, -q.z) + vec2(0.12, 0);
        float x = p.x, y = p.y;
        float f = y*y - (x*x*x - x + ${b});
        float line = abs(f) / (1.0 + dot(p, p));
        return max(line, 8.0 * ${face});
    }
`, {gradBound: 8});
const elliptic = medal.engrave(curve, {width: 0.011, depth});

export default scene({
    objects: [
        solid('parabola', {
            at: [-1.1, 0.105, 0],
            shape: parabola,
            material: brass,
        }),
        solid('elliptic', {
            at: [1.1, 0.105, 0],
            shape: elliptic,
            material: brass,
        }),
    ],
    environment: studio({size: 1.25, color: [0.085, 0.025, 0.042]}),
});
