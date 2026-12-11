import "../style.css";

import FpsMeter from "./FpsMeter.js";
import {el, fitAspect} from "./gui/widgets.js";
import {watchErrors} from "./gui/ErrorOverlay.js";

import PathTracer from "./PathTracer.js";
import buildPanel from "./UI.js";

import accumulateShader from "../glsl/accumulate/accumulate.glsl";
import displayShader from "../glsl/display/display.glsl";
import buildTraceShader from "./shaderData/buildTraceShader.js";


//-------------------------------------------------
// createScene
//-------------------------------------------------
// where every scene starts. a scene's main.js hands its description and
// settings to the generator and passes the result here:
//
//     createScene(emit(description, settings))      // -> { scene, settings }
//
// scene is the scene's generated GLSL (js/scenegen). settings is its
// settings.js plus what the generator worked out: { uiParams, location,
// params, sky?, march?, defines?, aspect? }, where params are the scene's
// knobs, each with its saved value.


//show any error on screen (gui/ErrorOverlay.js)
watchErrors();

//resolves after the browser has painted the next frame
const nextPaint = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));


async function createScene({scene, settings}){

    //the frame rate, in the upper right corner
    let stats = new FpsMeter();
    document.body.append(stats.dom);

    //the three shaders
    let shaders = {
        tracer:     buildTraceShader(scene, settings),
        accumulate: {shader: accumulateShader, uniforms: {frameNumber: 0, accTex: null, newTex: null}},
        display:    {shader: displayShader,    uniforms: {accTex: null, exposure: 1}},
    };

    //the starting size: the largest box of settings.aspect (width/height)
    //that fits the window, or the whole window
    let res = fitAspect(settings.aspect);

    //compiling the tracer can take a few seconds and freezes the page:
    //put a notice up first
    let notice = el('div', 'pt-notice', 'Compiling shader…');
    document.body.append(notice);
    await nextPaint();

    //build and run the path tracer
    let pathtracer = new PathTracer(shaders, settings, res);
    buildPanel(pathtracer);
    notice.remove();

    //keep the canvas fitted to the window, once the window stops changing
    //size (each fit restarts the render)
    let resizeTimer = null;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => pathtracer.fitToWindow(), 150);
    });

    function animate(){
        requestAnimationFrame(animate);
        pathtracer.newFrame();
        stats.end(pathtracer.samplesPerSec);
    }
    animate();

    return pathtracer;
}


export default createScene;
