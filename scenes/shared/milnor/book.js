import {scene, solid, surface, lib, knob, glsl} from '../../../js/scenegen/index.js';
import {milnor, metal, metals, gloss, portraitStudio} from '../../../js/presets/index.js';

// The trefoil is the common edge of every page of z² + w³.
export function trefoilBook({fullPage = false} = {}){
    const book = milnor(2, 3);
    const radius = knob('bindingRadius', {
        label: 'Gold binding',
        min: 0.025,
        max: 0.18,
        step: 0.005,
        value: 0.07,
    });
    const count = knob('pageCount', {
        label: 'Pages',
        type: 'int',
        min: 1,
        max: 64,
        value: fullPage ? 18 : 36,
    });
    const selected = fullPage && knob('fullPageNumber', {
        label: 'Full page',
        type: 'int',
        min: 1,
        max: 64,
        value: 1,
    });
    // Keep the selector cyclic when the number of leaves changes.
    const index = fullPage && glsl`((${selected} - 1) % ${count})`;
    const phase = fullPage ? 0.5 : knob('firstPage', {
        label: 'First page (turns)',
        max: 1,
        step: 0.001,
        value: 0.5,
    });
    const reach = knob('pageReach', {
        label: 'Page extent',
        min: 0.015,
        max: 1,
        step: 0.005,
        value: 0.445,
    });

    // Neighbouring leaves differ by a single step around the phase circle.
    const paper = page => gloss({
        diffuse: glsl`mix(
            vec3(0.009, 0.148, 0.212),
            vec3(0.94, 0.81, 0.58),
            0.5 + 0.5*cos(2.0*PI*float(${page})/float(${count})))`,
        gloss: 0.065,
        roughness: 0.32,
    });
    const edge = glsl`length(milnor_value(q, 2, 3)) > ${reach} - 0.005`;
    const paint = paper(glsl`pageData`).where(
        fullPage ? glsl`pageData != ${index} && ${edge}` : edge,
        metal({specular: metals.gold, gloss: 0.64, roughness: 0.28}),
    );

    // The single-ray extension has its own pageData = 0. Use the
    // selected index for both its phase and its colour.
    const finish = fullPage && paper(index);
    const extension = fullPage ? [
        surface('fullPage', {
            shape: book.pages({count: 1, phase: glsl`0.5 + float(${index})/float(${count})`}),
            clip: lib.ball({radius: 3.25}).subtract(book.binding({radius: reach})),
            front: finish,
            back: finish,
        }),
    ] : [];

    return scene({
        objects: [
            solid('trefoil', {
                shape: book.binding({radius}),
                material: metal({specular: metals.gold, gloss: 0.74, roughness: 0.2}),
            }),
            surface('leaves', {
                shape: book.pages({count, phase}),
                // Reach selects |F| <= reach. The ball keeps the view finite
                // when one of the rays passes through F(north pole) = 1.
                clip: book.binding({radius: reach}).intersect(lib.ball({radius: 3.25})),
                front: paint,
                back: paint,
            }),
            ...extension,
        ],
        environment: portraitStudio({size: 2.45, color: [0.026, 0.031, 0.04], key: 8, rim: 16}),
        march: {epsilon: 0.000035, maxSteps: 980},
    });
}
