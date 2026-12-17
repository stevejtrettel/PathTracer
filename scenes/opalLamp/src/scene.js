import {scene, solid, lib, glsl} from '../../../js/scenegen/index.js';
import {light} from '../../../js/presets/index.js';
import {fixture, bulb} from '../../shared/lamp/fixture.js';

export default scene({
    ...fixture,
    objects: [
        ...fixture.objects,
        solid('bulb', {
            at: bulb.at,
            shape: lib.ball({radius: bulb.radius}),
            material: light({emit: glsl`${bulb.power} * ${bulb.color}`}),
        }),
    ],
});
