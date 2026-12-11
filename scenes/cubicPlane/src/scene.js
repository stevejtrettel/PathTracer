//=====================================================================
// THE BLOW-UP DIAGRAM — the plane picture behind the 27 lines.
//
// A smooth cubic surface is P^2 blown up at SIX points, and that is what this
// draws, flat on a glass plate: the six points as checkers, the 15 lines through
// pairs of them, and the 6 conics through five-of-six. Those 15 + 6 + the 6
// exceptional curves of the blow-up itself are the 27 lines of scenes/cubicSurface,
// seen downstairs.
//
// THE DATA IS FIXED. scene2d.glsl is machine-written (by the cubic-lines project)
// and imported verbatim, filename kept so a regeneration drops straight in.
//
// TWO HELPERS FROM THE OLD SCENE DISSOLVED, which is worth noticing:
//   lineDist2D    was sqrt(|perp|^2 + y^2) — exactly the 3D distance to a line
//                 that happens to lie in the plane y = 0. So it IS lineDistance
//                 (primitives/line.glsl) with the line laid flat.
//   conicTubeDist was sqrt(dConic^2 + |y|^2) - r — a tube around the curve where
//                 the conic cylinder {Q(x,z) = 0} meets the plane {y = 0}. That is
//                 opCurveTube (ops/curve.glsl) with g = y, whose gradient is
//                 (0,1,0). Same zero set; opCurveTube's 0.5 understep makes the
//                 marcher a little more careful, and changes no geometry.
//=====================================================================

import {scene, object, shapes, knob} from '../../../js/scenegen/index.js';
import {room, sphereLight, glass, metal} from '../../../js/presets/index.js';

import dataTypes     from './dataTypes.glsl?raw';
import planeData     from './scene2d.glsl?raw';
import diagramSource from './blowUpDiagram.glsl?raw';


const curveRadius   = knob('curveRadius',   {label: 'Line / Conic Radius', min: 0.005, max: 0.06, step: 0.001, value: 0.025});
const checkerRadius = knob('checkerRadius', {label: 'Checker Radius',      min: 0.03,  max: 0.2,  step: 0.005, value: 0.08});


//the diagram's GLSL, with the data it reads pasted in before it
const {blowUpDiagram} = shapes([dataTypes, planeData, diagramSource].join('\n'));


export default scene({

    objects: [

        object('diagram', {
            shape: blowUpDiagram({checkerRadius, curveRadius}),
            materials: {
                plate:    glass({absorb: [0.5, 0.3, 0.1], ior: 1.5}),
                checkers: metal({specular: [0.9, 0.25, 0.2], gloss: 0.8, roughness: 0.01}),
                lines:    metal({specular: [0.55, 0.55, 0.55], gloss: 0.8, roughness: 0.01}),
                conics:   metal({specular: [0.2, 0.45, 0.9], gloss: 0.8, roughness: 0.01}),
            },
        }),
    ],

    lights: [
        sphereLight({name: 'key', at: [-12.0, 8.0, 2.0], radius: 1.5,
                     color: [1.0, 1.0, 1.0], power: 60}),
    ],

    //the legacy room; the eye is at (0, 5, 2) looking down at the plate, so
    //the box comfortably contains it
    environment: room({center: [-5.75, 5.75, -3.0], half: [14.25, 8.25, 17.0],
          knobs: {roomLight: {value: 0.5}}}),
});
