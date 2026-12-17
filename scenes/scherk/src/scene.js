import {varieties, knob} from '../../../js/scenegen/index.js';
import {minimalStudy} from '../../shared/minimalSurfaces/minimalStudy.js';

const scherkFirstScale = knob('scherkFirstScale', {label: 'First surface scale', min: 1/8, max: 1/1.5, step: 0.001, value: 1/5.6});
const scherkSecondScale = knob('scherkSecondScale', {label: 'Second surface scale', min: 1/8, max: 1/1.5, step: 0.001, value: 1/5.3});

export default minimalStudy([
    {formula: varieties.scherkFirst, scale: scherkFirstScale, tilt: 54, yaw: 26},
    {formula: varieties.scherkSecond, scale: scherkSecondScale, tilt: 73, yaw: 12},
], [0.55, 0.075, 0.035]);
