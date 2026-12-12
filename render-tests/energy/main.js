//the white-sky energy test page: /render-tests/energy/?case=<name> renders one
//case from cases.js. `node scripts/render-diff.mjs --energy` drives it and reads
//the average straight out of the accumulation buffer (window.__pt), so the
//check sees true linear values — no tone map, no 8-bit rounding.
import createScene from "../../js/createScene.js";
import prepareScene from "../../js/prepareScene.js";
import cases from "./cases.js";

const name  = new URLSearchParams(location.search).get('case');
const build = cases[name];
if(!build){
    throw new Error(`energy test: no case '${name}' (have: ${Object.keys(cases).join(', ')})`);
}
const {description, settings, noisy} = build();
window.noisy = noisy;
window.__pt = await createScene(prepareScene(description, settings), settings);
