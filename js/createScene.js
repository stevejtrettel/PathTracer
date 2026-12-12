import "../style.css";

import FpsMeter from "./FpsMeter.js";
import {el} from "./gui/widgets.js";
import {watchErrors} from "./gui/ErrorOverlay.js";

import PathTracer from "./PathTracer.js";
import buildPanel from "./UI.js";

import Camera from "./Camera.js";
import {emit} from "./scenegen/index.js";
import {prepareKnobs} from "./shaderData/engineKnobs.js";
import {knobDefaults} from "./shaderData/knobs.js";
import buildShaders from "./shaderData/buildShaders.js";

//show any error on screen (gui/ErrorOverlay.js)
watchErrors();

//resolves after the browser has painted the next frame
const nextPaint = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));


// Handwritten scenes supply the same shader inputs as the generator.
// The source already contains the object definitions and lookup functions.
function handwrittenScene(glsl, options = {}){
    const {sky, march, target = [0, 0, 0], defines = [], knobs = []} = options;
    const controls = knobs.map(k => ({...knobDefaults(k.name, k.type), ...k}));
    return {glsl, sky, march, target, defines, knobs: controls};
}

async function createScene(description, settings){
    const scene = typeof description === 'string'
        ? handwrittenScene(description, settings.scene)
        : emit(description);
    const camera = new Camera(settings.camera);
    const knobs = prepareKnobs(scene.knobs, settings);
    const shaders = buildShaders(scene, camera, knobs);

    //compiling the tracer can take a few seconds and freezes the page:
    //put a notice up first
    let notice = el('div', 'pt-notice', 'Compiling shader…');
    document.body.append(notice);
    await nextPaint();

    //build and run the path tracer
    const stats = new FpsMeter();
    const pathtracer = new PathTracer(shaders, camera, {
        aspect: settings.aspect,
        target: scene.target,
        sceneOptions: settings.scene,
    });
    const updatePanel = buildPanel(pathtracer, knobs, stats.dom);
    updatePanel();
    notice.remove();

    //The render tests drive the tracer for a fixed number of samples.
    if(import.meta.env.DEV && window.runRenderTest){
        window.runRenderTest(pathtracer);
        return pathtracer;
    }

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
        updatePanel();
    }
    animate();

    return pathtracer;
}


export default createScene;
