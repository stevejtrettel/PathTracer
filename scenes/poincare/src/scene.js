import {scene, solid, lib, glsl, knob} from '../../../js/scenegen/index.js';
import {sphereLight, gloss, metal} from '../../../js/presets/index.js';

// Hyperbolic translations preserve tube thickness in H³, while the
// Euclidean image gets finer towards the boundary of the unit ball.
const shift = knob('shift', {
    label: 'Move in the ball',
    min: -0.52,
    max: 0.52,
    value: 0,
});
const depth = knob('depth', {
    label: 'Horoball depth',
    min: 0.35,
    max: 3.5,
    value: 1.95,
});
const tubeRadius = knob('tubeRadius', {
    label: 'Hyperbolic radius',
    min: 0.02,
    max: 0.2,
    value: 0.095,
});

const octahedron = lib.idealOctahedron({
    center: glsl`vec3(${shift}, 0.0, 0.0)`,
    tubeRadius, depth, cutRadius: 0.98,
});

const jade = gloss({diffuse: [0.03, 0.38, 0.36], gloss: 0.13, roughness: 0.1});
const gold = metal({specular: [0.94, 0.61, 0.23], roughness: 0.22, gloss: 0.78});

export default scene({
    objects: [
        solid('octahedron', {
            shape: octahedron.rotate([0, 1, 0], 38).rotate([1, 0, 0], 28),
            material: gold.where(glsl`partData == OCT_HOROBALL`, jade),
        }),
    ],
    sky: {type: 'gradient', top: [0.162, 0.201, 0.26], bottom: [0.046, 0.054, 0.076]},
    lights: [
        sphereLight({
            name: 'key',
            at: [-3.4, 6, 4.8],
            radius: 3.8,
            power: 4.6,
            color: [1, 0.93, 0.80],
        }),
        sphereLight({
            name: 'rim',
            at: [3.3, 5.6, -4.7],
            radius: 3.2,
            power: 7.7,
            color: [0.68, 0.83, 1],
        }),
        sphereLight({
            name: 'fill',
            at: [3, -4, 4],
            radius: 2.4,
            power: 1.35,
            color: [0.72, 0.89, 1],
        }),
        sphereLight({
            name: 'side',
            at: [-7, 0.15, -1.8],
            radius: 1.4,
            power: 4,
            color: [1, 0.82, 0.54],
        }),
    ],
    march: {epsilon: 0.00008},
});
