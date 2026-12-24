import {scene, solid, lib, knob, glsl} from '../../../js/scenegen/index.js';
import {gloss, metal, metals, windowRoom, walnut} from '../../../js/presets/index.js';

const azimuth = knob('longitude', {
    label: 'Longitude',
    min: -180,
    max: 180,
    value: 32,
});
const latitude = knob('latitude', {
    label: 'Latitude',
    min: -90,
    max: 90,
    value: 42,
});
const radius = knob('capRadius', {
    label: 'Cap radius',
    min: 5,
    max: 45,
    value: 20,
});

const tilt = knob('gridTilt', {
    label: 'Grid tilt',
    min: -90,
    max: 90,
    value: 38,
});
const divisions = knob('divisions', {
    label: 'Latitude intervals',
    type: 'int',
    min: 4,
    max: 24,
    step: 2,
    value: 10,
});

const enamel = normal => gloss({
    diffuse: [0.014, 0.087, 0.126],
    gloss: 0.075,
    roughness: 0.19,
})
    .where(glsl`net(${normal}).x < 0.085`, gloss({diffuse: [0.16, 0.49, 0.47]}))
    .where(glsl`net(${normal}).y < 0.085`, gloss({diffuse: [0.74, 0.61, 0.37]}))
    .where(glsl`cap(${normal}) > 0.0`, gloss({diffuse: [0.94, 0.19, 0.034]}))
    .where(glsl`abs(cap(${normal})) < 0.016`, metal({
        specular: metals.gold,
        roughness: 0.22,
    }));

export default scene({
    glsl: [glsl`
        float cap(vec3 n){
            float a = radians(${azimuth}), b = radians(${latitude});
            vec3 pole = vec3(cos(a)*cos(b), sin(a)*cos(b), sin(b));
            return radians(${radius}) - acos(clamp(dot(n, pole), -1.0, 1.0));
        }
        // Rotate the grid on the normal sphere, leaving the cap fixed.
        vec2 net(vec3 n){
            float a = radians(${tilt});
            n.yz = mat2(cos(a), sin(a), -sin(a), cos(a))*n.yz;
            float u = length(n.xy) < 1e-6 ? 0.0 : atan(n.y, n.x);
            float v = acos(clamp(n.z, -1.0, 1.0));
            return abs(sin(float(${divisions})*vec2(u, v)));
        }
    `],
    objects: [
        solid('ring', {
            at: [-1.1, 1.46, 0],
            shape: lib.torus({ringRadius: 1, tubeRadius: 0.46}),
            // Subtract the nearest point on the central circle to get the tube normal.
            material: enamel(glsl`normalize(q - vec3(normalize(q.xy), 0.0))`),
        }),
        solid('sphere', {
            at: [1.55, 1, 0.12],
            shape: lib.ball({radius: 1}),
            material: enamel(glsl`normalize(q)`),
        }),
    ],
    environment: windowRoom({table: walnut({scale: 1.5}), size: 1.7, windowZ: 1.4, power: 8}),
});
