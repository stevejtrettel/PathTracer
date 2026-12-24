import {scene, solid, shapes, knob, glsl} from '../../../js/scenegen/index.js';
import {apollonianPacking, glass, metal, gloss, quadLight} from '../../../js/presets/index.js';
import {glassStudio} from '../studios/glassStudio.js';
import source from './pappus.glsl?raw';

const {pappus} = shapes(source);
const studio = glassStudio({glow: [0.48, 0.19, 0.054], center: [-1.95, -1.05]});
studio.lights.push(quadLight({
    name: 'blue', at: [-2.9, -1.7, -3.6], u: [0.33, 0, -0.36], v: [0, 1.4, 0],
    color: [0.18, 0.55, 1], power: 19,
}));

export function chainPortrait(rotate, {macro = false} = {}){
    const steps = knob('steps', {
        label: 'Replacements',
        type: 'int',
        min: 0,
        max: 44,
        value: macro ? 34 : 20,
    });
    const infill = knob('infill', {
        label: macro ? 'Fill the gaps' : 'Porcelain in the gaps',
        type: 'bool',
        value: true,
    });
    const packing = apollonianPacking([-3, 4, 12, 13], {
        steps, geometry: circles => pappus({...circles, infill, macro}),
    });

    return scene({
        objects: [solid('chain', {
            shape: packing,
            rotate,
            bound: glsl`length(q) - 1.05`,
            materials: {
                sapphire: glass({
                    ior: 1.43,
                    tint: [0.023, 0.39, 0.92],
                    depth: 1.58,
                    roughness: 0.012,
                }),
                gold: metal({
                    specular: [1, 0.625, 0.225],
                    gloss: macro ? 0.93 : 0.81,
                    roughness: macro ? 0.095 : 0.14,
                }),
                jade: gloss({diffuse: [0.012, 0.29, 0.33], gloss: 0.14, roughness: 0.15}),
                ivory: gloss({
                    diffuse: macro ? [0.93, 0.84, 0.71] : [0.82, 0.74, 0.6],
                    gloss: 0.072,
                    roughness: 0.17,
                }),
            },
        })],
        environment: studio,
        march: {
            epsilon: macro ? 0.000004 : 0.000012,
            normalEpsilon: macro ? 0.000008 : 0.000023,
            maxSteps: 360,
        },
    });
}
