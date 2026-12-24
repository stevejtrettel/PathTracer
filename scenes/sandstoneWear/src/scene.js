import {scene, solid, lib, knob} from '../../../js/scenegen/index.js';
import {matte, studio} from '../../../js/presets/index.js';

const erosion = knob('erosion', {
    label: 'Pit size',
    min: 0,
    max: 1,
    value: 0.96,
});
const depth = knob('wearDepth', {
    label: 'Wear depth',
    min: 0,
    max: 0.105,
    step: 0.005,
    value: 0.08,
});
const layers = knob('layers', {
    label: 'Layer strength',
    min: 0,
    max: 1,
    value: 1,
});

const sandstone = matte({diffuse: [0.72, 0.32, 0.13]});
const body = lib.ball({radius: 0.76}).scale([1, 1.28, 1]);
const neck = lib.cylinder({radius: 0.39, halfHeight: 0.29, rounding: 0})
    .translate([0, 1, 0]);
const lip = lib.torus({ringRadius: 0.36, tubeRadius: 0.105})
    .rotateX(90)
    .translate([0, 1.29, 0]);
const hollow = lib.ball({radius: 0.595}).scale([1, 1.28, 1])
    .union(lib.cylinder({radius: 0.215, halfHeight: 0.53, rounding: 0})
        .translate([0, 1, 0]), {blend: 0.16});

// A loop on each side joins the neck to the shoulder.
const handles = lib.torus({ringRadius: 0.244, tubeRadius: 0.095})
    .scale([1, 1.44, 1])
    .translate([0.56, 0.77, 0])
    .mirror('x');
const jar = body.union(neck, {blend: 0.22})
    .union(lip)
    .union(handles, {blend: 0.05})
    .subtract(hollow);

// No depth cap on the pits so the largest cavities break through the wall.
const pitted = jar.carve({scale: 0.36, erosion, octaves: 3, seed: 1.72});
const bedded = jar.weather({scale: 0.31, depth, layers, direction: [0, 1, 0]});

const foot = lib.cylinder({radius: 0.46, halfHeight: 0.105, rounding: 0.04})
    .translate([0, -0.94, 0]);

function sample(name, shape, x) {
    return solid(name, {
        at: [x, 1.045, 0],
        shape: shape.union(foot),
        material: sandstone,
    });
}

export default scene({
    objects: [
        sample('original', jar, -1.98),
        sample('pitted', pitted, 0),
        sample('bedded', bedded, 1.98),
    ],
    environment: studio({size: 1.4, color: [0.072, 0.095, 0.105]}),
});
