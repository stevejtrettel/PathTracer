import {scene, solid, shapes, glsl, knob} from '../../../js/scenegen/index.js';
import {sphereLight, gloss, glass} from '../../../js/presets/index.js';
import source from './vault.glsl?raw';

const {vault} = shapes(source);
const strut = (name, label) => knob(name, {
    group: 'Struts',
    label,
    max: 0.12,
    step: 0.0001,
    value: 0.029,
});
const a = strut('strutA', 'Strut A');
const b = strut('strutB', 'Strut B');
const c = strut('strutC', 'Strut C');
const d = strut('strutD', 'Strut D');
const joint = knob('jointRadius', {
    label: 'Joint radius',
    min: 0.01,
    max: 0.2,
    step: 0.001,
    value: 0.057,
});
const height = knob('jointHeight', {
    label: 'Joint height',
    min: 1.3,
    max: 3,
    value: 2,
});
const panel = knob('panelDepth', {
    label: 'Panel thickness',
    max: 0.08,
    step: 0.001,
    value: 0.028,
});

const violet = knob('violet', {
    label: 'Violet palette',
    type: 'bool',
    value: false,
});
const glazed = knob('glassPanels', {
    group: 'Panels',
    label: 'Glass',
    type: 'bool',
    value: false,
});
const tint = knob('glassTint', {
    group: 'Panels',
    label: 'Violet tint',
    max: 3,
    value: 0,
});
const ior = knob('glassIOR', {
    group: 'Panels',
    label: 'Refractive index',
    min: 1,
    max: 2,
    value: 1.5,
});

const bars = glsl`vec4(${a}, ${b}, ${c}, ${d})`;
const paint = glsl`vaultPaint(q, ${bars}, ${joint}, ${height})`;

// A single joint, four geodesic rays, and the panel between B and D.
export default scene({
    objects: [
        solid('arcade', {
            shape: vault({bars, joint, panel, height}),
            materials: {
                frame: gloss({
                    diffuse: glsl`vaultColor(${paint})`,
                    gloss: 0.006,
                    roughness: 0.38,
                }),
                glass: gloss({
                    diffuse: glsl`${violet} ? vec3(0.23, 0.21, 0.49) : vec3(0.77, 0.71, 0.59)`,
                    gloss: 0.073,
                    roughness: 0.245,
                }).where(glsl`${glazed}`, glass({
                    ior,
                    absorb: glsl`${tint} * vec3(5.0, 9.0, 0.5)`,
                })),
            },
        }),
    ],
    lights: [
        sphereLight({
            at: [-0.04, 0.43, 1.31],
            radius: 0.35,
            color: [0.95, 0.88, 0.77],
            power: 12,
        }),
    ],
    sky: {type: 'gradient', top: [0.56, 0.62, 0.79], bottom: [0.22, 0.24, 0.31]},
    glsl: [glsl`
        vec3 vaultColor(vec3 paint){
            int part = int(paint.x);
            if(part == 0){
                vec3 grout = ${violet} ? vec3(0.84, 0.64, 0.39) : vec3(0.74, 0.52, 0.21);
                if(paint.y < 0.0) return grout;
                vec3 tile = ${violet}
                    ? mix(vec3(0.21, 0.145, 0.30), vec3(0.048, 0.031, 0.085), paint.y)
                    : mix(vec3(0.055, 0.29, 0.34), vec3(0.026, 0.055, 0.145), paint.y);
                return mix(grout, tile, smoothstep(0.0015, 0.004, paint.z));
            }
            if(part == 5) return vec3(0.83, 0.65, 0.36);
            return vec3(0.81, 0.62, 0.34);
        }
    `],
    // Resolve the glass separately from the floor at z = 0.001.
    march: {epsilon: 0.00008},
});
