import {scene, solid, lib, knob} from '../../../js/scenegen/index.js';
import {agate, patterns, studio} from '../../../js/presets/index.js';

const bands = knob('bands', {
    label: 'Bands',
    min: 3,
    max: 25,
    value: 11,
});
const flight = knob('flight', {
    label: 'Mean free path',
    min: 0.02,
    max: 1,
    value: 0.22,
});
const transmission = knob('transmission', {
    label: 'Transmission',
    value: 0.62,
});

// Use the same bands for the polished face and the tint at entry.
const cut = {bands, scale: 1.35};
const honey = agate({...cut, roughness: 0.075})
    .subsurface({meanFreePath: flight, transmit: transmission, ior: 1.48})
    .absorption({tint: patterns.agate(cut).color, depth: 0.82});

// Matching slices with different thicknesses.
function slice(name, x, thickness) {
    return solid(name, {
        at: [x, 1, 0],
        shape: lib.ball({radius: 1}).scale([1, 1, thickness]),
        material: honey,
    });
}

export default scene({
    objects: [
        slice('thin', -2.14, 0.15),
        slice('middle', 0, 0.42),
        slice('thick', 2.14, 0.85),
    ],
    environment: studio({color: [0.19, 0.15, 0.12]}),
});
