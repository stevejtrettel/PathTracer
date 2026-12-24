import {
    scene, solid, surface, shapes, lib, knob, glsl, material,
} from '../../../js/scenegen/index.js';
import {milnor, metal, metals} from '../../../js/presets/index.js';
import {glassStudio} from '../../shared/studios/glassStudio.js';
import distance from '../../shared/milnor/distance.glsl?raw';
import source from '../../shared/milnor/pages.glsl?raw';
import value from '../../shared/milnor/value.glsl?raw';

const {eSevenBand, eSevenPages} = shapes(value + distance + source);

const count = knob('pageCount', {
    label: 'Pages',
    type: 'int',
    min: 1,
    max: 36,
    value: 8,
});
const selected = knob('fullPageNumber', {
    label: 'Full page (0 off)',
    type: 'int',
    min: 0,
    max: 36,
    value: 0,
});
const reach = knob('pageReach', {
    label: 'Short page extent',
    min: 0.06,
    max: 0.5,
    step: 0.005,
    value: 0.19,
});
const transmission = knob('transmission', {
    label: 'Transmission',
    min: 0,
    max: 0.9,
    value: 0,
});

const index = glsl`(${selected} == 0 ? -1 : (${selected} - 1)%${count})`;
const band = eSevenBand({reach});
// |F| <= 1 on S³, so subtracting this larger band hides the extension at 0.
const cut = eSevenBand({reach: glsl`${selected} == 0 ? 1.1 : ${reach}`});
const ball = lib.ball({radius: 4.5});

const gold = metal({specular: metals.gold, gloss: 0.78, roughness: 0.19});
const silver = metal({specular: metals.silver, gloss: 0.85, roughness: 0.16});

// The tone changes from page to page. The hue shifts from the circle to the trefoil.
const paper = page => {
    const light = glsl`0.5 + 0.5*cos(2.*PI*float(${page})/float(${count}))`;
    return material({
        diffuse: glsl`mix(mix(vec3(0.008, 0.086, 0.11), vec3(0.31, 0.72, 0.64), ${light}),
                         mix(vec3(0.265, 0.097, 0.05), vec3(0.96, 0.83, 0.65), ${light}),
                         smoothstep(0.4, 0.6, bindingMix(q)))`,
        transmit: transmission,
        gloss: 0.075,
        roughness: 0.28,
    });
};
const leaves = paper(glsl`pageData`).where(
    glsl`pageData != ${index} && length(exceptionalValue(q)) > ${reach} - 0.004`,
    gold,
);
const full = paper(index);

export default scene({
    objects: [
        solid('trefoil', {
            shape: milnor(2, 3).binding({radius: 0.088}),
            material: gold,
        }),
        solid('circle', {
            shape: lib.torus({ringRadius: 1, tubeRadius: 0.048}),
            material: silver,
        }),
        surface('leaves', {
            shape: eSevenPages({count, phase: 0.5}),
            clip: band.intersect(ball),
            front: leaves,
            back: leaves,
        }),
        // Re F >= 4u³ - 3u - (1 - u²)^(3/2) > 0 for u = Re z >= 0.9.
        // This contains the entire first page. Other phases can run to infinity.
        surface('extended', {
            shape: eSevenPages({count: 1, phase: glsl`0.5 + float(${index})/float(${count})`}),
            clip: ball.subtract(cut),
            front: full,
            back: full,
        }),
    ],
    environment: glassStudio({glow: [0.15, 0.12, 0.10], center: [2.1, -2.8]}),
    march: {epsilon: 0.000035, maxSteps: 1100},
});
