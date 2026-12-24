import {lib, variety} from '../../../js/scenegen/index.js';
import {rose} from '../../shared/studies/rose.js';

// The sheets cross along the x-axis between x = -1 and x = 1.
const sheet = variety('y^2 - 2*z^2*(1 - x^2 - z^2)');
const crop = lib.ball({radius: 1.32});

export default rose('pinches', sheet.shell(0.009).intersect(crop), {height: 0.74, angle: 22});
