// A node, a cusp and a split A3.
import {adeStudy} from '../../shared/studies/adeStudy.js';

export default adeStudy([
    {type: 'A1', tilt: 68, yaw: 0},
    {type: 'A2', tilt: 70, yaw: 0},
    {type: 'A3', signs: [-1, 1], tilt: 84, yaw: 72},
], [0.006, 0.19, 0.19], {plinths: true});
