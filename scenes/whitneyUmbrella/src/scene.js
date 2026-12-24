import {lib, varieties} from '../../../js/scenegen/index.js';
import {rose} from '../../shared/studies/rose.js';

// Below the pinch only the handle remains.
const umbrella = varieties.whitneyUmbrella().scale(1 / 1.85).shell(0.009);
const crop = lib.ball({radius: 1}).translate([0, 0.22, 0]);

export default rose('umbrella', umbrella.intersect(crop), {height: 0.78, angle: 54});
