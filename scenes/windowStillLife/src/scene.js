import {scene, solid, lib} from '../../../js/scenegen/index.js';
import {
    stoneware,
    glass,
    metal,
    metals,
    maple,
    walnut,
    windowRoom,
} from '../../../js/presets/index.js';

// Keep a slice of a sphere between y = -1.39 and -0.31.
// Lift the inner sphere a little to leave a sturdy base under the thin rim.
const slice = lib.box({halfSize: [1.5, 0.54, 1.5]}).translate([0, -0.85, 0]);
const hollow = lib.ball({radius: 1.43}).translate([0, 0.07, 0]);
const bowl = lib.ball({radius: 1.46}).intersect(slice).subtract(hollow).round(0.01);

// Drill a short cylinder all the way through, then soften both rims.
const band = lib
    .cylinder({radius: 0.52, halfHeight: 0.105, rounding: 0})
    .subtract(lib.cylinder({radius: 0.45, halfHeight: 0.2, rounding: 0}))
    .round(0.018);

// Tip a tapered cone just past horizontal so its whole side rests on the table.
const length = 3.86,
    handle = 0.045,
    tip = 0.015,
    rounding = 0.006;
const tilt = Math.atan((handle - tip) / length);
const center = ((handle + tip) / 2) * Math.cos(tilt) + rounding;
const stick = lib
    .cone({halfHeight: length / 2, radiusLow: handle, radiusHigh: tip})
    .rotate([0, 0, 1], -90 - (tilt * 180) / Math.PI)
    .round(rounding);

function chopstick(name, z, angle) {
    return solid(name, {
        at: [-0.33, center, z],
        rotate: {axis: [0, 1, 0], angle},
        shape: stick,
        material: maple({scale: 0.65, offset: [0, 0, z]}),
    });
}

export default scene({
    objects: [
        // Rounding extends the foot 0.01 below the original slice.
        solid('bowl', {
            at: [-0.81, 1.4, -0.28],
            shape: bowl,
            material: stoneware({grains: 19, iron: 0.23, gloss: 0.085, roughness: 0.18}),
        }),
        solid('band', {
            at: [0.52, 0.123, 0.7],
            shape: band,
            material: metal({specular: metals.brass, roughness: 0.16}),
        }),
        solid('marble', {
            at: [1.48, 0.61, -0.16],
            shape: lib.ball({radius: 0.61}),
            material: glass({ior: 1.52, tint: [0.045, 0.52, 0.46], depth: 1}),
        }),
        chopstick('farStick', 1.35, -15),
        chopstick('nearStick', 1.54, -14),
    ],
    environment: windowRoom({
        table: walnut({scale: 1.75, roughness: 0.24, textured: true, bump: 0.0015}),
        windowZ: 1.8,
        fill: 1.6,
    }),
});
