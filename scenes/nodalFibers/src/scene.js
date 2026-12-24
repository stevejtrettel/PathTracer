import {lib, variety} from '../../../js/scenegen/index.js';
import {rose} from '../../shared/studies/rose.js';

// Five real fibers of y² = x²(1 + x) + t. The middle one has a node.
function fiber(i){
    const curve = variety('y^2 - x^2*(1 + x)', {level: 0.056*i});
    const strip = lib.box({halfSize: [1, 1.1, i === 0 ? 0.072 : 0.035]});
    return curve.shell(0.012).intersect(strip.translate([-0.23, 0, 0]))
        .translate([0.16, 0, 0.41*i]);
}

const fibers = [-2, -1, 0, 1, 2].map(fiber).reduce((a, b) => a.union(b));

export default rose('fibers', fibers, {height: 1.12, angle: 127});
