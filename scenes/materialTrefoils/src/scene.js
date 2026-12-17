import {lib} from '../../../js/scenegen/index.js';
import {materialStudy} from '../../shared/studies/materialStudy.js';

const trefoil = lib.torusKnot({
    ringRadius: 0.435,
    orbitRadius: 0.184,
    tubeRadius: 0.105,
    turns: 2,
    twists: 3,
}).rotate([0, 1, 0], 30).rotate([1, 0, 0], 90);

export default materialStudy(trefoil, 0.3);
