import {shapes} from '../../../js/scenegen/index.js';
import {balls,contacts} from './necklace.js';
import helpers from './pearls.glsl?raw';

const array = rows=>rows.map(row=>'vec'+row.length+'('+row.map(x=>x.toFixed(12)).join(',')+')').join(',\n');
export function necklaceShapes(source){
    return shapes(helpers.replace('MIRRORS',array(balls)).replace('CONTACTS',array(contacts))+'\n'+source);
}
