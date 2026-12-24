import {variety, glsl} from '../../../js/scenegen/index.js';
import {discriminantStudy} from '../../shared/studies/discriminantStudy.js';

export default discriminantStudy(() => variety('x^2 - y^2*z'), {
    azimuth: 5, elevation: 57, roll: -21, height: 0.54, realCut: glsl`-q.z`,
});
