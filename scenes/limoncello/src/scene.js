// January 2, 2021 · 4d569ab5. The original reused a single vermouth
// bottle at four different locations during each distance evaluation.
import {scene} from '../../../js/scenegen/index.js';
import {barRoom, winterLights, bottle, tumbler, gin, campari, vermouth, shot} from '../../bar.js';

export default scene({
    objects: [
        bottle('gin', 6, -4.5, gin),
        bottle('campari', 3, -9, campari),
        bottle('violet', 10, -7, {...campari, absorb: [0.2, 1.6, 0.2]}),
        bottle('limoncello', 7, -9, {...campari, baseHeight: 2.5, absorb: [0.1, 0.1, 0.8]}),
        ...[[1,-8], [9,-12], [-2,-9], [-4,-6]].map(([x,z], i) => bottle('vermouth'+i, x, z, vermouth)),
        tumbler('negroni', -1, -5),
        tumbler('secondDrink', 2, -3),
        tumbler('violetShot', 10, -3, {...shot, absorb: [0.1, 0.8, 0.1]}),
        tumbler('ginShot', 11, -5, {...shot, absorb: [0.08, 0.04, 0]}),
    ],
    lights: winterLights(),
    environment: barRoom(),
});
