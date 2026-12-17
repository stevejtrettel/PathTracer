// Compare smooth and textured cuts under one window.
import {knob, glsl} from '../../../js/scenegen/index.js';
import {slate, granite, lapis, agate, marble} from '../../../js/presets/index.js';
import {slabStudy, sampleCoat} from '../../shared/studies/slabStudy.js';

const stone = knob('stone', {label: 'Stone', type: 'int', min: 0, max: 5, value: 0,
    choices: ['Slate', 'Granite', 'Lapis lazuli', 'Agate (smooth)', 'Agate (textured)', 'Marble (smooth)']});
const color = knob('stoneColor', {label: 'Stone color', type: 'bool', value: true});
const scale = knob('stoneScale', {label: 'Pattern size', min: 0.8, max: 4, value: 2.1});
const depth = knob('reliefDepth', {label: 'Bump depth', max: 0.015, step: 0.0001, value: 0.006});
const roughness = knob('baseRoughness', {label: 'Base roughness', min: 0.03, max: 0.65, value: 0.18});
const variation = knob('roughnessVariation', {label: 'Mineral roughness', value: 1});

const cut = {scale, roughness, gloss: 0.06};
const slice = {...cut, bands: 9, distortion: 0.27};
const stones = [
    slate({...cut, layers: 12, contrast: 1.3, textured: true, bump: depth}),
    granite({...cut, grains: 10, mica: 0.31, textured: true, bump: depth}),
    lapis({...cut, calcite: 0.092, flecks: 1.36, textured: true, bump: depth}),
    agate(slice),
    agate({...slice, textured: true, bump: depth}),
    marble(cut),
];

const samples = stones.map(m => sampleCoat(m, color, roughness, variation));
const selected = samples.reduceRight((base, sample, i) =>
    base.where(glsl`${stone} == int(${i})`, sample));
export default slabStudy(selected);
