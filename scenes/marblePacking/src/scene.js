import {scene, solid, shapes, glsl, knob} from '../../../js/scenegen/index.js';
import {marble, metal, metals, apollonianPacking, quadLight} from '../../../js/presets/index.js';

const steps = knob('steps', {label: 'Replacements', type: 'int', min: 0, max: 24, value: 12});
const gild = knob('gild', {label: 'Gild small bowls', type: 'bool', value: true});
const inset = knob('inset', {label: 'Leave a lip', min: 0, max: 0.18, value: 0.029});
const {quarry} = shapes(`
    float quarryDistance(vec3 p, mat4 seed, int steps, float bendScale, float lip){
        if(p.z > 0.001 || length(p.xy) > 1.0) return p.z;
        PackingCircle bowl = descartesNearest(p, seed, steps, bendScale);
        return max(p.z, -0.52*(bowl.gap + lip*bowl.radius));
    }

    PackingCircle quarryPackingData(vec3 q, mat4 seed, int steps, float bendScale){
        return descartesNearest(vec3(q.xy, 0), seed, steps, bendScale);
    }
`);
const carving = apollonianPacking([-6, 11, 14, 15], {steps, geometry: circles => quarry({...circles, lip: inset})});
const stone = marble({scale: 2.7, width: 0.017, roughness: 0.19});
const gold = metal({specular: metals.gold, roughness: 0.3, gloss: 0.68});

export default scene({
    objects: [
        solid('carving', {
            shape: carving,
            material: stone.where(glsl`${gild} && q.z < -0.0001 && packingData.radius < 0.046`, gold),
        }),
    ],
    lights: [
        quadLight({name: 'sun', at: [-2.2, 1.3, 0.95], u: [0.4, 0.68, 0], v: [0.09, 0, 0.21], power: 48, color: [1, 0.77, 0.51]}),
        quadLight({name: 'sky', at: [1.4, 1, 2], u: [1.5, 0, -1.05], v: [0, 1, -0.5], power: 0.32, color: [0.64, 0.8, 1]}),
    ],
    sky: {type: 'gradient', top: [0.045, 0.08, 0.135], bottom: [0.014, 0.01, 0.006]},
    march: {epsilon: 0.000012, normalEpsilon: 0.000025, maxSteps: 480},
});
