// Lift nine points on a latitude circle to nine linked Hopf fibers.
import {scene, solid, lib, knob} from '../../../js/scenegen/index.js';
import {sphereLight, gloss, metal, metals} from '../../../js/presets/index.js';

const radius = knob('radius', {
    label: 'Radius in S³ (radians)', min: 0.015, max: 0.14, step: 0.005, value: 0.09,
});

const ivory = gloss({diffuse: [0.82, 0.72, 0.55], gloss: 0.14, roughness: 0.08});
const blue = gloss({diffuse: [0.025, 0.27, 0.35], gloss: 0.21, roughness: 0.075});
const gold = metal({specular: metals.gold, roughness: 0.23, gloss: 0.8});

const fibers = [];
for(let i = 0; i < 9; i++){
    const a = 2*Math.PI*i/9;
    const point = [Math.sqrt(0.75)*Math.cos(a), 0.5, Math.sqrt(0.75)*Math.sin(a)];
    const fiber = lib.hopfFiber({point, radius});
    fibers.push(solid('fiber' + i, {
        shape: fiber.scale(0.52).rotate([1, 0, 0], 49),
        material: [ivory, gold, blue][i % 3],
    }));
}

export default scene({
    objects: fibers,
    sky: {type: 'gradient', top: [0.12, 0.17, 0.22], bottom: [0.025, 0.032, 0.056]},
    lights: [
        sphereLight({name: 'key', at: [-4, 5, 4], radius: 3, power: 6, color: [1, 0.92, 0.81]}),
        sphereLight({name: 'rim', at: [4, 5, -4], radius: 2.6, power: 9, color: [0.7, 0.86, 1]}),
        sphereLight({name: 'fill', at: [3, -4, 4], radius: 2.2, power: 1.7}),
    ],
    march: {epsilon: 0.0001},
});
