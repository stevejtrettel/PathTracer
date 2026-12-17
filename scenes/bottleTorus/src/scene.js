import {scene, solid, lib, glsl, knob} from '../../../js/scenegen/index.js';
import {room, sphereLight, subsurface} from '../../../js/presets/index.js';

// A ring-shaped decanter in densely scattering glass. The short mean free
// path gives the wall a porcelain-like translucency.

const sssScatter = knob('sssScatter', {
    label: 'Scatter',
    min: 0,
    max: 1,
    step: 0.01,
    value: 0.135424,
});

export default scene({
    objects: [
        solid('donut', {
            at: [0, 1, 0],
            shape: lib.bottleTorus({
                outer: 2,
                inner: 1.2,
                height: 2.5,
                base: 0.3,
                flare: 6,
                smoothing: 2.75,
                thickness: 0.08,
            }),
            // The glass absorbs these colors, so it shows their complement.
            material: subsurface({
                absorb: glsl`0.3*vec3(0.3, 0.05, 0.2)`,
                ior: 1.6,
                meanFreePath: glsl`0.02`,
                scatter: sssScatter,
                roughness: 0,
            }),
        }),
    ],
    lights: [
        sphereLight({at: [-12, 8, 2], radius: 1.5, color: [1, 1, 1], power: 60}),
    ],
    environment: room({
        center: [-5.75, 5.75, -5],
        half: [14.25, 8.25, 15],
        knobs: {roomLight: {value: 0.1}},
    }),
    march: {interior: 'march'},
});
