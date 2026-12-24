import {varieties} from '../../../js/scenegen/index.js';
import {discriminantStudy} from '../../shared/studies/discriminantStudy.js';

export default discriminantStudy(varieties.kolibri, {
    azimuth: 22, elevation: 28, roll: 18, height: 0.48,
});
