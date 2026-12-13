// The same circular tube on three curves with different winding numbers.
import {scene, solid, lib} from '../../../js/scenegen/index.js';
import {sphereLight, metal, metals, gloss} from '../../../js/presets/index.js';

function knot(name, x, turns, twists, tubeRadius, yaw, material){
    const shape = lib.torusKnot({
        ringRadius: 0.62, orbitRadius: 0.29, turns, twists, tubeRadius,
    });
    return solid(name, {
        at: [x, 0, 0],
        shape: shape.rotate([0, 1, 0], -yaw).rotate([1, 0, 0], 64),
        material,
    });
}

export default scene({
    objects: [
        knot('porcelain', -2.35, 2, 3, 0.13, 24,
            gloss({diffuse: [0.73, 0.64, 0.51], gloss: 0.09, roughness: 0.05})),
        knot('turquoise', 0, 3, 4, 0.094, 29,
            gloss({diffuse: [0.046, 0.325, 0.40], gloss: 0.14, roughness: 0.058})),
        knot('gold', 2.35, 5, 8, 0.058, 30,
            metal({specular: metals.gold, roughness: 0.24, gloss: 0.85})),
    ],

    sky: {type: 'gradient', top: [0.162, 0.201, 0.26], bottom: [0.046, 0.054, 0.076]},
    lights: [
        sphereLight({name: 'key', at: [-3.4, 6, 4.8], radius: 3.8, power: 4.6, color: [1, 0.93, 0.80]}),
        sphereLight({name: 'rim', at: [3.3, 5.6, -4.7], radius: 3.2, power: 7.7, color: [0.68, 0.83, 1]}),
        sphereLight({name: 'fill', at: [3, -4, 4], radius: 2.4, power: 1.35, color: [0.72, 0.89, 1]}),
        sphereLight({name: 'side', at: [-7, 0.15, -1.8], radius: 1.4, power: 4, color: [1, 0.82, 0.54]}),
    ],
    march: {epsilon: 0.00010},
});
