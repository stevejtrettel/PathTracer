import {varieties, knob} from '../../../js/scenegen/index.js';
import {minimalStudy} from '../../shared/minimalSurfaces/minimalStudy.js';

const catenoidScale = knob('catenoidScale', {label: 'Catenoid scale', min: 1/8, max: 1/1.5, step: 0.001, value: 1/2.5});
const helicoidScale = knob('helicoidScale', {label: 'Helicoid scale', min: 1/8, max: 1/1.5, step: 0.001, value: 1/5.6});

export default minimalStudy([
    {formula: varieties.catenoid, scale: catenoidScale, tilt: 67, yaw: 0},
    {formula: varieties.helicoid, scale: helicoidScale, tilt: 69, yaw: 25},
], [0.025, 0.32, 0.34]);
