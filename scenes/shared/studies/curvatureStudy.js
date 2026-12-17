import {scene, surface, knob, glsl} from '../../../js/scenegen/index.js';
import {
    curvature, diverging, isolines, isoline, gloss, metal, metals, sphereLight,
} from '../../../js/presets/index.js';

export function curvatureStudy(shape, clip = null){
    const negative = knob('showNegative', {type: 'bool', label: 'Show K < 0', value: true});
    const positive = knob('showPositive', {type: 'bool', label: 'Show K > 0', value: true});
    const mode = knob('paintMode', {
        choices: ['Gaussian K', 'Mean H', 'Shape index', 'Curvedness', 'Gauss map', 'Max direction'],
        type: 'int',
        label: 'Color field',
        min: 0,
        max: 5,
        value: 0,
    });
    const lines = knob('contourCount', {
        type: 'int',
        label: 'Contours per unit',
        min: 0,
        max: 12,
        value: 0,
    });
    const width = knob('parabolicBand', {
        label: 'Gold band |K|',
        min: 0,
        max: 0.6,
        value: 0.095,
    });
    const gain = knob('colorGain', {
        label: 'Color contrast',
        min: 0.1,
        max: 5,
        value: 1.4,
    });
    const value = glsl`(${mode} == 0 ? ${curvature.gaussian} :
        ${mode} == 1 ? ${curvature.mean} :
        ${mode} == 2 ? ${curvature.shapeIndex} : ${curvature.curvedness})`;
    const color = diverging(glsl`tanh(${gain} * ${value})`, {
        negative: [0.005, 0.24, 0.34],
        positive: [0.8, 0.095, 0.032],
    });
    const contour = isolines(glsl`float(${lines}) * ${value}`, {width: 0.04});
    const paint = gloss({
        diffuse: glsl`(${mode} == 4 ? 0.45*(1.0 + ${curvature.normal}) :
            ${mode} == 5 ? abs(${curvature.dirMax}) : ${color})`,
        gloss: 0.07,
        roughness: 0.2,
    })
        .where(
            glsl`${mode} < 4 && ${lines} > 0 && ${contour}`,
            gloss({diffuse: [0.01, 0.012, 0.03], gloss: 0.07, roughness: 0.2}),
        )
        .where(
            isoline(curvature.gaussian, {width}),
            metal({gloss: 0.65, specular: metals.gold, roughness: 0.25}),
        )
        .where(
            glsl`!${curvature.regular}`,
            gloss({gloss: 0.1, roughness: 0.25, diffuse: [0.05, 0.05, 0.05]}),
        );
    return scene({
        objects: [
            surface('study', {
                shape,
                clip,
                front: paint,
                back: paint,
                keep: glsl`(${negative} && ${positive}) ||
                    (${negative} && ${curvature.negative}) || (${positive} && ${curvature.positive})`,
            }),
        ],
        lights: [
            sphereLight({
                name: 'key',
                at: [0, -0.5, 6.5],
                radius: 2.6,
                power: 3.4,
                color: [1, 0.92, 0.8],
            }),
            sphereLight({
                name: 'rim',
                at: [-5, 0, 2.5],
                radius: 2,
                power: 4,
                color: [0.66, 0.84, 1],
            }),
            sphereLight({
                name: 'fill',
                at: [5, -1, 3],
                radius: 2.4,
                power: 2.5,
            }),
        ],
        sky: {type: 'gradient', top: [0.23, 0.29, 0.4], bottom: [0.035, 0.045, 0.08]},
        march: {epsilon: 0.000045, normalEpsilon: 0.00008, maxSteps: 800},
    });
}
