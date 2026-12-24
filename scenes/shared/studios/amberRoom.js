import {trace} from '../../../js/scenegen/index.js';
import {windowRoom, sphereLight, walnut, matte} from '../../../js/presets/index.js';

export function amberRoom(table){
    const timber = walnut({scale: 1.15, roughness: 0.29});
    const room = windowRoom({
        table: table ?? timber, size: 1, windowZ: -1.3, power: 7, fill: 1.6,
    });
    room.lights.push(sphereLight({
        name: 'sun', at: [-4.7, 4.1, -2.8], radius: 0.46, power: 110, color: [1, 0.8, 0.53],
    }));
    room.environment.push(
        trace.box('wall', {
            at: [0, 3, -3.65], halfSize: [8, 3, 0.05],
            material: matte({diffuse: [0.043, 0.083, 0.085]}),
        }),
        trace.box('sill', {at: [0, 0.13, -3.43], halfSize: [8, 0.13, 0.16], material: timber}),
        ...[-2.8, -1.95, 1.95, 2.8].map((x, i) => trace.box('trim' + i, {
            at: [x, 2.4, -3.55], halfSize: [0.036, 2.4, 0.055], material: timber,
        })),
    );
    return room;
}
