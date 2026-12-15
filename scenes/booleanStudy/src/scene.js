import {scene, solid, lib, knob} from '../../../js/scenegen/index.js';
import {gloss, studio} from '../../../js/presets/index.js';

const offset = knob('boreOffset', {
    label: 'Bore offset',
    min: -0.68,
    max: 0.68,
    value: 0.15,
});

const block = lib.box({halfSize: [1, 1, 0.5]});
const radius = 0.64;
const drill = lib.cylinder({radius, halfHeight: 1, rounding: 0})
    .rotateX(90)
    .translate([offset, 0, 0]);
const enamel = gloss({diffuse: [0.8, 0.32, 0.05], roughness: 0.23});

function sample(name, shape, x, height) {
    const bevel = 0.025;
    return solid(name, {
        shape: shape.round(bevel),
        material: enamel,
    })
        .rotateY(-24)
        .translate([x, height + bevel, 0]);
}

export default scene({
    objects: [
        sample('union', block.union(drill), -2.75, 1),
        sample('intersection', block.intersect(drill), 0, radius),
        sample('difference', block.subtract(drill), 2.75, 1),
    ],
    environment: studio({size: 1.6, color: [0.045, 0.12, 0.145]}),
});
