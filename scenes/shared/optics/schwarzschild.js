import {glsl} from '../../../js/scenegen/index.js';
import {gradedIndex} from '../../../js/presets/index.js';

// Isotropic coordinates, G = c = 1. The horizon is at r = M/2.
// Cap u only where n already exceeds the marcher's capture threshold (50),
// keeping the index finite even for gradient samples inside the horizon.
export function schwarzschildIndex(mass, radius = glsl`length(q)`) {
    const u = glsl`min(0.95, 0.5*${mass}/max(${radius}, 1e-6))`;
    return glsl`pow(1.0 + ${u}, 3.0)/(1.0 - ${u})`;
}

export function schwarzschild(mass) {
    return gradedIndex({ior: schwarzschildIndex(mass)});
}

// The minimum of r*n(r) sets the circular photon orbit.
export const photonRadius = mass => mass*(1 + Math.sqrt(3)/2);
