//=====================================================================
// CUBIC — the art piece: the surface and its blow-up diagram, together.
//
// A smooth cubic surface is P^2 blown up at six points, and both halves of that
// sentence are in the frame. On the left, the surface with its 27 lines coloured
// by class. On the right and below, the plane picture they come from: the six
// points, the 15 lines through pairs of them, the 6 conics through five-of-six.
//
// The surface turns on the `rotation` knob; the diagram stays put.
//
// THE DATA IS THE SAME as the two test scenes: scene3d.glsl is a byte copy of
// scenes/cubicSurface's and scene2d.glsl of scenes/cubicPlane's, so this piece
// shows the SAME surface and the SAME six points those two show in isolation —
// which is what makes them useful as tests of it. (The legacy combined scene had
// its own unrelated configuration; that is deliberately not carried over.)
// Both files are machine-written by the cubic-lines project and copied verbatim,
// filenames kept so a regeneration drops straight in — regenerate all three
// together to keep them in step.
//
// TWO OBJECTS, because there are two independent evaluations: the surface's
// polynomial (shared by its shell, its lines and its ring) and the plate's. Both
// are in cubicPiece.glsl, each a shape with several regions, and each one's
// bound replaces one tier of the legacy's hand-rolled nested bbox tests.
//
// WHAT THE PORT DELETES. The legacy rotated the surface by hand and then had to
// UN-rotate the resulting normal (`path.dat.normal.dir = unrotXZ(...)`) and
// restore the query point afterwards. None of that is needed: normals are a
// 4-tap of the WORLD sdf, so the chain rule carries any rotation inside it. The
// rotation is now just `rotate:` on the surface's object.
//=====================================================================

import {scene, object, shapes, glsl, knob} from '../../../js/scenegen/index.js';
import {room, sphereLight, glass, metal} from '../../../js/presets/index.js';

import dataTypes   from './dataTypes.glsl?raw';
import surfaceData from './scene3d.glsl?raw';
import planeData   from './scene2d.glsl?raw';
import pieceSource from './cubicPiece.glsl?raw';


const rotation = knob('rotation', {label: 'Rotation', min: 0, max: 1, step: 0.01, value: 0.73});


//both halves' GLSL, with the data they read pasted in before it
const {cubicFigure, blowUpDiagram} = shapes([dataTypes, surfaceData, planeData, pieceSource].join('\n'));


//the two palettes, shared across both halves so the classes read as the same
//thing upstairs and downstairs
const greyMetal = metal({specular: [0.4, 0.4, 0.4], gloss: 0.3, roughness: 0.16});
const blueMetal = metal({specular: [0.1, 0.2, 0.7], gloss: 0.3, roughness: 0.16});
const redMetal  = metal({specular: [0.7, 0.1, 0.1], gloss: 0.3, roughness: 0.16});
const darkMetal = metal({specular: [0.1, 0.1, 0.1], gloss: 0.3, roughness: 0.16});


export default scene({

    objects: [

        //the surface, on the left, spinning: one turn over the knob's 0..1.
        //no normal fixup follows: normals are taken from the world sdf, so the
        //chain rule carries the rotation.
        object('cubic', {
            at:     [3.5, 0.0, 0.0],
            rotate: {axis: [0.0, 1.0, 0.0], angle: glsl`360.0*${rotation}`},
            shape:  cubicFigure(),
            materials: {
                surface:     glass({absorb: [0.6, 0.1, 0.4], ior: 1.5}),
                pairs:       greyMetal,
                conics:      blueMetal,
                exceptional: redMetal,
                ring:        darkMetal,
            },
        }),

        //the blow-up diagram, on the right, flat
        object('diagram', {
            at:    [-1.0, -2.4, 0.0],
            shape: blowUpDiagram(),
            materials: {
                plate:    glass({absorb: [0.3, 0.05, 0.2], ior: 1.5}),
                checkers: redMetal,
                lines:    greyMetal,
                conics:   blueMetal,
            },
        }),
    ],

    lights: [
        sphereLight({name: 'key', at: [-12.0, 8.0, 2.0], radius: 1.5,
                     color: [1.0, 1.0, 1.0], power: 60}),
    ],

    //the legacy room, verbatim: x +/-20, y -2.5..14, z -20..10
    environment: room({center: [0.0, 5.75, -5.0], half: [20.0, 8.25, 15.0],
          knobs: {roomLight: {value: 0.5}}}),
});
