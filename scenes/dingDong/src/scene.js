import {lib, varieties} from '../../../js/scenegen/index.js';
import {rose} from '../../shared/studies/rose.js';

const scale = 1.24;
const bell = varieties.dingdong().rotateX(-90).scale(scale);

// At depth d below the node, the skirt has squared radius d²(1 + d/scale).
const depth = 1.02;
const crop = lib.ball({radius: depth*Math.sqrt(2 + depth/scale)});

export default rose('bell', bell.shell(0.009).intersect(crop), {height: depth + 0.16});
