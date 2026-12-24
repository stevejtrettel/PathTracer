import {varieties, glsl} from '../../../js/scenegen/index.js';
import {discriminantStudy} from '../../shared/studies/discriminantStudy.js';

// Exclude the negative half-axes at z = 0. Within the window
// |u| and |v| are below 4.5, so x and y are at least -9|z|.
const realCut = glsl`(-min(q.x, q.y) - 9.0*abs(q.z))*0.11`;

export default discriminantStudy(varieties.hyperbolicUmbilic, {
    azimuth: 159, elevation: 28, roll: -16, height: 0.32, realCut,
});
