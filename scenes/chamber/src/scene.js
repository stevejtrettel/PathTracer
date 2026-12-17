import {scene, solid, shapes, honeycomb, knob, glsl} from '../../../js/scenegen/index.js';
import {gloss, metal, sphereLight} from '../../../js/presets/index.js';
import source from './chamber.glsl?raw';

const {lanterns} = shapes(source);

// Slice the chamber, then move across the rectangle in that slice.
// Stop short of the outer vertex and ideal cell centre of {4,4,5}.
const slice = knob('sliceDepth', {
    group: 'Joint',
    label: 'Slice',
    min: 0.05,
    max: 0.95,
    value: 0.55,
});
const u = knob('jointU', {
    group: 'Joint',
    label: 'Across',
    max: 0.68,
    value: 0.27,
});
const v = knob('jointV', {
    group: 'Joint',
    label: 'Along',
    max: 0.90,
    value: 0.46,
});

const bead = knob('beadSize', {
    group: 'Details',
    label: 'Bead radius',
    max: 0.22,
    step: 0.002,
    value: 0.064,
});
const bar = knob('barSize', {
    group: 'Details',
    label: 'Bar radius',
    min: 0.008,
    max: 0.10,
    step: 0.002,
    value: 0.020,
});
const tile = knob('tileSize', {
    group: 'Details',
    label: 'Enamel depth',
    max: 0.08,
    step: 0.002,
    value: 0.012,
});
const bend = knob('bend', {
    label: 'Bend view',
    min: -0.6,
    max: 0.8,
    value: -0.25,
});
const cut = knob('cut', {
    label: 'Lowest height',
    min: 0.02,
    max: 0.35,
    step: 0.005,
    value: 0.18,
});

const space = honeycomb([4, 4, 5], {model: 'halfSpace', cut});
const original = knob('originalFloor', {
    group: 'Floor',
    label: 'Original mosaic',
    type: 'bool',
    value: true,
});
const clay = knob('clayTile', {
    group: 'Original mosaic',
    label: 'Terracotta',
    type: 'color',
    value: [0.34, 0.13, 0.09],
});
const teal = knob('tealTile', {
    group: 'Original mosaic',
    label: 'Teal',
    type: 'color',
    value: [0.06, 0.25, 0.28],
});
const gold = knob('goldLine', {
    group: 'Original mosaic',
    label: 'Gold',
    type: 'color',
    value: [0.72, 0.55, 0.30],
});
const ink = knob('lineWeight', {
    group: 'Original mosaic',
    label: 'Gold width',
    max: 0.02,
    step: 0.0001,
    value: 0.003345,
});

const even = knob('evenTile', {
    group: 'Hyperbolic inlay',
    label: 'Even',
    type: 'color',
    value: [0.018, 0.055, 0.083],
});
const odd = knob('oddTile', {
    group: 'Hyperbolic inlay',
    label: 'Odd',
    type: 'color',
    value: [0.055, 0.22, 0.22],
});
const trim = knob('tileTrim', {
    group: 'Hyperbolic inlay',
    label: 'Inlay',
    type: 'color',
    value: [0.84, 0.48, 0.17],
});
const width = knob('trimWidth', {
    group: 'Hyperbolic inlay',
    label: 'Inlay width',
    max: 0.08,
    step: 0.001,
    value: 0.018,
});
const triangles = knob('tileTriangles', {
    group: 'Hyperbolic inlay',
    label: 'Outline triangles',
    type: 'bool',
    value: false,
});

const pearl = gloss({diffuse: [0.96, 0.76, 0.47], gloss: 0.22, roughness: 0.12});
const brass = metal({specular: [0.96, 0.57, 0.21], roughness: 0.21, gloss: 0.82});
const enamel = gloss({diffuse: [0.014, 0.25, 0.29], gloss: 0.16, roughness: 0.11});

export default scene({
    glsl: [glsl`
        vec3 mosaic(vec3 tile){
            if(${original}){
                if(tile.x < 0.0) return ${gold};
                vec3 base = mix(${clay}, ${teal}, tile.x);
                float w = ${ink};
                if(w == 0.0) return base;
                return mix(${gold}, base, smoothstep(0.5*w, 1.5*w, tile.y));
            }
            if(tile.x < 0.0) return ${even};
            vec3 color = mix(${even}, ${odd}, tile.x);
            float d = ${triangles} ? tile.y : tile.z;
            float w = ${width};
            if(w == 0.0) return color;
            return mix(${trim}, color, smoothstep(0.7*w, 1.3*w, d));
        }
    `],
    objects: [
        solid('lattice', {
            shape: lanterns({
                position: glsl`vec3(${u}, ${v}, ${slice})`,
                radii: glsl`vec3(${bead}, ${bar}, ${tile})`,
                bend, cut,
            }),
            material: enamel
                .where(glsl`partData == 1`, brass)
                .where(glsl`partData == 0`, pearl),
        }),
        solid('floor', {
            shape: space.floor({squareInlay: original, bend: glsl`vec2(0, ${bend})`}),
            material: gloss({diffuse: glsl`mosaic(tileData)`, gloss: 0.025, roughness: 0.28}),
        }),
    ],
    lights: [
        sphereLight({name: 'sun', at: [-3, -1, 6], radius: 2.5, power: 5, color: [1, 0.84, 0.66]}),
    ],
    sky: {type: 'gradient', top: [0.74, 0.81, 0.95], bottom: [0.45, 0.38, 0.29]},
    march: {epsilon: 0.00007, maxSteps: 380},
});
