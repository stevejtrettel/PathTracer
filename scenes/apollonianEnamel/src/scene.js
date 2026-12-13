import {scene, shapes, knob} from '../../../js/scenegen/index.js';
import {inlay, tabletop, studio} from './inlay.js';
import source from './tray.glsl?raw';

const {tray} = shapes(source);
const steps = knob('steps', {type: 'int', label: 'Replacements', min: 0, max: 30, value: 14});

export default scene({
    ...studio,
    objects: [inlay(tray, 'inlay', steps, [0,0,0], -26), tabletop],
});
