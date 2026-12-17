// A loose round brilliant on the same walnut as goldBand.
import {scene, solid, shapes, lib, knob} from '../../../js/scenegen/index.js';
import {glass, walnut, quadLight, sphereLight} from '../../../js/presets/index.js';
import source from './diamond.glsl?raw';

const {brilliant} = shapes(source);

// Lay one pavilion main flat on the wood. Its plane is 0.865*z - y = 0.885.
const tilt = Math.atan(0.865);
const height = 0.885*Math.cos(tilt) + 0.0002;

const power = knob('sparkle', {
    label: 'Pin light',
    min: 0,
    max: 100,
    step: 1,
    value: 32,
});

export default scene({
    objects: [
        solid('diamond', {
            at: [0, height, 0],
            rotate: {axis: [1, 0, 0], angle: tilt*180/Math.PI},
            shape: brilliant(),
            material: glass({ior: 2.42, absorb: [0, 0, 0], roughness: 0}),
        }),
        solid('table', {
            shape: lib.halfSpace({normal: [0, 1, 0]}),
            material: walnut({
                scale: 0.92,
                figure: 0.56,
                ringsPerUnit: 14,
                pigment: [0.62, 0.72, 0.83],
                gloss: 0.055,
                roughness: 0.32,
            }),
        }),
    ],
    lights: [
        quadLight({name: 'key', at: [-1, 4, -1], u: [0.8, 0, 0], v: [0, 0, 1.35], power: 3}),
        quadLight({name: 'glint', at: [-2, 3, 1], u: [0.065, 0, 0], v: [0, 0, 1.35], power: 5}),
        quadLight({name: 'strip', at: [3, 1.4, -1.8], u: [0, 1.35, 0], v: [0, 0, 0.14], power: 5}),
        quadLight({name: 'rim', at: [1, 2, -3], u: [1.7, 0, 0], v: [0, 0.16, 0], power: 7}),
        sphereLight({name: 'pin', at: [-2.4, 1.7, 2.6], radius: 0.18, power}),
    ],
    sky: {type: 'gradient', top: [0.30, 0.36, 0.43], bottom: [0.012, 0.01, 0.008]},
    march: {epsilon: 0.00004},
});
