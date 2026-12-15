import {scene, solid, lib} from '../../../js/scenegen/index.js';
import {glass, metal, metals, windowRoom, marble} from '../../../js/presets/index.js';

// Glass needs several bounces to show the object behind it. Try Max Bounces
// at 1, 3 and 12, then leave the view still while the samples accumulate.
export default scene({
    objects: [
        solid('lens', {
            at: [-0.45, 0.88, 0.25],
            shape: lib.ball({radius: 0.88}),
            material: glass({ior: 1.5, tint: [0.75, 0.93, 0.96], depth: 1}),
        }),
        solid('ring', {
            at: [0.74, 1, -0.78],
            shape: lib.torus({ringRadius: 0.78, tubeRadius: 0.22}),
            material: metal({specular: metals.copper, roughness: 0.16}),
        }),
    ],
    environment: windowRoom({table: marble({scale: 2.6, roughness: 0.23})}),
});
