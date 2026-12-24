import {scene, solid, lib, knob, glsl} from '../../../js/scenegen/index.js';
import {walnut, metal, metals, studio} from '../../../js/presets/index.js';

const radius = knob('boreRadius', {label: 'Bore radius', min: 0.2, max: 0.8, value: 0.61});
const block = lib.box({halfSize: [1, 1, 0.5]}).round(0.035);
const drill = lib.cylinder({radius, halfHeight: 1, rounding: 0}).rotateX(90);
const frame = block.subtract(drill, {blend: 0.04});

// Distance from the drill axis selects the wall and a narrow lip on each face.
const wood = walnut({scale: 1.4});
const brass = metal({specular: metals.brass, roughness: 0.17});
const lining = glsl`length(q.xy) < ${radius} + 0.1`;

function sample(name, x, material) {
    return solid(name, {shape: frame, material})
        .rotateY(-24)
        .translate([x, 1.035, 0]);
}

export default scene({
    objects: [
        sample('frame', -1.28, wood),
        sample('lined', 1.28, wood.where(lining, brass)),
    ],
    environment: studio({color: [0.07, 0.1, 0.13]}),
});
