import {solid, knob, lib, glsl} from '../../../js/scenegen/index.js';
import {
    apollonianPacking, gloss, metal, metals, sphereLight,
} from '../../../js/presets/index.js';

// Lift the circles out of a dark bed. The original integer bends
// determine the material before we allow for the cut between pieces.
export const bends = [-6, 11, 14, 15];
export const stock = knob('stock', {
    label: 'Tile thickness',
    min: 0.04,
    max: 0.23,
    value: 0.11,
});
export const lift = knob('tileLift', {
    label: 'Small tile lift',
    min: 0,
    max: 0.09,
    step: 0.001,
    value: 0.035,
});
export const kerf = knob('kerf', {
    label: 'Gap',
    min: 0.003,
    max: 0.065,
    value: 0.044,
});
const rule = knob('arithmetic', {
    label: 'Bend rule',
    type: 'int',
    min: 0,
    max: 2,
    value: 0,
    choices: ['GCD with 6', 'Modulo 5', 'Prime brass'],
});
const stone = (label, value, key = label) => {
    const dye = knob(key, {
        group: 'Materials',
        type: 'color',
        label,
        value,
    });
    return gloss({
        diffuse: glsl`mineral(q, tileData, ${dye})`,
        gloss: 0.075,
        roughness: 0.23,
    });
};
const brass = metal({specular: metals.brass, gloss: 0.66, roughness: 0.24});
const slate = gloss({diffuse: [0.009, 0.013, 0.019], gloss: 0.026, roughness: 0.4});
const kind = glsl`tileClass(tileData.curvature, ${rule})`;

export function tileFinish(colors){
    // Declare the color controls in palette order before layering the masks.
    const [one, two, three, extra] = colors.map(([label, value, key]) => stone(label, value, key));
    return extra
        .where(glsl`${kind} == 3`, brass)
        .where(glsl`${kind} == 2`, three)
        .where(glsl`${kind} == 1`, two)
        .where(glsl`${kind} == 0`, one)
        .where(glsl`q.z < 0.30*tileHeight(tileData.radius, ${stock}, ${lift})`, brass);
}

const original = tileFinish([
    ['Malachite', [0.008, 0.19, 0.14]],
    ['Jasper', [0.55, 0.084, 0.037]],
    ['Travertine', [0.83, 0.71, 0.52]],
    ['Lapis', [0.012, 0.045, 0.18]],
]);
const table = knob('tableFinish', {
    type: 'int',
    label: 'Table',
    choices: ['Slate', 'Walnut'],
    value: 0,
});

export function inlay(tray, name, steps, at, angle, seed = bends, finish = original){
    const paint = finish
        .where(glsl`q.z < 0.0001`, slate)
        .where(glsl`length(q.xy) > 1.004`, brass);
    const shape = apollonianPacking(seed, {
        steps,
        geometry: circles => tray({...circles, stock, kerf, lift}),
    });
    return solid(name, {
        at,
        shape,
        rotate: {axis: [0, 0, 1], angle},
        material: paint,
    });
}

export const tabletop = solid('table', {
    at: [0, 0, -0.084],
    shape: lib.halfSpace({normal: [0, 0, 1]}),
    material: gloss({diffuse: glsl`walnut(q.xy)`, gloss: 0.014, roughness: 0.33})
        .where(
            glsl`${table} == 0`,
            gloss({diffuse: glsl`honedSlate(q.xy)`, gloss: 0.018, roughness: 0.52}),
        ),
});

export const studio = {
    lights: [
        sphereLight({
            name: 'key',
            at: [-3, 0.8, 3.6],
            radius: 1.65,
            power: 4.2,
            color: [1, 0.88, 0.73],
        }),
        sphereLight({
            name: 'rim',
            at: [2.3, 3, 1.5],
            radius: 0.72,
            power: 3.4,
            color: [1, 0.79, 0.57],
        }),
        sphereLight({
            name: 'fill',
            at: [2, -3, 1.7],
            radius: 1.5,
            power: 1.7,
            color: [0.78, 0.87, 1],
        }),
    ],
    sky: {type: 'gradient', top: [0.52, 0.63, 0.79], bottom: [0.18, 0.14, 0.12]},
    march: {epsilon: 0.000025, normalEpsilon: 0.00005, maxSteps: 600},
};
