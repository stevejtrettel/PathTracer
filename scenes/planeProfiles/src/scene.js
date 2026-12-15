import {scene, solid, profile, knob} from '../../../js/scenegen/index.js';
import {gloss, studio} from '../../../js/presets/index.js';

const sides = knob('sides', {
    label: 'Polygon sides',
    type: 'int',
    min: 3,
    max: 12,
    step: 1,
    value: 6,
});
const stroke = knob('stroke', {
    label: 'Stroke radius',
    min: 0.035,
    max: 0.26,
    step: 0.005,
    value: 0.16,
});

const circle = profile.circle({radius: 0.83});
const rectangle = profile.box({halfSize: [0.88, 0.64], rounding: 0.13}).rotate(12);
const triangle = profile.triangle({a: [-0.94, -0.68], b: [0.9, -0.68], c: [0.22, 0.95]});
const polygon = profile.polygon({sides, radius: 0.96});

// The two open curves need a stroke before they can become tiles.
const segment = profile.segment({a: [-0.7, -0.46], b: [0.7, 0.46]}).round(stroke);
const arc = profile.arc({radius: 0.66, halfAngle: 126}).rotate(153).round(stroke);

const teal = gloss({diffuse: [0.012, 0.27, 0.28]});
const coral = gloss({diffuse: [0.75, 0.08, 0.045]});
const honey = gloss({diffuse: [0.89, 0.4, 0.035]});

function tile(name, outline, material, x, z) {
    return solid(name, {
        at: [x, 0.11, z],
        shape: outline.extrude(0.11, {rounding: 0.02}).rotateX(-90),
        material,
    });
}

export default scene({
    objects: [
        tile('circle', circle, coral, -2.33, -1.33),
        tile('rectangle', rectangle, honey, 0, -1.33),
        tile('triangle', triangle, teal, 2.33, -1.33),
        tile('polygon', polygon, teal, -2.33, 1.27),
        tile('segment', segment, coral, 0, 1.27),
        tile('arc', arc, honey, 2.33, 1.27),
    ],
    environment: studio({size: 1.55, color: [0.26, 0.225, 0.19]}),
});
