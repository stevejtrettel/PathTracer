//-------------------------------------------------
// The six regular 4-polytopes
//
// glsl/library/shapes/sdf/polytopes/polytope4D.glsl is one distance estimator for all of
// them: the reflections are the same, and only (type, coords) say which
// figure comes out. So the six are named here over the one shape, as the
// Kleinian boxes are in fractals.js.
//
// Each returns a shape, so a scene names the figure:
//
//     shape: hypercube({vertexRad: 0.15, edgeRad: 0.05})
//-------------------------------------------------

import {lib} from '../scenegen/index.js';


//the defaults all six share. The spin is a rotation of S^3: it turns the
//figure in 4D, and does not move it in 3D. Sweeping it turns the projected
//wireframe inside out.
const DEFAULTS = {
    vertexRad: 0.06,
    edgeRad:   0.03,
    spinAxis:  [0.0, 1.0, 0.1],
    spinAngle: -90,
};

//type is the Coxeter parameter. coords picks the point of the fundamental
//domain whose orbit is the vertex set. The fold runs 4, 9 or 15 times for
//type 3, 4 or 5, so the last two figures cost much more than the others.
const polytope = (type, coords) => (opts = {}) =>
    lib.polytope4D({type, coords, ...DEFAULTS, ...opts});


export const fiveCell        = polytope(3, [0, 1, 0, 0]);   //the simplex
export const hypercube       = polytope(4, [0, 1, 0, 0]);   //the 8-cell
export const sixteenCell     = polytope(4, [0, 0, 0, 1]);   //the hypercube's dual
export const twentyFourCell  = polytope(4, [0, 0, 1, 0]);   //self-dual, no 3D analogue
export const oneHundredTwentyCell = polytope(5, [0, 1, 0, 0]);
export const sixHundredCell  = polytope(5, [0, 0, 0, 1]);   //the 120-cell's dual
