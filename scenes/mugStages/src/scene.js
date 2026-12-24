import {scene, solid, lib, knob} from '../../../js/scenegen/index.js';
import {celadon, studio} from '../../../js/presets/index.js';

const wall = knob('wallThickness', {
    label: 'Wall thickness',
    min: 0.075,
    max: 0.18,
    step: 0.005,
    value: 0.11,
});

const cylinder = lib.cylinder({radius: 0.68, halfHeight: 0.83, rounding: 0});
const body = cylinder.round(0.19);

// Shell first so the cut exposes an open rim.
const lid = lib.halfSpace({normal: [0, -1, 0]}).translate([0, 0.74, 0]);
const cup = body.shell({inward: wall}).subtract(lid, {blend: 0.032});

// Keep the outer half of a ring so the handle stops inside the wall.
const outside = lib.halfSpace({normal: [-1, 0, 0]});
const handle = lib.torus({ringRadius: 0.53, tubeRadius: 0.12})
    .intersect(outside)
    .translate([0.84, -0.1, 0]);
const mug = cup.union(handle, {blend: 0.09});

const glaze = celadon({crackle: 0.38, roughness: 0.15});

function stage(name, shape, x, height) {
    return solid(name, {
        at: [x, height, 0],
        shape,
        material: glaze,
    });
}

export default scene({
    objects: [
        stage('cylinder', cylinder, -3.66, 0.83),
        stage('body', body, -1.57, 1.02),
        stage('cup', cup, 0.71, 1.02),
        stage('mug', mug, 2.99, 1.02),
    ],
    environment: studio({size: 1.65, color: [0.115, 0.075, 0.055]}),
});
