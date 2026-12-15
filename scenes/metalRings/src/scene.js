import {scene, solid, lib, knob} from '../../../js/scenegen/index.js';
import {metal, metals, studio} from '../../../js/presets/index.js';

const roughness = knob('metalRoughness', {
    label: 'Metal roughness',
    min: 0.02,
    max: 0.6,
    value: 0.11,
});

// Specular color determines how much red, green and blue a metal reflects.
function ring(name, x, specular) {
    return solid(name, {
        at: [x, 0.8, 0],
        shape: lib.torus({ringRadius: 0.55, tubeRadius: 0.25}),
        material: metal({specular, roughness}),
    });
}

export default scene({
    objects: [
        ring('copper', -1.8, metals.copper),
        ring('silver', 0, metals.silver),
        ring('gold', 1.8, metals.gold),
    ],
    environment: studio(),
});
