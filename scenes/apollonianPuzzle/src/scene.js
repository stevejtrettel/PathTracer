import {scene, solid, shapes, lit, knob} from '../../../js/scenegen/index.js';
import {descartesSeed, sphereLight} from '../../../js/presets/index.js';
import {
    bends as leftBends, stock, kerf, lift, inlay, tileFinish, tabletop, studio,
} from '../../shared/inlay/inlay.js';
import traySource from '../../shared/inlay/tray.glsl?raw';
import looseSource from './loose.glsl?raw';
import {missingPieces, scatter} from './pieces.js';

const complete = [-1.17, 0.41, 0];
const starting = [1.15, -0.30, 0];
const depth = knob('fullDepth', {
    type: 'int',
    label: 'Left generations',
    min: 0,
    max: 18,
    value: 10,
});
const bends = [-2, 3, 6, 7];
const assembledPaint = tileFinish([
    ['Raspberry', [0.74, 0.105, 0.245]],
    ['Cornflower', [0.078, 0.23, 0.66]],
    ['Apricot', [0.92, 0.43, 0.18]],
    ['Iris', [0.28, 0.12, 0.58]],
]);
const tilePaint = tileFinish([
    ['Amber', [0.87, 0.35, 0.044]],
    ['Rose', [0.51, 0.15, 0.18]],
    ['Sodalite', [0.024, 0.079, 0.32]],
    ['Pearl', [0.71, 0.76, 0.85]],
]);
const pieces = missingPieces(descartesSeed(bends), 3);
const placed = scatter(pieces, [complete, starting]);

// One distance function covers all 52 loose tiles. Only these two tables depend on the layout.
const tiles = placed.map(({x, y, radius}) => lit('vec3', [x, y, radius]));
// Descartes reflections can leave a tiny roundoff residual at zero.
const homes = placed.map(({home}) => lit('vec2', home.map(x => Math.abs(x) < 1e-12 ? 0 : x)));
const {tray, loose} = shapes(`${traySource}
const vec3 looseTiles[] = vec3[](${tiles.join(',\n')});
const vec2 homes[] = vec2[](${homes.join(',\n')});
${looseSource}`);

export default scene({
    objects: [
        inlay(tray, 'complete', depth, complete, -26, leftBends, assembledPaint),
        inlay(tray, 'starting', 0, starting, 24, bends, tilePaint),
        solid('pieces', {
            at: [0, 0, -0.084],
            shape: loose({stock, kerf, lift, bendScale: -bends[0]}),
            material: tilePaint,
        }),
        tabletop,
    ],
    lights: [
        sphereLight({name: 'key', at: [-4, 0.6, 4.5], radius: 2.1, power: 4.3, color: [1, 0.88, 0.73]}),
        sphereLight({name: 'rim', at: [2, 4, 2.8], radius: 1.05, power: 4, color: [1, 0.79, 0.57]}),
        sphereLight({name: 'fill', at: [4.5, -3, 2.4], radius: 1.8, power: 1.9, color: [0.78, 0.87, 1]}),
    ],
    sky: studio.sky,
    march: studio.march,
});
