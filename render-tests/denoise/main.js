//denoise test page: /render-tests/denoise/?scene=<name> opens a scene and exposes it as
//window.__pt for scripts/denoise-compare.mjs; window.__skyReady once the sky is final
import createScene from "../../js/createScene.js";
import {emit} from "../../js/scenegen/index.js";

window.addEventListener('pt-sky-ready', () => { window.__skyReady = true; });
const name = new URLSearchParams(location.search).get('scene');
const {default: description} = await import(/* @vite-ignore */ `/scenes/${name}/src/scene.js`);
const {default: settings} = await import(/* @vite-ignore */ `/scenes/${name}/src/settings.js`);
window.__pt = await createScene(emit(description, settings));
