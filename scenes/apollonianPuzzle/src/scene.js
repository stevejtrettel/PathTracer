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

// Each third entry is the key used to save that color.
const assembledPaint = tileFinish([
    ['Celadon', [0.042, 0.34, 0.295], 'Raspberry'],
    ['Midnight', [0.008, 0.042, 0.092], 'Cornflower'],
    ['Ivory', [0.84, 0.72, 0.49], 'Apricot'],
    ['Ochre', [0.56, 0.23, 0.043], 'Iris'],
]);
const tilePaint = tileFinish([
    ['Amber', [0.72, 0.28, 0.047]],
    ['Rose', [0.49, 0.064, 0.025]],
    ['Sodalite', [0.013, 0.082, 0.126]],
    ['Pearl', [0.84, 0.71, 0.52]],
]);

// Three generations give 4 + 12 + 36 loose pieces.
const pieces = missingPieces(descartesSeed(bends), 3);
const placed = scatter(pieces, [complete, starting]);

// Keep each piece paired with its position in the assembled tray.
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
        sphereLight({
            name: 'key',
            at: [-4, 0.6, 4.5],
            radius: 1.7,
            power: 6.5,
            color: [1, 0.88, 0.73],
        }),
        sphereLight({
            name: 'rim',
            at: [2, 4, 2.8],
            radius: 1.05,
            power: 4,
            color: [1, 0.79, 0.57],
        }),
        sphereLight({
            name: 'fill',
            at: [4.5, -3, 2.4],
            radius: 1.8,
            power: 1.2,
            color: [0.78, 0.87, 1],
        }),
    ],
    sky: {type: 'gradient', top: [0.23, 0.28, 0.36], bottom: [0.045, 0.03, 0.024]},
    march: studio.march,
});
