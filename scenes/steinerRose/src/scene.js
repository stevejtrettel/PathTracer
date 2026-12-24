import {lib, varieties} from '../../../js/scenegen/index.js';
import {rose} from '../../shared/studies/rose.js';

// The same shell continues along all three axes beyond the pinch points.
const roman = varieties.romanSurface().scale(1.6).shell(0.0065);
const crop = lib.ball({radius: 12});

export default rose('steiner', roman.intersect(crop), {height: 2.1, angle: 29});
