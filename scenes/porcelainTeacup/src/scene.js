import {scene, solid, profile, glsl, knob, material} from '../../../js/scenegen/index.js';
import {celadon, metal, metals, backlitTable} from '../../../js/presets/index.js';

const transmission = knob('transmission', {
    label: 'Transmission',
    value: 0.8,
});
const width = knob('rimWidth', {
    label: 'Gold rim width',
    min: 0,
    max: 0.105,
    step: 0.001,
    value: 0.085,
});

// Keep the crackled glaze as light starts to pass through the porcelain.
const glaze = celadon({cells: 3.6, roughness: 0.12});
const porcelain = glaze.with({
    ior: 1.4, scatter: 1,
    transmit: transmission,
    meanFreePath: 0.045,
});

// Measure down from the lip so the gold wraps over both sides of the rim.
const lip = 1.11;
const rim = glsl`q.y > ${lip} - ${width}`;
const gold = metal({specular: metals.gold, roughness: 0.13});
const gilding = material({surface: gold.surface, medium: porcelain.medium});
const gilded = porcelain.where(rim, gilding);

const wall = profile.arc({radius: 1, halfAngle: 90})
    .rotate(-90)
    .translate([0, lip - 0.03])
    .round(0.03);
const foot = profile.circle({radius: 0.08}).translate([0.34, 0.08]);
const handle = profile.arc({radius: 0.29, halfAngle: 102})
    .rotate(-18)
    .round(0.055)
    .extrude(0.075, {rounding: 0.05})
    .translate([0.97, 0.66, 0]);
const cup = wall.union(foot, {blend: 0.04}).revolve()
    .union(handle, {blend: 0.035});

function sample(name, x, material) {
    return solid(name, {
        at: [x, 0, 0],
        shape: cup,
        material,
    });
}

export default scene({
    march: {interior: 'march'},
    objects: [
        sample('opaque', -2.57, glaze),
        sample('translucent', 0, porcelain),
        sample('gilded', 2.57, gilded),
    ],
    environment: backlitTable(),
});
