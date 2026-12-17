import {scene, solid, lib, knob} from '../../../js/scenegen/index.js';
import {marble, patterns, studio} from '../../../js/presets/index.js';

const flight = knob('jadeFlight', {
    label: 'Mean free path',
    min: 0.03,
    max: 0.6,
    value: 0.17,
});
const width = knob('jadeVeins', {
    label: 'Vein width',
    min: 0.01,
    max: 0.2,
    value: 0.105,
});

// The marble veins color both the surface and the light entering the stone.
const cut = {width, scale: 0.62, pigment: [0.09, 0.86, 0.49]};
const finish = marble({...cut, roughness: 0.09});
const tint = patterns.marble(cut).color;
const ring = lib.torus({ringRadius: 0.87, tubeRadius: 0.28}).rotate([1, 0, 0], 90);

function bangle(name, x, transmit) {
    return solid(name, {
        at: [x, 0.28, 0],
        shape: ring,
        material: finish.with({
            transmit, ior: 1.4, meanFreePath: flight, scatter: 1,
            tint, depth: 0.52,
        }),
    });
}

export default scene({
    march: {interior: 'march'},
    objects: [bangle('opaque', -1.23, 0), bangle('translucent', 1.23, 0.83)],
    environment: studio({color: [0.17, 0.13, 0.11]}),
});
