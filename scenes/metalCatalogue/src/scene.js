import {scene, solid, profile, knob} from '../../../js/scenegen/index.js';
import {metal, metals, studio} from '../../../js/presets/index.js';

const roughness = knob('bandRoughness', {
    label: 'Roughness',
    min: 0.02,
    max: 0.65,
    value: 0.16,
});

const band = profile.box({halfSize: [0.12, 0.23], rounding: 0.045}).revolve(0.62);

const front = ['gold', 'copper', 'brass', 'bronze'];
const back = ['silver', 'aluminum', 'iron', 'chrome'];

function row(names, z) {
    return names.map((name, i) =>
        solid(name, {
            at: [(i - 1.5) * 1.62, 0.23, z],
            shape: band,
            material: metal({specular: metals[name], roughness}),
        })
    );
}

export default scene({
    objects: [...row(front, 0.84), ...row(back, -0.84)],
    environment: studio({color: [0.16, 0.17, 0.2]}),
});
