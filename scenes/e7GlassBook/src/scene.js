import {scene, solid, surface, shapes, knob, glsl} from '../../../js/scenegen/index.js';
import {glass, metal, metals, gloss} from '../../../js/presets/index.js';
import {glassStudio} from '../../shared/studios/glassStudio.js';
import value from '../../shared/milnor/value.glsl?raw';
import distance from '../../shared/milnor/distance.glsl?raw';
import source from './book.glsl?raw';

const {bookCast, shortLeaves, shortCut} = shapes(value + distance + source);

const page = knob('glassPage', {
    label: 'Glass page',
    type: 'int',
    min: 1,
    max: 8,
    value: 1,
});
const reach = knob('pageReach', {
    label: 'Short page extent',
    min: 0.09,
    max: 0.32,
    step: 0.005,
    value: 0.19,
});
const width = knob('width', {
    label: 'Glass half-width',
    min: 0.004,
    max: 0.028,
    step: 0.001,
    value: 0.019,
});
const ior = knob('ior', {
    label: 'Glass index',
    min: 1,
    max: 1.6,
    step: 0.005,
    value: 1.21,
});
const depth = knob('depth', {
    label: 'Tint depth',
    min: 0.04,
    max: 0.6,
    step: 0.005,
    value: 0.16,
});

const gold = metal({specular: metals.gold, gloss: 0.78, roughness: 0.2});
const silver = metal({specular: metals.silver, gloss: 0.85, roughness: 0.18});

const light = glsl`0.5 + 0.5*cos(0.25*PI*float(pageData))`;
const paper = gloss({
    diffuse: glsl`mix(mix(vec3(0.008, 0.086, 0.11), vec3(0.31, 0.72, 0.64), ${light}),
                     mix(vec3(0.265, 0.097, 0.05), vec3(0.96, 0.83, 0.65), ${light}),
                     step(0.5, bindingMix(q)))`,
    gloss: 0.075,
    roughness: 0.28,
}).where(glsl`length(exceptionalValue(q)) > ${reach} - 0.004`, gold);
const crystal = glass({
    ior,
    roughness: 0.006,
    depth,
    tint: glsl`mix(vec3(0.055, 0.68, 0.66), vec3(0.99, 0.56, 0.19), bindingMix(q))`,
});

export default scene({
    objects: [
        solid('casting', {
            shape: bookCast({page, width}),
            materials: {knot: gold, ring: silver, sheet: crystal},
        }),
        surface('leaves', {
            shape: shortLeaves({page}),
            clip: shortCut({reach}),
            front: paper,
            back: paper,
        }),
    ],
    environment: glassStudio({glow: [0.15, 0.12, 0.10], center: [2.1, -2.8]}),
    march: {epsilon: 0.000025, maxSteps: 1100},
});
