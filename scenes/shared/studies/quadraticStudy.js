import {scene, surface, lib, knob, glsl} from '../../../js/scenegen/index.js';
import {julia, mandelbrot, light} from '../../../js/presets/index.js';

// The two portraits differ only in which coordinate varies across the plane.
export function quadraticStudy(parameterPlane){
    const center = knob('planeCenter', {
        type: 'vec2',
        label: 'Center',
        min: -2,
        max: 2,
        step: 0.0001,
        value: parameterPlane ? [-0.52, 0] : [0, 0],
    });
    const zoom = knob('planeZoom', {
        label: 'Zoom (powers of 2)',
        min: -1,
        max: 12,
        value: 0,
    });
    const iterations = knob('orbitLimit', {
        type: 'int',
        label: 'Iterations',
        min: 1,
        max: 768,
        value: 180,
    });
    const density = knob('bandDensity', {
        label: 'Band density',
        min: 0.01,
        max: 0.5,
        value: 0.13,
    });
    const trap = knob('showTrap', {label: 'Orbit trap', type: 'bool', value: false});
    const point = glsl`${center} + q.xy*exp2(-${zoom})`;
    const orbit = parameterPlane ? mandelbrot(point, iterations) : julia(
        point,
        knob('juliaC', {
            type: 'vec2',
            label: 'Parameter c',
            min: -2,
            max: 2,
            step: 0.0001,
            value: [-0.8, 0.156],
        }),
        iterations,
    );
    const palette = glsl`
        vec3 orbitPaint(QuadraticOrbit o){
            float t = ${density}*o.smoothSteps;
            if(${trap}) t = -${density}*log2(max(o.trap, 1.e-8));
            else if(!o.escaped) return vec3(0.003, 0.006, 0.017);
            float wave = 0.5 + 0.5*cos(2.*PI*(t + 0.17));
            vec3 blue = mix(vec3(0.005, 0.016, 0.07), vec3(0.025, 0.55, 0.68), wave*wave);
            return mix(blue, vec3(1.6, 0.78, 0.25), pow(wave, 12.));
        }
    `;
    const paint = light({emit: glsl`orbitPaint(${orbit})`});
    return scene({
        objects: [
            surface('portrait', {
                shape: lib.halfSpace({normal: [0, 0, 1]}),
                front: paint,
                back: paint,
            }),
        ],
        sky: {type: 'solid', color: [0, 0, 0]},
        glsl: [palette],
    });
}
