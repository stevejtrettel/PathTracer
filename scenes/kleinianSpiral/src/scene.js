// The spiral lattice, clipped to a block. Switch off the outer inversion
// to see the periodic pattern in its own coordinates.
import {scene, solid, lib, glsl, knob} from '../../../js/scenegen/index.js';
import {sphereLight, kleinianSpiralBox, gloss} from '../../../js/presets/index.js';


const invert = knob('invert', {label: 'Invert view', type: 'bool', value: true});
const invRadius = knob('invRadius', {label: 'Inversion Radius', min: 0.1, max: 3.0, step: 0.01, value: 0.8});
const invCenter = knob('invCenter', {type: 'vec2', label: 'Inversion Centre (x, y)',
                                     min: -2.0, max: 3.0, step: 0.01, value: [0.0, 0.96]});
const detail    = knob('detail',    {type: 'int', label: 'Iterations', min: 6, max: 60, step: 1, value: 60});
const fudge     = knob('fudge',     {label: 'Step fraction',         min: 0.05, max: 1.0, step: 0.01, value: 0.24});


export default scene({

    march: {epsilon: 0.00005, maxDist: 20},

    objects: [

        solid('spiral', {
            at:    [0.0, 1.2, 0.0],
            shape: kleinianSpiralBox({
                kleinR:          1.965295,
                kleinI:          0.0182628,
                iterations:      detail,
                offset:          [0.0, 0.0, 0.0],
                inversionCenter: glsl`vec3(${invCenter}, 0.0)`,
                inversionRadius: glsl`${invert} ? ${invRadius} : 0.0`,
                fudge:           fudge,
            }).intersect(lib.box({halfSize: [0.8, 0.7, 0.8]}).translate([0.6, 0.8, -0.7])),
            material: gloss({diffuse: [0.62, 0.58, 0.52], gloss: 0.15, roughness: 0.0625}),
        }),
    ],

    lights: [
        sphereLight({name: 'key', at: [-3, 5, 2], radius: 1.5, power: 30, color: [1, 0.81, 0.55]}),
    ],

    sky: {type: 'gradient', top: [0.26, 0.33, 0.43], bottom: [0.015, 0.026, 0.045]},
});
