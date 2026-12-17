import {scene, solid, shapes, knob, glsl} from '../../../js/scenegen/index.js';
import {metal, glass, grid} from '../../../js/presets/index.js';
import {glassStudio} from '../../shared/studios/glassStudio.js';
import source from './sine.glsl?raw';

const {sineGlass} = shapes(source);
const rise = knob('rise', {label: 'Rise per radian', min: 0.11, max: 0.32, value: 0.294, step: 0.001});
const line = knob('inlay', {label: 'Grid width', min: 0, max: 0.06, value: 0.011, step: 0.001});
const cells = knob('cells', {label: 'Intervals per π', type: 'int', min: 3, max: 14, value: 7});
const gold = metal({specular: [0.99, 0.7, 0.34], gloss: 0.7, roughness: 0.16});
// The grid is symmetric in v, so the two signs of Im w need no special case.
const tile = glsl`sineCoord(q, ${rise})*(float(${cells})/PI)`;

export default scene({
    objects: [
        solid('arcsine', {
            shape: sineGlass({rise, width: 0.026}),
            rotate: {axis: [0.97359, -0.18044, 0.13985], angle: 21.211},
            bound: glsl`length(q)-3.2`,
            materials: {
                rim: gold,
                sheet: glass({ior: 1.42, tint: [0.03, 0.52, 0.49], depth: 0.22})
                    .where(grid(tile, {width: line}), gold),
            },
        }),
    ],
    environment: glassStudio({glow: [0.42, 0.20, 0.073], center: [2.3, -1.7]}),
    march: {epsilon: 0.000045, maxSteps: 740},
});
