// Include complexDynamics in scene.glsl when using these expressions.
// A juliaStack shape already includes it.
import complexDynamics from '../../glsl/library/shapes/sdf/fractals/dynamics.glsl?raw';
import {glsl, lit, lib, fail, take, REQUIRED} from '../scenegen/index.js';

export {complexDynamics};

function budget(n){
    if(n?.__knob ? n.type !== 'int' || n.min < 1 : !Number.isInteger(n) || n < 1){
        fail('Dynamics iterations must be a positive integer or an integer knob with a positive minimum');
    }
    return n?.__knob ? n : glsl([lit('int', n)]);
}

export function julia(z, c, iterations = 128){
    lit('vec2',z); lit('vec2',c);
    return glsl`quadraticOrbit(${z}, ${c}, ${budget(iterations)})`;
}

export function mandelbrot(c, iterations = 128){
    return julia([0,0], c, iterations);
}

export function newtonCubic(z, iterations = 40){
    lit('vec2',z);
    return glsl`newtonCubic(${z}, ${budget(iterations)})`;
}

export function juliaStack(options){
    const {center, slope, iterations} = take('juliaStack()', options, {
        center: REQUIRED, slope: REQUIRED, iterations: 6,
    });
    budget(iterations);
    return lib.juliaStack({center, slope, iterations});
}

function cutoutOptions(name, options, defaults){
    const args = take(name, options, defaults);
    budget(args.iterations);
    const h = args.halfDepth;
    if(h?.__knob ? h.type !== 'float' || h.min <= 0 : !Number.isFinite(h) || h <= 0){
        fail(`${name}: halfDepth must be positive`);
    }
    return args;
}

export function mandelbrotCutout(options){
    return lib.mandelbrotCutout(cutoutOptions('mandelbrotCutout()', options, {iterations: 28, halfDepth: 0.12}));
}

export function juliaCutout(options){
    return lib.juliaCutout(cutoutOptions('juliaCutout()', options, {c: REQUIRED, iterations: 12, halfDepth: 0.12}));
}
