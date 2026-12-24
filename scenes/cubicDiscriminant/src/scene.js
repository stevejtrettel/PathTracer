import {lib, variety} from '../../../js/scenegen/index.js';
import {rose} from '../../shared/studies/rose.js';

// Repeated roots of t³ - 3yt² + 3xt - z. The triple roots trace (r², r, r³).
const sheet = variety('3*x^2*y^2 - 4*x^3 - 4*y^3*z - z^2 + 6*x*y*z').shell(0.009);
const crop = lib.ball({radius: 1.21});

export default rose('discriminant', sheet.intersect(crop), {height: 1.21, angle: 38});
