// A single joint, four geodesic rays, and the panel between B and D.
import {scene, solid, shapes, glsl, knob, choose} from '../../../js/scenegen/index.js';
import {sphereLight, gloss, glass} from '../../../js/presets/index.js';
import source from './vault.glsl?raw';

const {vault} = shapes(source);
const strut = (name, label) => knob(name, {
    group: 'Struts', label, max: 0.12, step: 0.0001, value: 0.04254,
});
const a = strut('strutA', 'A · Copper');
const b = strut('strutB', 'B · Turquoise');
const c = strut('strutC', 'C · Deep teal');
const d = strut('strutD', 'D · Bronze');
const joint = knob('jointRadius', {label: 'Joint radius', min: 0.01, max: 0.20, step: 0.001, value: 0.085});
const height = knob('jointHeight', {label: 'Joint height', min: 1.3, max: 3, step: 0.01, value: 2});
const panel = knob('panelDepth', {label: 'Panel thickness', max: 0.08, step: 0.001, value: 0.028});
const ink = knob('goldWidth', {label: 'Floor inlay', max: 0.02, step: 0.0001, value: 0.003345});

const glazed = knob('glassPanels', {group: 'Panels', label: 'Glass', type: 'bool', value: false});
const tint = knob('glassTint', {group: 'Panels', label: 'Violet tint', max: 3, value: 0});
const ior = knob('glassIOR', {group: 'Panels', label: 'Refractive index', min: 1, max: 2, value: 1.5});

const bars = glsl`vec4(${a}, ${b}, ${c}, ${d})`;
const paint = glsl`vaultPaint(q, ${bars}, ${joint}, ${height})`;

export default scene({
    // Resolve the glass separately from the floor at z = 0.001.
    march: {epsilon: 0.00008},
    glsl: [glsl`
        vec3 vaultColor(vec3 paint){
            int part = int(paint.x);
            if(part == 1) return vec3(0.55, 0.24, 0.13);
            if(part == 2) return vec3(0.08, 0.38, 0.40);
            if(part == 3) return vec3(0.06, 0.18, 0.20);
            if(part == 4) return vec3(0.46, 0.32, 0.18);
            if(part == 5) return vec3(0.76, 0.66, 0.50);

            vec3 gold = vec3(0.72, 0.55, 0.30);
            if(paint.y < 0.0) return gold;
            vec3 tile = mix(vec3(0.34, 0.13, 0.09), vec3(0.06, 0.25, 0.28), paint.y);
            float w = ${ink};
            if(w == 0.0) return tile;
            return mix(gold, tile, smoothstep(0.5*w, 1.5*w, paint.z));
        }
    `],
    objects: [
        solid('arcade', {
            shape: vault({bars, joint, panel, height}),
            materials: {
                frame: gloss({diffuse: glsl`vaultColor(${paint})`, gloss: 0.2, roughness: 0.0225}),
                glass: choose(
                    [glsl`${glazed}`, glass({ior, absorb: glsl`${tint} * vec3(5.0, 9.0, 0.5)`})],
                    gloss({diffuse: [0.40, 0.40, 0.65], gloss: 0.2, roughness: 0.0225}),
                ),
            },
        }),
    ],
    lights: [
        sphereLight({at: [0.04, -2.24, 0.92], radius: 0.45, color: [0.95, 0.88, 0.77], power: 22}),
    ],
    sky: {type: 'gradient', top: [0.62, 0.63, 0.66], bottom: [0.45, 0.47, 0.52]},
});
