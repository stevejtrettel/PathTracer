import {varieties} from '../../../js/scenegen/index.js';
import {discriminantStudy} from '../../shared/studies/discriminantStudy.js';

export default discriminantStudy(varieties.cuspidalEdge, {
    azimuth: -73, elevation: 33, roll: -16, height: 0.18,
});
