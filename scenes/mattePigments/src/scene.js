import {scene, solid, lib, knob} from '../../../js/scenegen/index.js';
import {matte, studio} from '../../../js/presets/index.js';

const red = knob('redClay', {
    label: 'Left pigment',
    type: 'color',
    value: [0.89, 0.052, 0.012],
});
const blue = knob('blueClay', {
    label: 'Right pigment',
    type: 'color',
    value: [0.012, 0.16, 0.84],
});

// White plaster catches color bouncing from the two walls.
function wall(name, x, angle, diffuse) {
    const panel = lib.box({halfSize: [0.42, 1.12, 1.14]}).round(0.08);
    return solid(name, {
        at: [x, 1.2, 0],
        shape: panel.rotate([0, 1, 0], angle),
        material: matte({diffuse}),
    });
}

export default scene({
    objects: [
        wall('leftWall', -1.89, -25, red),
        solid('plaster', {
            at: [0, 1, 0],
            shape: lib.ball({radius: 1}),
            material: matte({diffuse: [0.84, 0.84, 0.84]}),
        }),
        wall('rightWall', 1.89, 25, blue),
    ],
    environment: studio({color: [0.55, 0.52, 0.48]}),
});
