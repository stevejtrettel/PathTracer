import {scene, solid, lib, knob} from '../../../js/scenegen/index.js';
import {room, sphereLight, matte} from '../../../js/presets/index.js';

// The closed-form primitives side by side, for comparing their sizes.

// The platonic solids take their size as a circumradius and share one knob.
const solidSize = knob('solidSize', {
    label: 'Platonic Radius',
    min: 0.4,
    max: 2,
    step: 0.01,
    value: 1.1,
});
const coneTop = knob('coneTop', {
    label: 'Cone Top Radius',
    min: 0,
    max: 1.4,
    step: 0.01,
    value: 0.35,
});
const rimRound = knob('rimRound', {
    label: 'Cylinder Rim',
    min: 0,
    max: 0.6,
    step: 0.01,
    value: 0.12,
});
const tubeRadius = knob('tubeRadius', {
    label: 'Torus Tube',
    min: 0.1,
    max: 0.8,
    step: 0.01,
    value: 0.38,
});
const capRadius = knob('capRadius', {
    label: 'Capsule Radius',
    min: 0.1,
    max: 0.9,
    step: 0.01,
    value: 0.42,
});
const frameEdge = knob('frameEdge', {
    label: 'Strut Half-thickness',
    min: 0.02,
    max: 0.4,
    step: 0.01,
    value: 0.11,
});
const hourFlare = knob('hourFlare', {
    label: 'Hourglass Flare',
    min: 0.2,
    max: 1.3,
    step: 0.01,
    value: 0.8,
});

const clay = matte({diffuse: [0.74, 0.69, 0.61]});
const at = (name, shape, x, y) => solid(name, {at: [x, y, 0], shape, material: clay});

export default scene({
    objects: [
        // Top row: the platonic solids.
        at('tetra', lib.tetrahedron({size: solidSize}), -4.6, 7.4),
        at('octa', lib.octahedron({size: solidSize}), -1.5, 7.4),
        at('dodeca', lib.dodecahedron({size: solidSize}), 1.5, 7.4),
        at('icosa', lib.icosahedron({size: solidSize}), 4.6, 7.4),

        // Middle row: the round shapes.
        at('cone', lib.cone({halfHeight: 1.1, radiusLow: 1, radiusHigh: coneTop}), -4.6, 4),
        at('cyl', lib.cylinder({radius: 1, halfHeight: 1.22, rounding: rimRound}), -1.5, 4),
        at('torus', lib.torus({ringRadius: 1, tubeRadius}), 1.5, 4),
        at('caps', lib.capsule({a: [-0.7, -0.6, 0], b: [0.7, 0.6, 0], radius: capRadius}), 4.6, 4),

        // Bottom row.
        at('egg', lib.ellipsoid({radii: [1.3, 0.85, 0.95]}), -3.1, 1.3),
        at('frame', lib.boxFrame({halfSize: [1, 1, 1], halfThickness: frameEdge}), 0, 1.3),
        at('hour', lib.doubleCone({halfHeight: 1.2, radius: hourFlare}), 3.1, 1.5),
    ],
    lights: [
        sphereLight({name: 'key', at: [8, 16, 12], radius: 3.2, power: 160}),
    ],
    environment: room({
        center: [0, 12, 0],
        half: [16, 12, 34],
        knobs: {roomLight: {value: 0.5}},
    }),
});
