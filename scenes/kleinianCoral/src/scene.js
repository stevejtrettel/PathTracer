// The 80-step Kleinian from September 2, 2023 (60b276a).
// The glass has one absorption colour throughout. Short paths through
// the fine curls stay pale, while the large spheres fill with colour.
import {trace, scene, solid, knob, glsl} from '../../../js/scenegen/index.js';
import {kleinianSeahorse, subsurface, light, matte, gloss} from '../../../js/presets/index.js';

const jade = knob('jade', {label: 'Jade', type: 'bool', value: false});
const flight = knob('flight', {label: 'Mean free path', min: 0.05, max: 3, step: 0.01, value: 1.1});
const scatter = knob('sssScatter', {label: 'Interior scatter', min: 0, max: 1, step: 0.01, value: 0.8});

const brown = [204, 142, 105].map(c => 1 - c/255);
const red = [0.2, 1, 0.6];
const original = brown.map((b, i) => 3 * (b + 0.25 * red[i]));

const coral = subsurface({
    absorb: glsl`${jade} ? vec3(2.8, 0.48, 0.95) : ${original}`,
    ior: 1.32,
    roughness: 0.022,
    meanFreePath: flight,
    scatter,
});

// The white ceiling was the only light in the 2023 room.
const bounds = {at: [-7, 5.45, 12.5], halfSize: [13, 8.55, 17.5]};
const ceiling = trace.roomPanel('ceiling', {
    ...bounds,
    outward: [0, 1, 0],
    material: light({emit: [1.5, 1.5, 1.5]}),
});
const room = trace.room('room', {
    ...bounds,
    material: matte({diffuse: [0.1, 0.1, 0.1]})
        .where(glsl`faceData == ROOM_FLOOR`, gloss({diffuse: [0.1, 0.1, 0.1], gloss: 0.05, roughness: 0.01}))
        .where(glsl`faceData == ROOM_BACK`, matte({diffuse: [107, 152, 250].map(c => 0.5*c/255)}))
        .where(glsl`faceData == ROOM_LEFT`, matte({diffuse: [250, 229, 147].map(c => 0.5*c/255)})),
});

export default scene({
    objects: [
        solid('klein', {
            at: [-2, -1, -3],
            shape: kleinianSeahorse({kleinR: 1.89, kleinI: 0.1, iterations: 80, offset: [0, 0, 0]}),
            material: coral,
        }),
    ],
    lights: [ceiling],
    environment: room,
    march: {interior: 'march', epsilon: 0.00018},
});
