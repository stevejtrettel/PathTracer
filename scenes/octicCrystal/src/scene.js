import {scene, surface, lib, varieties, glsl, knob} from '../../../js/scenegen/index.js';
import {gloss, sphereLight} from '../../../js/presets/index.js';

// Color both sides of the sheet by position around its central opening.
const saturation = knob('saturation', {
    label: 'Glaze saturation', min: 0, max: 1.6, step: 0.01, value: 1.42,
});
const pigment = glsl`
    vec3 octicColor(vec3 p){
        vec2 uv = smoothstep(vec2(-1.), vec2(1.), p.xy);
        vec3 lower = mix(vec3(.25, .46, .84), vec3(.64, .42, .85), uv.x);
        vec3 upper = mix(vec3(.12, .68, .75), vec3(.68, .90, .72), uv.x);
        vec3 base = mix(lower, upper, uv.y);
        vec3 color = mix(base, vec3(.48, .92, .65), .72*smoothstep(.85, 1.6, abs(p.z)));
        float gray = dot(color, vec3(0.213, 0.715, 0.072));
        return clamp(mix(vec3(gray), color, ${saturation}), 0.0, 1.0);
    }
`;

const glaze = gloss({
    diffuse: glsl`octicColor(q)`,
    gloss: 0.09,
    roughness: 0.085,
});

export default scene({
    glsl: [pigment],
    objects: [
        surface('octic', {
            shape: varieties.endrassOctic({view: 'affine'}),
            clip: lib.ball({radius: 12}),
            front: glaze,
            back: glaze,
        }),
    ],

    lights: [
        sphereLight({name: 'key', at: [-4, 4, 5], radius: 2.3, power: 5}),
        sphereLight({name: 'rim', at: [4, 5, 5], radius: 1.8, power: 4}),
        sphereLight({name: 'fill', at: [4, -3, 5], radius: 2, power: 3}),
    ],

    sky: {type: 'solid', color: [0.22, 0.2, 0.18]},
    march: {epsilon: 0.0001},
});
