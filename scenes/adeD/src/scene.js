import {adeStudy} from '../../shared/studies/adeStudy.js';

// The two D4 examples differ by the sign of z³. D5 replaces it by z⁴.
export default adeStudy([
    {type: 'D4', signs: [1, 1], tilt: 66, yaw: -19},
    {type: 'D4', signs: [1, -1], tilt: 75, yaw: 20},
    {type: 'D5', signs: [1, -1], tilt: 84, yaw: 20},
], [0.55, 0.045, 0.015], {plinths: true});
