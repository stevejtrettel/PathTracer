import {scene, solid, lib, trace, shapes, glsl, knob} from '../../../js/scenegen/index.js';
import {sphereLight, glass, metal, matte, light} from '../../../js/presets/index.js';
import dataTypes from './dataTypes.glsl?raw';
import surfaceData from './scene3d.glsl?raw';
import planeData from './scene2d.glsl?raw';
import pieceSource from './cubicPiece.glsl?raw';

// The cubic surface and its blow-up diagram, staged as a gallery piece. The
// surface, with its 27 lines, rests on a glass pedestal. The diagram of six
// points, 15 lines and 6 conics stands upright on a plinth beside it. This
// surface and diagram are the piece's own, not those of the cubic scene.

const rotation = knob('rotation', {
    label: 'Rotation',
    min: 0,
    max: 1,
    value: 0.791,
});
// How far light travels in each piece of glass before it shows the full tint.
const pedestalDepth = knob('pedestalDepth', {
    label: 'Pedestal Glass Depth',
    min: 0.5,
    max: 12,
    step: 0.1,
    value: 4,
});
const ringDepth = knob('ringDepth', {
    label: 'Border Glass Depth',
    min: 0.02,
    max: 4,
    step: 0.02,
    value: 0.3,
});

const {cubicFigure, blowUpDiagram} = shapes(
    [dataTypes, surfaceData, planeData, pieceSource].join('\n'),
);

// Both objects use these metals, so each class of line matches the curves it comes from.
const greyMetal = metal({specular: [0.75, 0.75, 0.8], gloss: 0.85, roughness: 0.08});
const goldMetal = metal({specular: [0.9, 0.65, 0.15], gloss: 0.85, roughness: 0.08});
const redMetal = metal({specular: [0.55, 0.12, 0.1], gloss: 0.85, roughness: 0.08});

// One tint for all the glass. Each piece names the depth at which it shows
// that tint, so the thick pedestal is no darker than the thin panel.
const tint = [0.74, 0.95, 0.82];
const artGlass = glass({tint, depth: 1});

// The diagram and its plinth are turned toward the camera by the same angle.
const panelYaw = 0.5*180/Math.PI;

// The floor is at y = -3. The front wall, behind the camera, is a white card
// that bounces the ceiling's light back into the glass.
const bounds = {at: [0, 5.5, -5], halfSize: [20, 8.5, 15]};

export default scene({
    objects: [
        // One full turn over the range of the knob.
        solid('cubic', {
            at: [4.5, 3, 0],
            scale: 1.5,
            rotate: {axis: [0, 1, 0], angle: glsl`360.0*${rotation}`},
            shape: cubicFigure(),
            materials: {
                surface: artGlass,
                pairs: greyMetal,
                conics: goldMetal,
                exceptional: redMetal,
                // The border shares the surface's index, so the two join without a seam.
                ring: glass({tint, depth: ringDepth}),
            },
        }),
        solid('pedestal', {
            at: [4.5, -2.25, 0],
            shape: lib.box({halfSize: [2, 0.75, 2]}).round(0.05),
            material: glass({tint, depth: pedestalDepth}),
        }),
        solid('plinth', {
            at: [-5.5, -2.6, 0],
            rotate: {axis: [0, 1, 0], angle: panelYaw},
            shape: lib.box({halfSize: [1.5, 0.4, 0.4]}).round(0.05),
            material: artGlass,
        }),
        solid('diagram', {
            at: [-5.5, -0.39, 0],
            rotate: {axis: [0, 1, 0], angle: panelYaw},
            shape: blowUpDiagram(),
            materials: {
                plate: artGlass,
                checkers: redMetal,
                lines: greyMetal,
                conics: goldMetal,
            },
        }),
    ],
    lights: [
        sphereLight({name: 'key', at: [-6, 10, -3], radius: 0.5, color: [1, 0.92, 0.82], power: 400}),
        sphereLight({name: 'fill', at: [10, 6, -12], radius: 0.4, color: [1, 0.92, 0.82], power: 300}),
        trace.roomPanel('ceiling', {
            ...bounds,
            outward: [0, 1, 0],
            material: light({emit: [1, 1, 1]}),
        }),
    ],
    environment: trace.room('room', {
        ...bounds,
        material: matte({diffuse: [0.12, 0.12, 0.14]})
            .where(glsl`faceData == ROOM_FRONT`, matte({diffuse: [0.85, 0.85, 0.85]})),
    }),
});
