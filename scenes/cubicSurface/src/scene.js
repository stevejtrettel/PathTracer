//=====================================================================
// CUBIC SURFACE WITH ITS 27 LINES
//
// A smooth cubic surface in P^3 carries exactly TWENTY-SEVEN lines, and they
// fall into three classes under the blow-up of P^2 at six points: 15 "pair"
// lines, 6 conic lines, 6 exceptional lines. All three are drawn, coloured by
// class, plus a thin ring marking where the surface leaves the bounding sphere.
//
// THE DATA IS FIXED. scene3d.glsl is machine-written (by the cubic-lines
// project) and imported verbatim: 20 polynomial coefficients and the 27 lines
// as point + unit direction. It is not regenerated here, and its filename
// matches the exporter's so a future regeneration drops straight in.
//
// ONE OBJECT, FIVE REGIONS. Every piece needs the same polynomial value and
// gradient at the same point, so cubicFigure.glsl evaluates the cubic ONCE
// and hands the result to all five. The legacy version did this with four
// file-scope globals (_cachedVal, _cachedGrad, _cachedPos, _cachedBBox)
// because the old object API had no way to share; here they are just local
// variables of one function.
//
// The surface is NOT put through variety(): a general cubic's 20 coefficients
// are machine-generated DATA, not a formula, and the equation builder wants a
// formula. Writing the polynomial and its gradient out also keeps the
// distance identical to the legacy scene and lets the ring share the evaluation.
//=====================================================================

import {scene, object, shapes, knob} from '../../../js/scenegen/index.js';
import {room, sphereLight, glass, metal} from '../../../js/presets/index.js';

import dataTypes    from './dataTypes.glsl?raw';
import cubicData    from './scene3d.glsl?raw';
import figureSource from './cubicFigure.glsl?raw';


const lineRadius  = knob('lineRadius',  {label: 'Line Thickness',  min: 0.004, max: 0.06, step: 0.001, value: 0.02});
const ringRadius  = knob('ringRadius',  {label: 'Ring Thickness',  min: 0.002, max: 0.05, step: 0.001, value: 0.01});
const shellDepth  = knob('shellDepth',  {label: 'Surface Shell',   min: 0.006, max: 0.08, step: 0.001, value: 0.02});


//the figure's GLSL, with the data it reads pasted in before it
const {cubicFigure} = shapes([dataTypes, cubicData, figureSource].join('\n'));


export default scene({

    objects: [

        object('cubic', {
            shape: cubicFigure({shellDepth, lineRadius, ringRadius}),
            materials: {
                //the first region, so it owns the walls it shares with the lines
                surface:     glass({absorb: [0.5, 0.3, 0.1], ior: 1.5}),
                pairs:       metal({specular: [0.55, 0.55, 0.55], gloss: 0.8, roughness: 0.01}),
                conics:      metal({specular: [0.2, 0.45, 0.9],   gloss: 0.8, roughness: 0.01}),
                exceptional: metal({specular: [0.9, 0.25, 0.2],   gloss: 0.8, roughness: 0.01}),
                ring:        metal({specular: [0.1, 0.1, 0.1],    gloss: 0.6, roughness: 0.04}),
            },
        }),
    ],

    lights: [
        sphereLight({name: 'key', at: [-12.0, 8.0, 2.0], radius: 1.5,
                     color: [1.0, 1.0, 1.0], power: 60}),
    ],

    //the legacy room, verbatim except the back wall: the camera sits at
    //z = 11 and the old box stopped at z = 10, which would put the eye in
    //the room's SOLID (the room is the box's complement)
    environment: room({center: [-5.75, 5.75, -3.0], half: [14.25, 8.25, 17.0],
          knobs: {roomLight: {value: 0.5}}}),
});
