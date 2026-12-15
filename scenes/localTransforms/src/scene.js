import {scene, solid, lib} from '../../../js/scenegen/index.js';
import {gloss, studio} from '../../../js/presets/index.js';

const tile = lib.box({halfSize: [1, 0.085, 0.58]});
const porcelain = gloss({diffuse: [0.6, 0.69, 0.73]});
const tiles = [];

for (let i = 0; i < 10; i++) {
    // Scale the footprint, slide off center, then swing around the y axis.
    // Swap translate and rotate to see where the pivot goes.
    const width = 1 - 0.035 * i;
    const shape = tile
        .scale([width, 1, width])
        .translate([0.24, 0, 0])
        .rotate([0, 1, 0], 18 * i);

    // Place the finished tile in the world. Its thickness is still 0.17.
    tiles.push(
        solid('tile' + i, {
            at: [0, 0.085 + i * 0.171, 0],
            shape,
            material: porcelain,
        })
    );
}

export default scene({objects: tiles, environment: studio()});
