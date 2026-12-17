// Build the page for one scene: compile its shaders, start the path tracer
// and attach the control panel.

import '../style.css';

import FpsMeter from './gui/FpsMeter.js';
import {el} from './gui/widgets.js';
import {watchErrors} from './gui/ErrorOverlay.js';

import {savedView} from './views.js';
import PathTracer from './PathTracer.js';
import buildPanel from './UI.js';

import Camera from './Camera.js';
import {prepareKnobs} from './shaderData/engineKnobs.js';
import buildShaders from './shaderData/buildShaders.js';

// Show any error on screen (gui/ErrorOverlay.js).
watchErrors();

// Resolves after the browser has painted the next frame.
const nextPaint = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

export default async function createScene(scene, settings, files){
    const camera = new Camera(settings.camera);
    const knobs = prepareKnobs(scene.knobs, settings);
    const shaders = buildShaders(scene, camera, knobs);

    // Compiling the tracer can freeze the page for a few seconds, so put
    // a notice up first.
    const notice = el('div', 'pt-notice', 'Compiling shader…');
    document.body.append(notice);
    await nextPaint();

    const stats = new FpsMeter();
    const pathtracer = new PathTracer(shaders, camera, {
        view: savedView(settings.uiParams?.view),
        aspect: settings.aspect,
        target: scene.target,
        sceneOptions: settings.scene,
    });
    const updatePanel = buildPanel(pathtracer, knobs, stats.dom, files);
    updatePanel();
    notice.remove();

    // The render tests drive the tracer for a fixed number of samples.
    if(import.meta.env.DEV && window.runRenderTest){
        window.runRenderTest(pathtracer, updatePanel);
        return pathtracer;
    }

    // Refit the canvas once the window stops changing size, because each
    // fit restarts the render.
    let resizeTimer = null;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => pathtracer.fitToWindow(), 150);
    });

    function animate(){
        requestAnimationFrame(animate);
        try {
            pathtracer.newFrame();
        } catch(error){
            // A failed image allocation must not retry on every frame.
            pathtracer.paused = true;
            throw error;
        }
        stats.end(pathtracer.samplesPerSec);
        updatePanel();
    }
    animate();

    return pathtracer;
}
