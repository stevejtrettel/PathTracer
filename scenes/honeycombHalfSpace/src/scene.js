// The plane z = 0 is the ideal boundary. The first two coordinates
// run along the floor. Everything gets smaller as it approaches z = 0.
import {scene, solid, honeycomb, glsl, choose, knob} from '../../../js/scenegen/index.js';
import {polyhedron, gloss, metal, sphereLight} from '../../../js/presets/index.js';

const cut = knob('cut', {label: 'Lowest height', min: 0.012, max: 0.18, step: 0.002, value: 0.065});
const space = honeycomb([4, 4, 5], {model: 'halfSpace', cut});
const width = knob('inlayWidth', {label: 'Floor inlay', max: 0.08, step: 0.001, value: 0.016});
const bead = polyhedron('dodecahedron', {size: 0.50});

export default scene({
    objects: [
        solid('lines', {
            shape: space.skeleton({edges: 0.052}),
            material: metal({specular: [0.94, 0.61, 0.23], roughness: 0.2, gloss: 0.8}),
        }),
        solid('beads', {
            shape: space.repeat(bead, {at: 'face'}),
            material: gloss({diffuse: [0.035, 0.39, 0.43], gloss: 0.18, roughness: 0.09}),
        }),
        solid('floor', {
            shape: space.floor(),
            material: choose(
                [glsl`tileData.x >= 0.0 && tileData.z < ${width}`,
                    metal({specular: [0.94, 0.61, 0.23], roughness: 0.25, gloss: 0.8})],
                gloss({diffuse: [0.022, 0.034, 0.055], gloss: 0.025, roughness: 0.28}),
            ),
        }),
    ],
    lights: [
        sphereLight({name: 'sun', at: [-3, -1, 6], radius: 2.5, power: 5, color: [1, 0.84, 0.66]}),
    ],
    sky: {type: 'gradient', top: [0.74, 0.81, 0.95], bottom: [0.45, 0.38, 0.29]},
    march: {epsilon: 0.00007, maxSteps: 380},
});
