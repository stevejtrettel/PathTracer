// The four knobs are traces of the boundary loops, not coefficients
// of the cubic. Set them all to zero for the reflected Markoff level 4.
import {scene, varieties, knob, glsl} from '../../../js/scenegen/index.js';
import {isoline, isolines} from '../../../js/presets/index.js';
import {studio, enamel, gold, traceSurface} from '../../characterStudy.js';

function boundary(letter, value){
    return knob('trace' + letter, {
        label: 'Trace ' + letter,
        min: -2,
        max: 2,
        step: 0.01,
        value,
    });
}

const params = {
    a: boundary('A', 0.85),
    b: boundary('B', 0.85),
    c: boundary('C', 0.85),
    d: boundary('D', 0.85),
};
const section = knob('sectionTrace', {
    label: 'Trace of AB',
    min: -3,
    max: 3,
    step: 0.01,
    value: 0.5,
});
const repeat = knob('repeatSections', {label: 'Repeat sections', type: 'bool', value: false});
const single = isoline(glsl`q.x`, {level: section, width: 0.035});
const series = isolines(glsl`q.x - ${section}`, {width: 0.035});
const slice = face => enamel(face).where(glsl`${repeat} ? ${series} : ${single}`, gold);

export default scene({
    objects: [
        traceSurface('fourHoles', varieties.goldman({params}), 5,
            slice([0.58, 0.062, 0.035]), slice([0.81, 0.68, 0.48])),
    ],
    ...studio(),
});
