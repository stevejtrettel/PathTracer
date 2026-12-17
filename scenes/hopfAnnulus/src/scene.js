import {milnorPortrait} from '../../shared/milnor/milnorPortrait.js';
import {metal, metals, grid, isolines, gloss} from '../../../js/presets/index.js';
import {glsl, knob, material} from '../../../js/scenegen/index.js';

const width = knob('wire', {
    label: 'Grid width',
    min: 0,
    max: 0.08,
    value: 0.022,
    step: 0.002,
});
const transmit = knob('transmission', {label: 'Transmission', value: 0.73});
const gold = metal({specular: metals.gold, gloss: 0.48, roughness: 0.17});
const helpers = [glsl`
    // On this page Re(z,w) is perpendicular to Im(z,w).
    // Their signed length ratio gives the angle across the annulus.
    vec2 hopfUV(vec3 p){
        vec2 a = vec2(dot(p, p) - 1.0, 2.0*p.x);
        vec2 b = 2.0*p.zy;
        float v = atan(b.x*a.y - b.y*a.x, dot(b, b));
        return vec2(24.0*atan(b.y, b.x), 24.0*v)/(2.0*PI);
    }
`];
const uv = glsl`hopfUV(q)`;
const page = material({
    diffuse: glsl`mix(vec3(0.08, 0.34, 0.72), vec3(0.23, 0.95, 0.77), 0.5 + 0.5*cos(PI*hopfUV(q).y/3.0))`,
    transmit,
    gloss: 0.09,
    roughness: 0.035,
}).where(grid(uv, {width}), gold);

// z = ±iw on the two circles. The sign of v distinguishes them.
const coral = gloss({diffuse: [0.82, 0.046, 0.014], gloss: 0.2, roughness: 0.12});
const ivory = gloss({diffuse: [0.96, 0.8, 0.51], gloss: 0.2, roughness: 0.12});
const binding = ivory.where(glsl`hopfUV(q).y > 0.0`, coral)
    .where(isolines(glsl`hopfUV(q).x`, {width: 0.074}), gold);

export default milnorPortrait(2, {
    binding,
    width: 0.105,
    front: page,
    helpers,
    rotate: {axis: [0.6302024, -0.0619156, 0.7739583], angle: 106.257183},
    // Quadratic fit to the lowest point of the binding at this rotation.
    height: r => glsl`1.688754 + ${r}*(1.184741 + 0.843160*${r})`,
    studio: {floor: 0, color: [0.055, 0.067, 0.088], key: 7, rim: 11, fill: 2},
});
