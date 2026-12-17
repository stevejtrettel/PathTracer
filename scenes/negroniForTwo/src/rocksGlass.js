// A rocks glass drawn in [radius, height]. Keep the inside profile
// for the liquid so it always fits, even after changing the taper.
import {lib, profile} from '../../../js/scenegen/index.js';

const radius = 1.02;
const bandHeight = 0.66;
const flare = 3; // degrees from vertical

// Tilt the side of a tall rectangle, then trim it at the foot and rim.
function side(r, angle){
    return profile.box({halfSize: [r, 2]})
        .rotate(-angle)
        .translate([0, bandHeight]);
}

const outside = side(radius, flare)
    .intersect(profile.box({halfSize: [1.3, 1.02]}).translate([0, 1.08]), {blend: 0.055});
const foot = profile.circle({radius: 0.085}).translate([0.88, 0.085]);
const blank = outside.union(foot, {blend: 0.035}).revolve();

// The steeper inside makes the lip thinner than the engraved wall.
const inside = side(0.92, flare + 1.6)
    .intersect(profile.box({halfSize: [1.3, 1.2]}).translate([0, 1.48]), {blend: 0.14});
const cavity = inside.revolve();

// One diagonal mirrored into an X, repeated vertically, then folded
// around the glass. Match the pitch to the chord at mid-band.
function diamondCut(shape, depth){
    const sectors = 18;
    const pitch = 2*radius*Math.sin(Math.PI/sectors);
    const cutter = lib.halfSpace({normal: [0, Math.SQRT1_2, -Math.SQRT1_2]})
        .mirror('yz')
        .repeat({spacing: pitch, limit: [0, 1, 0]})
        .radial(sectors)
        .translate([0, bandHeight, 0]);
    return shape.engrave(cutter, {width: 0.056, depth});
}

export function rocksGlass(depth){
    return diamondCut(blank, depth).subtract(cavity, {blend: 0.022});
}

export function pour(level){
    // Blend the waterline into a thin ring just outside the cavity
    // to give the drink a small meniscus where it meets the glass.
    const angle = (flare + 1.6)*Math.PI/180;
    const rim = 0.92/Math.cos(angle) + (level - bandHeight)*Math.tan(angle);
    const meniscus = profile.circle({radius: 0.045}).translate([rim + 0.025, level]);
    const fill = profile.box({halfSize: [1.3, level]})
        .union(meniscus, {blend: 0.05});
    return inside.intersect(fill).revolve();
}
