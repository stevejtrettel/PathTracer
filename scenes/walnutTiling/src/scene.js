import {scene, solid, shapes, knob, trace, glsl} from '../../../js/scenegen/index.js';
import {walnut, metal, gloss, sphereLight, quadLight} from '../../../js/presets/index.js';
import source from '../../shared/tilings/relief.glsl?raw';

const {carving} = shapes(source);

const depth = knob('depth', {
    label: 'Carving depth',
    min: 0.005,
    max: 0.1,
    value: 0.045,
});
const width = knob('brassWidth', {
    label: 'Inlay half-width',
    min: 0,
    max: 0.041,
    value: 0.027,
});
const contrast = knob('grainContrast', {
    label: 'Grain contrast',
    min: 0.5,
    max: 2.5,
    value: 1.65,
});
const strength = knob('grainBump', {
    label: 'Grain bump',
    min: 0,
    max: 15,
    step: 0.5,
    value: 10,
});

const grain = walnut({
    scale: 0.81,
    ringsPerUnit: 19,
    figure: 1.55,
    offset: [0.19, -0.08, 0.12],
    textured: true,
    roughness: 0.32,
    bump: 1,
});

// The contrast knob stretches the grain color about a mid brown.
const wood = gloss({
    diffuse: glsl`clamp((${grain.surface.diffuse} - vec3(0.14, 0.058, 0.023))*${contrast}
        + vec3(0.15, 0.064, 0.025), vec3(0.02, 0.006, 0.002), vec3(0.6, 0.29, 0.11))`,
    bump: {pattern: grain.bump.pattern, depth: glsl`0.00042*${strength}`},
    gloss: 0.045,
    roughness: grain.surface.roughness,
});
const brass = metal({specular: [0.98, 0.54, 0.16], roughness: 0.23, gloss: 0.82});

export default scene({
    glsl: [glsl`
        // Brass runs along the pentagon edges and around the rim.
        bool brassInlay(vec3 point, float width){
            if(point.y < -0.00015 || width <= 0.0) return false;
            float r = length(point.xz);
            if(r >= 0.996) return abs(r - 1.032) < 0.006;
            H2Triangle t = h2Triangle(5, 4, 2);
            return h2LineDistance(h2Fold(h2Disk(point.xz), t), t.a) < width;
        }`],
    objects: [
        solid('panel', {
            shape: carving({depth}),
            material: wood.where(glsl`brassInlay(q, ${width})`, brass),
        }),
    ],
    lights: [
        quadLight({
            name: 'raking',
            at: [-0.5, 0.52, -2.7],
            u: [1.3, 0, 0],
            v: [0, 0.16, 0],
            power: 12,
            color: [1, 0.84, 0.65],
        }),
        sphereLight({at: [-3.8, 2.4, -1.6], radius: 0.82, power: 44, color: [1, 0.87, 0.69]}),
        quadLight({
            name: 'fill',
            at: [2.1, 0.85, 2.85],
            u: [1.3, 0, 0],
            v: [0, 0.8, 0],
            power: 5.8,
            color: [1, 0.91, 0.78],
        }),
        quadLight({
            name: 'window',
            at: [-1, 2, -3],
            u: [2.1, 0, 0],
            v: [0, 0.65, 0],
            power: 1.15,
            color: [1, 0.93, 0.83],
        }),
    ],
    environment: trace.halfSpace('floor', {
        at: [0, -0.21, 0],
        normal: [0, 1, 0],
        material: gloss({diffuse: [0.011, 0.022, 0.023], gloss: 0.025, roughness: 0.41}),
    }),
    sky: {type: 'gradient', top: [0.48, 0.55, 0.68], bottom: [0.12, 0.14, 0.19]},
    march: {epsilon: 0.00003, maxSteps: 400},
});
