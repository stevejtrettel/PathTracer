import {emit} from './scenegen/index.js';
import {knobDefaults} from './shaderData/knobs.js';

// Run in the browser during development and in Vite for a standalone build.
export default function prepareScene(description, settings){
    // Older views store their pivot in scene.target.
    const target = settings.camera?.target ?? settings.scene?.target;
    if(typeof description !== 'string'){
        const scene = emit(description);
        if(target) scene.target = target;
        return scene;
    }

    // Handwritten GLSL carries its controls and shader options in settings.js.
    const {sky, march, defines, knobs = []} = settings.scene ?? {};
    const controls = knobs.map(k => ({...knobDefaults(k.name, k.type), ...k}));
    // Older exports supplied all three hooks and stored transport flags in settings.
    if(defines){
        const flags = ['SCENE_MARCH', 'SCENE_EXACT', 'SCENE_LIGHTS', ...defines];
        description = flags.map(name => `#define ${name}\n`).join('') + description;
    }
    return {glsl: description, sky, march, target: target ?? [0, 0, 0], knobs: controls};
}
