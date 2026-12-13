import {scene, solid, lib, knob, choose, glsl} from '../../../js/scenegen/index.js';
import {sphereLight, gloss, metal} from '../../../js/presets/index.js';

const wire = knob('wire', {label: 'Wire radius', min: 0, max: 0.18, step: 0.001, value: 0.035});
const bead = knob('bead', {label: 'Vertex radius', min: 0, max: 0.45, step: 0.005, value: 0.13});
const shift = knob('shift', {label: 'Grid shift', min: -1, max: 1, step: 0.01, value: 0});

const gold = metal({specular: [0.98, 0.62, 0.22], gloss: 0.68, roughness: 0.16});
const jade = gloss({diffuse: [0.025, 0.36, 0.34], gloss: 0.21, roughness: 0.09});

export default scene({
    objects: [
        solid('grid', {
            shape: lib.lattice({spacing: [2, 2, 2], wire, bead})
                .translate([shift, 0, 0])
                .invert(),
            material: choose([glsl`partData == LATTICE_VERTEX`, jade], gold),
        }),
    ],
    sky: {type: 'gradient', top: [0.19, 0.25, 0.34], bottom: [0.012, 0.022, 0.045]},
    lights: [
        sphereLight({name: 'key', at: [-3, 4, 3], radius: 2, power: 8, color: [1, 0.92, 0.78]}),
        sphereLight({name: 'rim', at: [3, 1, -3], radius: 1.8, power: 9, color: [0.65, 0.86, 1]}),
        sphereLight({name: 'fill', at: [1, -4, 2], radius: 1.5, power: 3}),
    ],
    march: {epsilon: 0.00004},
});
