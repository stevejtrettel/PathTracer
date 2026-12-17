import {scene, solid, shapes, glsl, knob} from '../../../js/scenegen/index.js';
import {room, sphereLight, glass, metal} from '../../../js/presets/index.js';
import dataTypes from './dataTypes.glsl?raw';
import surfaceData from './scene3d.glsl?raw';
import planeData from './scene2d.glsl?raw';
import pieceSource from './cubicPiece.glsl?raw';

// A cubic surface beside its blow-up diagram. A smooth cubic surface is P^2
// blown up at six points. The plate shows those points, the 15 lines through
// pairs of them and the 6 conics through five, which become the 27 lines.
// The data is the same as in the cubicSurface and cubicPlane scenes.

// The surface turns with this knob and the diagram stays put.
const rotation = knob('rotation', {
    label: 'Rotation',
    min: 0,
    max: 1,
    step: 0.01,
    value: 0.73,
});

// The shape source, with the data it reads placed before it.
const {cubicFigure, blowUpDiagram} = shapes(
    [dataTypes, surfaceData, planeData, pieceSource].join('\n'),
);

// Both objects use these metals, so each class of line matches the curves it comes from.
const greyMetal = metal({specular: [0.4, 0.4, 0.4], gloss: 0.3, roughness: 0.16});
const blueMetal = metal({specular: [0.1, 0.2, 0.7], gloss: 0.3, roughness: 0.16});
const redMetal = metal({specular: [0.7, 0.1, 0.1], gloss: 0.3, roughness: 0.16});
const darkMetal = metal({specular: [0.1, 0.1, 0.1], gloss: 0.3, roughness: 0.16});

export default scene({
    objects: [
        // One full turn over the range of the knob.
        solid('cubic', {
            at: [3.5, 0, 0],
            rotate: {axis: [0, 1, 0], angle: glsl`360.0*${rotation}`},
            shape: cubicFigure(),
            materials: {
                surface: glass({absorb: [0.6, 0.1, 0.4], ior: 1.5}),
                pairs: greyMetal,
                conics: blueMetal,
                exceptional: redMetal,
                ring: darkMetal,
            },
        }),
        solid('diagram', {
            at: [-1, -2.4, 0],
            shape: blowUpDiagram(),
            materials: {
                plate: glass({absorb: [0.3, 0.05, 0.2], ior: 1.5}),
                checkers: redMetal,
                lines: greyMetal,
                conics: blueMetal,
            },
        }),
    ],
    lights: [
        sphereLight({name: 'key', at: [-12, 8, 2], radius: 1.5, color: [1, 1, 1], power: 60}),
    ],
    environment: room({
        center: [0, 5.75, -5],
        half: [20, 8.25, 15],
        knobs: {roomLight: {value: 0.5}},
    }),
});
