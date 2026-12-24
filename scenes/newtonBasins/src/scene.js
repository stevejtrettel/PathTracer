import {surface, lib, glsl, knob} from '../../../js/scenegen/index.js';
import {newtonCubic, gloss} from '../../../js/presets/index.js';
import {dynamicsStudio} from '../../shared/studios/dynamicsStudio.js';

const bands = knob('stepBands', {
    type: 'bool',
    label: 'Shade by step count',
    value: true,
});
const limit = knob('orbitLimit', {
    type: 'int',
    label: 'Iterations',
    min: 1,
    max: 96,
    value: 42,
});
const zoom = knob('basinScale', {
    label: 'Projection scale',
    min: 0.05,
    max: 3,
    value: 2.3,
});
const orange = knob('showOrange', {
    type: 'bool',
    label: 'Orange basin',
    value: true,
});
const teal = knob('showTeal', {
    type: 'bool',
    label: 'Teal basin',
    value: true,
});
const blue = knob('showBlue', {
    type: 'bool',
    label: 'Blue basin',
    value: true,
});

// Project the sphere from its +y pole. The two coordinates give a complex seed.
const seed = glsl`${zoom}*q.xz/max(1.e-7, length(q) - q.y)`;
const orbit = newtonCubic(seed, limit);

// Newton's method for z³ − 1 numbers the roots counterclockwise from 1.
const palette = glsl`
    vec3 basinColor(NewtonOrbit orbit){
        if(orbit.root < 0) return vec3(0.008); // No root identified.

        vec3 pigment = vec3(0.93, 0.26, 0.045);
        if(orbit.root == 1) pigment = vec3(0.02, 0.42, 0.38);
        if(orbit.root == 2) pigment = vec3(0.08, 0.13, 0.62);
        if(!${bands}) return pigment;

        // Slow orbits darken. The cosine picks out bands of equal step count.
        float steps = float(orbit.steps);
        float brightness = 0.41 + 0.91*exp(-0.09*steps);
        float stripe = 0.78 + 0.22*cos(1.45*steps);
        return pigment*brightness*stripe;
    }
`;

const glaze = gloss({
    diffuse: glsl`basinColor(${orbit})`,
    gloss: 0.055,
    roughness: 0.27,
});

// Filtering cuts holes in the sheet. The color field alone leaves it intact.
const visibility = glsl`
    bool keepBasin(int root){
        return (root == 0 && ${orange}) || (root == 1 && ${teal}) || (root == 2 && ${blue});
    }
`;

export default dynamicsStudio(surface('basins', {
    shape: lib.ball({radius: 1.3}),
    keep: glsl`(${orange} && ${teal} && ${blue}) || keepBasin(${orbit}.root)`,
    front: glaze,
    back: gloss({diffuse: [0.64, 0.37, 0.12], gloss: 0.22, roughness: 0.21}),
}), [palette, visibility]);
