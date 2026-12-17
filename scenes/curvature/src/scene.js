import {varieties, knob} from '../../../js/scenegen/index.js';
import {curvatureStudy} from '../../shared/studies/curvatureStudy.js';

// At zero focal distance the cyclide becomes a torus.
const c = knob('focalDistance', {label: 'Focal distance', max: 0.47, value: 0.28});
export default curvatureStudy(varieties.dupinCyclide({params: {c}}));
