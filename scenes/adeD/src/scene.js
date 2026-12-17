// The two D4 examples differ by the sign of z³. D5 replaces it by z⁴.
import {adeStudy} from '../../shared/studies/adeStudy.js';

export default adeStudy([
    {type: 'D4', signs: [1, 1], tilt: 64, yaw: 49},
    {type: 'D4', signs: [1, -1], tilt: 64, yaw: 49},
    {type: 'D5', signs: [1, -1], tilt: 64, yaw: 49},
], [0.58, 0.068, 0.036]);
