// x² + y² - z² = level. Only the middle level moves.
import {adeStudy} from '../../shared/studies/adeStudy.js';

export default adeStudy([
    {type: 'A1', fixedLevel: -0.115, tilt: 67, yaw: 0},
    {type: 'A1', tilt: 67, yaw: 0},
    {type: 'A1', fixedLevel: 0.115, tilt: 67, yaw: 0},
], [0.15,0.07,0.33]);
