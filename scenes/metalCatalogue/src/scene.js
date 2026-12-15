import {scene, solid, profile, knob} from '../../../js/scenegen/index.js';
import {metal, metals, studio} from '../../../js/presets/index.js';

const roughness = knob('bandRoughness', {
    label: 'Roughness',
    min: 0.02,
    max: 0.65,
    value: 0.16,
});
const band = profile.box({halfSize: [0.12, 0.23], rounding: 0.045}).revolve(0.62);

// The front row is warm, the back row neutral.
const objects = Object.entries(metals).map(([name, specular], i) =>
    solid(name, {
        at: [((i % 4) - 1.5) * 1.62, 0.23, i < 4 ? 0.84 : -0.84],
        shape: band,
        material: metal({specular, roughness}),
    })
);

export default scene({objects, environment: studio({color: [0.16, 0.17, 0.2]})});
