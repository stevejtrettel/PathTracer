import {scene, solid, profile, knob} from '../../../js/scenegen/index.js';
import {oak, studio} from '../../../js/presets/index.js';

const footRadius = knob('footRadius', {
    label: 'Foot radius',
    min: 0.25,
    max: 0.63,
    value: 0.46,
});
const sweep = knob('sweep', {
    label: 'Sweep (degrees)',
    min: 45,
    max: 360,
    step: 1,
    value: 145,
});

// Draw the whole cross-section in the plane, including the foot.
const arc = profile.arc({radius: 1, halfAngle: 79})
    .rotate(-90)
    .translate([0, 1.09])
    .round(0.09);

const foot = profile.box({halfSize: [footRadius, 0.15], rounding: 0.05})
    .translate([0, -0.07]);
const section = arc.union(foot, {blend: 0.055});

// Give the drawings just enough depth to see them beside the two turns.
const outline = arc.extrude(0.065);
const drawing = section.extrude(0.065);
const partial = section.bend({radius: 0, angle: sweep}).rotateY(68);
const bowl = section.revolve();

const wood = oak({scale: 1.55, roughness: 0.25});

function stage(name, shape, x, lift = 0) {
    return solid(name, {
        at: [x, lift, 0],
        shape,
        material: wood,
    });
}

export default scene({
    objects: [
        stage('outline', outline, -3.68),
        stage('drawing', drawing, -1.23, 0.22),
        stage('partial', partial, 1.23, 0.22),
        stage('bowl', bowl, 3.68, 0.22),
    ],
    environment: studio({size: 1.9, color: [0.052, 0.105, 0.132]}),
});
