//=====================================================================
// HYPERBOLICHONEYCOMB — the {4,4,5} regular honeycomb of hyperbolic 3-space,
// seen in the upper half-space model along straight Euclidean sightlines.
//
// DATA-COLOURED: `regionData` says which piece of the Coxeter chamber the hit
// landed on — four edge segments, the vertex, the face, or the ideal-boundary
// floor — and the switch below paints them. `floorData` carries the boundary
// grid as (checker cell, distance to the nearest chamber wall), so the checker
// colours AND the line weight are authored here, not in the math.
//
// The FLOOR stays part of the marched DE: it is what caps the half-space, and
// pulling it out into a separate plane makes rays fall through it into
// infinitely fine honeycomb instead.
//=====================================================================

import {scene, object, lib, glsl, knob} from '../../../js/scenegen/index.js';
import {sphereLight, gloss} from '../../../js/presets/index.js';


//how deep toward the ideal boundary the honeycomb resolves (~20 snappy preview)
const foldDepth = knob('foldDepth', {label: 'Fold Depth', type: 'int', min: 10, max: 200, step: 1, value: 146});

//--- the palette: one colour per chamber feature -----------------------
const colSegA   = [0.55, 0.24, 0.13];
const colSegB   = [0.08, 0.38, 0.40];
const colSegC   = [0.06, 0.18, 0.20];
const colSegD   = [0.46, 0.32, 0.18];
const colVertex = [0.76, 0.66, 0.50];
const colFace   = [0.40, 0.40, 0.65];
const colFloor1 = [0.34, 0.13, 0.09];
const colFloor2 = [0.06, 0.25, 0.28];
const colLine   = [0.72, 0.55, 0.30];

//the grid line's weight, in folded-chamber units (was 0.0015*HC_FLOOR_LINE)
const lineWidth = 0.0015*2.22972;


export default scene({

    //the colour of each part of the honeycomb. floorCell = (checker cell, distance
    //to the nearest chamber wall); a cell < 0 means the boundary fold never resolved
    glsl: [glsl`
        vec3 honeycombColor(int region, vec2 floorCell){
            if(region == HC_FLOOR){
                vec3 f = floorCell.x < 0.0 ? ${{colLine}}
                       : (floorCell.x < 0.5 ? ${{colFloor1}} : ${{colFloor2}});
                float aa = 0.5*${lineWidth};
                return mix(f, ${{colLine}}, 1.0 - smoothstep(${lineWidth} - aa, ${lineWidth} + aa, floorCell.y));
            }

            vec3 c = ${{colSegA}};
            if(region == HC_SEG_B)  c = ${{colSegB}};
            if(region == HC_SEG_C)  c = ${{colSegC}};
            if(region == HC_SEG_D)  c = ${{colSegD}};
            if(region == HC_VERTEX) c = ${{colVertex}};
            if(region == HC_FACE)   c = ${{colFace}};
            return c;
        }
    `],

    objects: [

        object('honey', {
            //local origin at the world origin, so local coords ARE the
            //half-space coordinates the honeycomb is defined in
            at:    [0.0, 0.0, 0.0],
            shape: lib.hyperbolicHoneycomb({iterations: foldDepth}),

            //regionData + floorData are the shape's own data, supplied because
            //this names them. One finish everywhere; only the colour varies
            material: gloss({diffuse: glsl`honeycombColor(regionData, floorData)`, gloss: 0.2, roughness: 0.0225}),
        }),
    ],

    lights: [
        //warm key light, where the Shadertoy preset put its spot
        sphereLight({at: [0.04, -2.24, 0.92], radius: 0.45, color: [0.95, 0.88, 0.77], power: 22}),
    ],

    //the legacy scene lost its sky and had been rendering against near-black.
    //A neutral ambient is what these Shadertoys actually lit with (its sibling's
    //AMBIENT_STRENGTH is 0.597, neutral white) — matched here, and free to tune.
    sky: {type: 'gradient', top: [0.62, 0.63, 0.66], bottom: [0.45, 0.47, 0.52]},
});
