import {scene, solid, profile, knob} from '../../../js/scenegen/index.js';
import {celadon, studio} from '../../../js/presets/index.js';

const crackle = knob('crackle', {
    label: 'Crackle',
    value: 0.85,
});
const transmission = knob('transmission', {
    label: 'Transmission',
    value: 0.55,
});
const glaze = celadon({crackle, cells: 4});

// Keep the crackle on the surface and scatter light in the clay.
const porcelain = glaze.with({
    transmit: transmission, ior: 1.4, meanFreePath: 0.06, scatter: 1,
    tint: [0.46, 0.84, 0.72], depth: 0.18,
});

function bowl(name, x, thickness) {
    const cup = profile
        .arc({radius: 1, halfAngle: 82})
        .rotate(-90)
        .translate([0, 1.1])
        .round(thickness);
    const foot = profile.circle({radius: 0.085}).translate([0.32, 0.085]);
    return solid(name, {
        at: [x, 0, 0],
        shape: cup.union(foot).revolve(),
        material: porcelain,
    });
}

export default scene({
    march: {interior: 'march'},
    objects: [bowl('thin', -1.16, 0.025), bowl('thick', 1.16, 0.095)],
    environment: studio({color: [0.12, 0.085, 0.065]}),
});
