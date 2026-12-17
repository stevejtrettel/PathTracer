import {varieties, knob, lib} from '../../../js/scenegen/index.js';
import {curvatureStudy} from '../../shared/studies/curvatureStudy.js';

const level = knob('latticeLevel', {label: 'Level', min: -1.2, max: 1.2, value: 0.72});
export default curvatureStudy(varieties.schwarzP({level}).scale(1/4), lib.ball({radius: 1.5}));
