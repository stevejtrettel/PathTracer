import {shapes} from '../../../js/scenegen/index.js';
import {balls, contacts} from './necklace.js';
import helpers from './pearls.glsl?raw';

const array = rows => rows
    .map(row => 'vec' + row.length + '(' + row.map(x => x.toFixed(12)).join(',') + ')')
    .join(',\n');

// Prepend the necklace data and helpers to a shape's source.
export function necklaceShapes(source){
    const data = helpers
        .replace('MIRRORS', array(balls))
        .replace('CONTACTS', array(contacts));
    return shapes(data + '\n' + source);
}
