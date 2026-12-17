import {lib} from '../../../js/scenegen/index.js';
import {materialStudy} from '../../shared/studies/materialStudy.js';

const bowl = lib.ball({radius: 0.68}).translate([0, 0, 0.67]);
const dish = lib.box({halfSize: [0.53, 0.53, 0.075]})
    .round(0.096)
    .subtract(bowl)
    .round(0.018);

export default materialStudy(dish, 0.19);
