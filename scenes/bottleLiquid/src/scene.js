import {scene, solid, lib, knob} from '../../../js/scenegen/index.js';
import {studio, glass} from '../../../js/presets/index.js';

const fill = knob('fill', {
    label: 'Liquid level',
    min: -0.85,
    max: 1,
    value: 0.38,
});
const bottle = {
    baseRadius: 0.78, baseHeight: 0.82,
    neckRadius: 0.26, neckHeight: 0.49,
    thickness: 0.045, rounded: 0.12, smoothJoin: 0.28, bump: 0,
};
const clear = glass({ior: 1.5});
const juice = glass({ior: 1.33, tint: [1, 0.45, 0.08], depth: 1});

export default scene({
    objects: [
        solid('empty', {
            at: [-1.03, 0.985, 0],
            shape: lib.bottle(bottle),
            material: clear,
        }),
        solid('bottle', {
            at: [1.03, 0.985, 0],
            shape: lib.filledBottle({...bottle, fill}),
            // The filled shape owns the interface between glass and liquid.
            materials: {glass: clear, liquid: juice},
        }),
    ],
    environment: studio({color: [0.14, 0.21, 0.28]}),
});
