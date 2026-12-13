// A ring cyclide with both families of principal circles in gold.
import {scene, solid, varieties, knob, glsl, choose} from '../../../js/scenegen/index.js';
import {gloss, metal, metals, sphereLight, grid, checker} from '../../../js/presets/index.js';

// Keep c < mu < a so the two circle coordinates are regular.
const c = knob('focalDistance', {label: 'Focal distance', min: 0, max: 0.4, step: 0.005, value: 0.34});
const mu = knob('tubeSize', {label: 'Tube size', min: 0.43, max: 0.76, step: 0.005, value: 0.52});
const along = knob('meridians', {label: 'Meridians', type: 'int', min: 4, max: 48, step: 2, value: 24});
const around = knob('parallels', {label: 'Parallels', type: 'int', min: 2, max: 24, step: 2, value: 10});
const width = knob('inlayWidth', {label: 'Gold width', min: 0, max: 0.09, step: 0.001, value: 0.035});

export default scene({
    glsl: [glsl`
        // Recover the two angles directly from the hit on the quartic.
        // The focal ellipse has semimajor axis 1. At c = 0 these reduce
        // to longitude and the angle round a circular tube.
        vec2 cyclideTile(vec3 p){
            float b2 = 1.0 - ${c}*${c};
            float b = sqrt(b2);
            vec2 h = vec2(p.x - ${c}*${mu}, b*p.y);
            float u = atan(h.y, h.x);
            float v = atan(b*p.z, b2 - length(h));
            return vec2(float(${along})*u, float(${around})*v)/(2.0*PI);
        }

        bool gilded(vec2 tile){
            vec2 d = abs(fract(tile + 0.5) - 0.5);
            return ${grid(glsl`tile`, {width})} || d.x + d.y < 3.5*${width};
        }

        vec3 glaze(vec2 tile){
            vec3 blue = vec3(0.009, 0.055, 0.16);
            vec3 green = vec3(0.012, 0.34, 0.32);
            float t = 0.5 + 0.5*cos(4.0*PI*(floor(tile.y)+0.5)/float(${around}));
            vec3 dye = mix(blue, green, t);
            return ${checker(glsl`tile`)} ? dye : vec3(0.91,0.78,0.56);
        }
    `],
    objects: [
        solid('porcelain', {
            at: [c, 0, 0],
            rotate: {axis: [1,0,0], angle: 49},
            shape: varieties.dupinCyclide({params: {a: 1, c, mu}}),
            bound: glsl`length(q) - (1.01 + ${mu} + ${c})`,
            material: choose(
                [glsl`gilded(cyclideTile(q))`, metal({specular: metals.gold, gloss: 0.67, roughness: 0.19})],
                gloss({diffuse: glsl`glaze(cyclideTile(q))`, gloss: 0.09, roughness: 0.11}),
            ),
        }),
    ],
    sky: {type: 'gradient', top: [0.21,0.3,0.39], bottom: [0.014,0.024,0.046]},
    lights: [
        sphereLight({name: 'key', at: [-3,4,4], radius: 2.2, power: 5, color: [1,0.92,0.8]}),
        sphereLight({name: 'rim', at: [2,5.8,-3], radius: 2, power: 10, color: [0.66,0.84,1]}),
        sphereLight({name: 'fill', at: [3,-3.5,3], radius: 1.8, power: 2.2}),
    ],
    march: {epsilon: 0.000045, maxSteps: 450},
});
