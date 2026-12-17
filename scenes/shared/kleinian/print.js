// The 80-step Kleinian from September 2, 2023 (60b276a).
// The glass has one absorption colour throughout. Short paths through
// the fine curls stay pale, while the large spheres fill with colour.
import {trace, scene, solid, shapes, knob, glsl} from '../../../js/scenegen/index.js';
import {subsurface, light, matte} from '../../../js/presets/index.js';

import source from './print.glsl?raw';

const {printKlein} = shapes(source);
// The original walk took fixed steps of 0.2 and squared the scatter dial.
// The current renderer samples exponential flights with that mean.
export function printStudy({jade = false} = {}){
    const flight = knob('flight', {label: 'Mean free path', min: 0.05, max: 3, step: 0.01, value: jade ? 0.25 : 0.2});
    const scatter = knob('sssScatter', {label: 'Interior scatter', min: 0, max: 1, step: 0.01, value: 0.25});

    const brown = [204, 142, 105].map(c => 1 - c/255);
    const red = [0.2, 1, 0.6];
    const original = brown.map((b, i) => 3 * (b + 0.25 * red[i]));

    // d4f6bd81 kept a green material in buildObjects, with the Kleinian disabled.
    // Compare that recipe in the earlier room with the earlier camera.
    const coral = jade ? subsurface({
        absorb: [0.9, 0.15, 0.6],
        ior: 1.5, gloss: 0.045,
        roughness: 0.0016,
        meanFreePath: flight,
        scatter,
    }) : subsurface({
        absorb: original,
        ior: 1.2, gloss: 0.09,
        roughness: 0,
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
    const paint = (diffuse, gloss) => matte({diffuse}).with({specular: [0.75,0.75,0.75], gloss, roughness: 0.01});
    const room = trace.room('room', {
        ...bounds,
        material: paint([0.1,0.1,0.1], 0.075)
            .where(glsl`faceData == ROOM_FLOOR`, paint([0.1,0.1,0.1], 0.05))
            .where(glsl`faceData == ROOM_BACK`, paint([107,152,250].map(c => 0.5*c/255), 0.075))
            .where(glsl`faceData == ROOM_LEFT`, matte({diffuse: [250, 229, 147].map(c => 0.5*c/255)})),
    });

    return scene({
        objects: [
            solid('klein', {
                at: [-2, -1, -3],
                shape: printKlein({}),
                material: coral,
            }),
        ],
        lights: [ceiling],
        environment: room,
        march: {interior: 'march', epsilon: 0.001, normalEpsilon: 0.001, maxDist: 55},
    });
}
