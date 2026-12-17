import {surface, lib, glsl} from '../../../js/scenegen/index.js';
import {gloss, metal, metals, sphereLight} from '../../../js/presets/index.js';

export const gold = metal({specular: metals.gold, gloss: 0.69, roughness: 0.19});
export const enamel = diffuse => gloss({diffuse, gloss: 0.095, roughness: 0.14});

// The gold rim marks the spherical cut, which is independent of the equation.
export function traceSurface(name, shape, radius, front, back, rotate = null){
    const trim = face => face.where(glsl`length(q) > ${radius} - 0.095`, gold);
    return surface(name, {
        shape,
        rotate,
        clip: lib.ball({radius}),
        front: trim(front),
        back: trim(back),
    });
}

// Shared studio for trace coordinates. One world unit per trace unit.
export function studio(){
    return {
        lights: [
            sphereLight({
                name: 'key',
                at: [-6, 9, 7],
                radius: 4,
                power: 5.6,
                color: [1, 0.9, 0.78],
            }),
            sphereLight({
                name: 'rim',
                at: [4, 12.5, -5],
                radius: 2.6,
                power: 14,
                color: [0.65, 0.85, 1],
            }),
            sphereLight({
                name: 'fill',
                at: [6, -8, 6],
                radius: 3.4,
                power: 3.2,
                color: [0.84, 0.92, 1],
            }),
        ],
        sky: {type: 'gradient', top: [0.175, 0.26, 0.34], bottom: [0.015, 0.026, 0.05]},
        march: {epsilon: 0.00008, maxSteps: 520},
    };
}
