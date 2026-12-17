import {scene, solid, lib, glsl, knob} from '../../../js/scenegen/index.js';
import {room, sphereLight, subsurface, glass} from '../../../js/presets/index.js';

// The ring-shaped decanter under a clear lacquer. The lacquer is a layer of
// glass: a thin colored wall nested inside a thicker clear one.

const sssScatter = knob('sssScatter', {
    label: 'Scatter',
    min: 0,
    max: 1,
    step: 0.01,
    value: 0.135424,
});

// The two walls share everything but their thickness.
const bottle = thickness => lib.bottleTorus({
    outer: 2,
    inner: 1.2,
    height: 2.5,
    base: 0.3,
    flare: 6,
    smoothing: 2.75,
    thickness,
});

export default scene({
    objects: [
        // A nested object is listed before the one that contains it.
        solid('donut', {
            at: [0, 1, 0],
            shape: bottle(0.08),
            nestedIn: 'lacquer',
            material: subsurface({
                absorb: glsl`0.3*vec3(0.3, 0.05, 0.2)`,
                ior: 1.6,
                meanFreePath: glsl`0.02`,
                scatter: sssScatter,
                roughness: 0,
            }),
        }),
        solid('lacquer', {
            at: [0, 1, 0],
            shape: bottle(0.3),
            material: glass({absorb: [0, 0, 0], ior: 1.4, gloss: 0.05}),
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
