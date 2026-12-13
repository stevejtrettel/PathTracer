import {scene, solid, shapes, knob} from '../../../js/scenegen/index.js';
import {room, sphereLight, glass} from '../../../js/presets/index.js';
import source from './gasket.glsl?raw';

const {gasket} = shapes(source);

// Larger offsets fill the ball almost completely. Keep the shift near 0.5.
const foldOffset = knob('foldOffset', {label: 'Fold Offset', min: 0.4, max: 0.6, step: 0.001, value: 0.5});

export default scene({

    objects: [

        solid('gasket', {
            at:       [0.0, 1.8, 0.0],
            shape:    gasket({foldOffset}),
            //the legacy's glass: a green-cyan absorbing dielectric
            material: glass({absorb: [1.0, 0.415, 0.685], ior: 1.2, transmit: 0.8}),
        }),
    ],

    lights: [
        sphereLight({name: 'key', at: [-8.0, 9.0, 5.0], radius: 2.0, power: 260}),
    ],

    environment: room({center: [0.0, 5.75, -5.0], half: [20.0, 8.25, 15.0],
          knobs: {roomLight: {value: 0.5}}}),
});
