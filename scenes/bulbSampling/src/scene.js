// Compare the grain on the desk at the same sample count in both modes.
// The two studio panels stay in the aiming table throughout.
import {scene, solid, shapes, knob, glsl} from '../../../js/scenegen/index.js';
import {light, sphereLight} from '../../../js/presets/index.js';
import {fixture, bulb} from '../../shared/lamp/fixture.js';

const aimed = knob('aimBulb', {
    label: 'Aim at bulb',
    type: 'bool',
    value: false,
});

// When the traced sphere takes over, the SDF must disappear from the
// march and the hit lookup. A dark sphere would still block the light.
const {bulbSdf} = shapes(`
    float bulbSdfDistance(vec3 p, float radius, bool aimed){
        return aimed ? maxDist : ballDistance(p, radius);
    }
`);

const glowingBulb = solid('bulb', {
    at: bulb.at,
    shape: bulbSdf({radius: bulb.radius, aimed}),
    material: light({emit: glsl`${bulb.power} * ${bulb.color}`}),
});

// The same uniform switches on the exact hit and the sampling target.
const aimedBulb = sphereLight({
    name: 'lamp',
    ...bulb,
    enabled: aimed,
});

export default scene({
    ...fixture,
    objects: [...fixture.objects, glowingBulb],
    lights: [aimedBulb, ...fixture.lights],
});
