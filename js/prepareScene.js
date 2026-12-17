import {emit} from './scenegen/index.js';
import {knobDefaults} from './shaderData/knobs.js';

// Run in the browser during development and in Vite for a standalone build.
export default function prepareScene(description, settings){
    const target = settings.camera?.target;
    if(typeof description !== 'string'){
        const scene = emit(description);
        if(target) scene.target = target;
        return scene;
    }

    // Handwritten GLSL carries its controls and shader options in settings.js.
    const {sky, march, knobs = []} = settings.scene ?? {};
    const controls = knobs.map(k => ({...knobDefaults(k.name, k.type), ...k}));
    return {glsl: description, sky, march, target: target ?? [0, 0, 0], knobs: controls};
}
