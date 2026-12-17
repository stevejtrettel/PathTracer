import {surface, lib, glsl, knob} from '../../../js/scenegen/index.js';
import {newtonCubic, gloss} from '../../../js/presets/index.js';
import {dynamicsStudio} from '../../shared/studios/dynamicsStudio.js';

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
const orange = knob('showOrange', {type: 'bool', label: 'Orange basin', value: true});
const teal = knob('showTeal', {type: 'bool', label: 'Teal basin', value: true});
const blue = knob('showBlue', {type: 'bool', label: 'Blue basin', value: true});

const palette = glsl`
    bool keepBasin(int root){
        return (root == 0 && ${orange}) || (root == 1 && ${teal}) || (root == 2 && ${blue});
    }

    vec3 basinColor(NewtonOrbit o){
        if(o.root < 0) return vec3(0.008);
        vec3 color = o.root == 0 ? vec3(0.93, 0.26, 0.045) :
                     o.root == 1 ? vec3(0.02, 0.42, 0.38) : vec3(0.08, 0.13, 0.62);
        return color*(0.41 + 0.91*exp(-0.09*float(o.steps)))
            *(0.78 + 0.22*cos(1.45*float(o.steps)));
    }
`;

// Stereographic coordinates on the sphere, with the pole on the back.
const orbit = newtonCubic(glsl`${zoom}*q.xz/max(1.e-7, length(q) - q.y)`, limit);
const glaze = gloss({diffuse: glsl`basinColor(${orbit})`, gloss: 0.055, roughness: 0.27});

export default dynamicsStudio(surface('basins', {
    shape: lib.ball({radius: 1.3}),
    keep: glsl`(${orange} && ${teal} && ${blue}) || keepBasin(${orbit}.root)`,
    front: glaze,
    back: gloss({diffuse: [0.64, 0.37, 0.12], gloss: 0.22, roughness: 0.21}),
}), [palette]);
