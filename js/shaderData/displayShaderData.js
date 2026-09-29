import {Vector3} from "../math/index.js";

import display from '../../glsl/display/display.glsl';

let  displayShaderData = {
    shader: display,
    uniforms: {
        iResolution: {
            value: new Vector3(window.innerWidth, window.innerHeight, 0.)
        },
        accTex: {
            value: null
        },
        //a denoised image, drawn instead of accTex while showDenoised (set by js/denoise/Denoise.js)
        denoisedTex: {
            value: null
        },
        showDenoised: {
            value: false
        },
        //the exposure knob (pass: 'display'): set by PathTracer from settings
        exposure: {
            value: 1
        }
    }
};

export default displayShaderData;
