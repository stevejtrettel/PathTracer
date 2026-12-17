import {scene, solid, lib, glsl, knob} from '../../../js/scenegen/index.js';
import {room, sphereLight, hypercube, sixteenCell, gloss} from '../../../js/presets/index.js';

// The hypercube and its dual, the 16-cell, as wireframes projected
// stereographically from S^3. The vertices of the 16-cell sit over the cells of
// the hypercube, so the two are drawn at the same point.

// A rotation of S^3 before projecting. Cells swell, pass through infinity and
// turn inside out as it sweeps.
const spin = knob('spin', {
    label: 'S³ Spin',
    min: -180,
    max: 180,
    step: 1,
    value: -90,
});
const vertexRad = knob('vertexRad', {
    label: 'Vertex Radius',
    min: 0.02,
    max: 0.35,
    step: 0.005,
    value: 0.15,
});
const edgeRad = knob('edgeRad', {
    label: 'Edge Radius',
    min: 0.01,
    max: 0.2,
    step: 0.005,
    value: 0.05,
});

// The hypercube is warm and its dual is cool.
const HYPER_VERTEX = [0.6, 0.1, 0.1];
const HYPER_EDGE = [0.4, 0.4, 0.4];
const DUAL_VERTEX = [0.12, 0.42, 0.5];
const DUAL_EDGE = [0.22, 0.3, 0.34];

// The shape reports whether a vertex or an edge was hit.
const wireframe = (vertexColor, edgeColor) => gloss({
    diffuse: glsl`(partData == P4_VERTEX) ? ${vertexColor} : ${edgeColor}`,
    gloss: 0.2,
    roughness: 0.04,
});

// The projected figure can run off toward infinity as it spins, so a ball clips it.
export default scene({
    objects: [
        solid('hyper', {
            at: [0, 1.5, 0],
            shape: hypercube({vertexRad, edgeRad, spinAngle: spin}),
            clip: lib.ball({radius: 6}),
            material: wireframe(HYPER_VERTEX, HYPER_EDGE),
        }),
        solid('dual', {
            at: [0, 1.5, 0],
            shape: sixteenCell({vertexRad, edgeRad, spinAngle: spin}),
            clip: lib.ball({radius: 6}),
            material: wireframe(DUAL_VERTEX, DUAL_EDGE),
        }),
    ],
    lights: [
        sphereLight({name: 'key', at: [-12, 8, 2], radius: 1.5, color: [1, 1, 1], power: 60}),
    ],
    environment: room({
        center: [0, 5.75, -5],
        half: [20, 8.25, 15],
        knobs: {roomLight: {value: 0.5}},
    }),
});
