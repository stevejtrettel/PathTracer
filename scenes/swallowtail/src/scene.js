import {varieties, glsl} from '../../../js/scenegen/index.js';
import {discriminantStudy} from '../../shared/studies/discriminantStudy.js';

// For z < 0, exclude the double conjugate pair x = 0, y = z².
const realCut = glsl`min(-q.z, 0.7*(q.y - abs(q.x)))`;
export default discriminantStudy(varieties.swallowtail, {
    azimuth: 142, elevation: 39, roll: -8, height: 0.58, realCut,
});
