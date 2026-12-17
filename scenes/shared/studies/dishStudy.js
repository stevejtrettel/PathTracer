import {scene, solid, lib, trace} from '../../../js/scenegen/index.js';
import {matte, sphereLight} from '../../../js/presets/index.js';

// A shallow dish shared by the finish, fracture, modifier and porcelain studies.
const bowl = lib.ball({radius: 0.68}).translate([0, 0, 0.67]);
export const dish = lib.box({halfSize: [0.53, 0.53, 0.075]})
    .round(0.096)
    .subtract(bowl)
    .round(0.018);

// The first three dishes form one row and the rest are centered in a second row.
export function dishStudy(samples) {
    return scene({
        objects: samples.map((material, i) => solid('dish' + i, {
            at: [(i < 3 ? i - 1 : i - (samples.length + 2)/2)*1.49, i < 3 ? 0.745 : -0.745, 0.19],
            shape: dish,
            material,
        })),
        lights: [
            sphereLight({name: 'key', at: [-4, -2, 4], radius: 1.5, power: 7, color: [1, 0.93, 0.83]}),
            sphereLight({name: 'rim', at: [4, 3, 3], radius: 1.35, power: 6, color: [0.77, 0.88, 1]}),
        ],
        environment: trace.halfSpace('paper', {
            normal: [0, 0, 1],
            material: matte({diffuse: [0.068, 0.061, 0.055]}),
        }),
        sky: {type: 'gradient', top: [0.56, 0.63, 0.74], bottom: [0.21, 0.18, 0.16]},
        march: {epsilon: 0.00008},
    });
}
