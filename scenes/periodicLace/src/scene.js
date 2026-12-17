import {varieties, knob} from '../../../js/scenegen/index.js';
import {minimalStudy} from '../../shared/minimalSurfaces/minimalStudy.js';

// Fourier approximations. Level is measured in each formula's own units.
const scale = knob('cellScale', {label: 'Cell scale', min: 1/8, max: 1/3, step: 0.001, value: 1/5.2});
const level = knob('isoLevel', {label: 'Level', min: -0.9, max: 0.9, value: 0});

export default minimalStudy([
    {formula: varieties.neovius, scale, level, tilt: 32, yaw: 23},
    {formula: varieties.iwp, scale, level, tilt: 32, yaw: 23},
    {formula: varieties.fischerKochS, scale, level, tilt: 32, yaw: 23},
    {formula: varieties.lidinoid, scale, level, tilt: 32, yaw: 23},
], [0.27, 0.067, 0.21]);
