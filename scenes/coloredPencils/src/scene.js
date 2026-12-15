import {scene, solid, lib, glsl, knob} from '../../../js/scenegen/index.js';
import {gloss, matte, maple, studio} from '../../../js/presets/index.js';

const coreRadius = knob('coreRadius', {
    label: 'Core radius',
    min: 0.045,
    max: 0.24,
    step: 0.005,
    value: 0.13,
});
const polish = knob('lacquerRoughness', {
    label: 'Lacquer roughness',
    min: 0.025,
    max: 0.6,
    step: 0.005,
    value: 0.14,
});

// Sharpen a round pencil, then lay it along the x axis.
const barrel = lib.cylinder({radius: 0.34, halfHeight: 5, rounding: 0.01});
const point = lib.cone({radiusLow: 2.03, radiusHigh: 0.03, halfHeight: 5});
const shaft = barrel.intersect(point).rotateZ(-90);

// The sharpener exposes wood just beneath the paint and pigment at the center.
const radius = glsl`length(q.yz)`;
const wood = maple({figure: 0.2, roughness: 0.48});

function pencil(name, x, z, color) {
    const lacquer = gloss({diffuse: color, roughness: polish});
    const pigment = matte({diffuse: color});
    const finish = lacquer
        .where(glsl`${radius} < 0.335`, wood)
        .where(glsl`${radius} < ${coreRadius}`, pigment);
    return solid(name, {
        at: [x, 0.34, z],
        shape: shaft,
        material: finish,
    });
}

export default scene({
    objects: [
        pencil('coral', -0.5, -1.52, [0.86, 0.043, 0.025]),
        pencil('saffron', 0.15, -0.76, [0.98, 0.46, 0.014]),
        pencil('jade', 0.5, 0, [0.024, 0.46, 0.235]),
        pencil('blue', 0, 0.76, [0.022, 0.17, 0.71]),
        pencil('violet', -0.7, 1.52, [0.29, 0.042, 0.57]),
    ],
    environment: studio({size: 1.25, color: [0.4, 0.365, 0.315]}),
});
