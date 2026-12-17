import {scene, solid, shapes, knob} from '../../../js/scenegen/index.js';
import {room, sphereLight, glass, metal} from '../../../js/presets/index.js';
import dataTypes from './dataTypes.glsl?raw';
import planeData from './scene2d.glsl?raw';
import diagramSource from './blowUpDiagram.glsl?raw';

// The plane picture behind the 27 lines. A smooth cubic surface is P^2 blown
// up at six points. Here they are checkers on a glass plate, with the 15 lines
// through pairs of them and the 6 conics through five of the six. Together
// with the 6 exceptional curves of the blow-up, these become the 27 lines.

const curveRadius = knob('curveRadius', {
    label: 'Line / Conic Radius',
    min: 0.005,
    max: 0.06,
    step: 0.001,
    value: 0.025,
});
const checkerRadius = knob('checkerRadius', {
    label: 'Checker Radius',
    min: 0.03,
    max: 0.2,
    step: 0.005,
    value: 0.08,
});

// The shape source, with the data it reads placed before it.
const {blowUpDiagram} = shapes([dataTypes, planeData, diagramSource].join('\n'));

export default scene({
    objects: [
        solid('diagram', {
            shape: blowUpDiagram({checkerRadius, curveRadius}),
            materials: {
                plate: glass({absorb: [0.5, 0.3, 0.1], ior: 1.5}),
                checkers: metal({specular: [0.9, 0.25, 0.2], gloss: 0.8, roughness: 0.01}),
                lines: metal({specular: [0.55, 0.55, 0.55], gloss: 0.8, roughness: 0.01}),
                conics: metal({specular: [0.2, 0.45, 0.9], gloss: 0.8, roughness: 0.01}),
            },
        }),
    ],
    lights: [
        sphereLight({name: 'key', at: [-12, 8, 2], radius: 1.5, color: [1, 1, 1], power: 60}),
    ],
    environment: room({
        center: [-5.75, 5.75, -3],
        half: [14.25, 8.25, 17],
        knobs: {roomLight: {value: 0.5}},
    }),
});
