// One cut of walnut. Switch off the pigment to read the grain in reflection alone.
import {knob} from '../../../js/scenegen/index.js';
import {walnut} from '../../../js/presets/index.js';
import {slabStudy, sampleCoat} from '../../shared/studies/slabStudy.js';

const pigment = knob('woodColor', {label: 'Wood color', type: 'bool', value: true});
const figure = knob('figure', {label: 'Grain distortion', max: 1.6, value: 0.86});
const ringsPerUnit = knob('ringsPerUnit', {label: 'Ring density', min: 3, max: 24, step: 0.1, value: 10});
const depth = knob('grainDepth', {label: 'Grain depth', max: 0.006, step: 0.0001, value: 0.0024});
const roughness = knob('baseRoughness', {label: 'Base roughness', min: 0.03, max: 0.65, value: 0.18});
const variation = knob('roughnessVariation', {label: 'Grain roughness', value: 1});

const finish = walnut({
    textured: true, bump: depth,
    offset: [0.42,-0.55,1.91], scale: 1.6, figure, ringsPerUnit, roughness, gloss: 0.073,
});

export default slabStudy(sampleCoat(finish, pigment, roughness, variation));
