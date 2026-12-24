import {scene, solid, shapes, knob, trace, glsl, lib} from '../../../js/scenegen/index.js';
import {gloss, metal, metals, sphereLight, concrete} from '../../../js/presets/index.js';
import source from './tiles.glsl?raw';

const {azure} = shapes(source);
const size = knob('size', {
    label: 'Tile scale',
    min: 0.2,
    max: 2,
    value: 0.63,
});
const glaze = gloss({
    diffuse: glsl`azureGlaze(q, ${size})`, gloss: 0.15, roughness: 0.21,
    bump: {pattern: glsl`fbm(24.*q)`, depth: 0.0011},
}).where(glsl`abs(wallTile(q.xy, ${size}).x - 0.055) < 0.008`, metal({specular: metals.gold}));
const plaster = concrete({scale: 0.55, pigment: [0.72, 0.65, 0.53]});

export default scene({
    objects: [
        solid('tiles', {
            shape: azure({size}),
            material: glaze,
        }),
        solid('sill', {
            at: [0, 0.012, 0],
            shape: lib.box({halfSize: [20, 0.012, 0.07]}),
            material: metal({specular: metals.bronze}),
        }),
    ],
    environment: [
        trace.halfSpace('floor', {normal: [0, 1, 0], material: plaster}),
        ...[-5.6, -3.2, -1.1].map((x, i) => trace.box('post'+i, {
            at: [x, 3, 2.5], halfSize: [0.13, 3, 0.14], material: plaster,
        })),
    ],
    lights: [sphereLight({at: [-9, 8, 9], radius: 0.38, power: 780, color: [1, 0.85, 0.65]})],
    sky: {type: 'gradient', top: [0.36, 0.48, 0.74], bottom: [0.09, 0.068, 0.046]},
});
