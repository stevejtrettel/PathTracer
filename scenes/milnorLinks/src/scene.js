// The same phase lines on the Hopf link, trefoil and (2,4) link.
import {scene, solid, knob, glsl} from '../../../js/scenegen/index.js';
import {milnor, isolines, metal, metals, gloss, sphereLight} from '../../../js/presets/index.js';

const radius = knob('linkRadius', {
    label: 'Tube level',
    min: 0.05,
    max: 0.36,
    step: 0.005,
    value: 0.24,
});
const count = knob('phaseCount', {
    label: 'Phase lines',
    type: 'int',
    min: 1,
    max: 12,
    value: 5,
});
const phase = knob('phaseShift', {
    label: 'Phase (turns)',
    max: 1,
    step: 0.005,
    value: 0,
});

const bands = isolines(glsl`float(${count})*(cArg(valueData)/(2.0*PI) - ${phase})`, {width: 0.075});
const gold = metal({specular: metals.gold, gloss: 0.7, roughness: 0.18});

function link(name, x, n, diffuse){
    return solid(name, {
        at: [x, 0, 0],
        shape: milnor(2, n).binding({radius}).scale(0.36),
        // |F| <= 0.36 implies 2|z|² - 1 <= 0.36 since n >= 2.
        // Thus |z| <= sqrt(0.68), giving projected radius < 1.18 after scaling.
        bound: glsl`length(q) - 1.18`,
        material: gloss({diffuse, gloss: 0.1, roughness: 0.11}).where(bands, gold),
    });
}

export default scene({
    objects: [
        link('hopf', -2.35, 2, [0.013, 0.29, 0.34]),
        link('trefoil', 0, 3, [0.54, 0.04, 0.06]),
        link('double', 2.35, 4, [0.052, 0.10, 0.45]),
    ],
    sky: {type: 'gradient', top: [0.22, 0.32, 0.38], bottom: [0.012, 0.022, 0.046]},
    lights: [
        sphereLight({name: 'key', at: [-3, 5, 4], radius: 2.8, power: 5, color: [1, 0.93, 0.84]}),
        sphereLight({name: 'rim', at: [2, 4, -3], radius: 2, power: 9, color: [0.7, 0.84, 1]}),
        sphereLight({name: 'fill', at: [4, -4, 3], radius: 2, power: 3}),
    ],
    march: {epsilon: 0.000045, maxSteps: 520},
});
