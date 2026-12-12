import {emit} from './scenegen/index.js';
import {knobDefaults} from './shaderData/knobs.js';

// Run in the browser during development and in Vite for a standalone build.
export default function prepareScene(description, settings){
    if(typeof description !== 'string') return emit(description);

    // Handwritten GLSL carries its controls and shader options in settings.js.
    const {sky, march, target = [0, 0, 0], defines = [], knobs = []} = settings.scene ?? {};
    const controls = knobs.map(k => ({...knobDefaults(k.name, k.type), ...k}));
    return {glsl: description, sky, march, target, defines, knobs: controls};
}
