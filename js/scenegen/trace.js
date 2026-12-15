// A traced entry is a complete lamp or backdrop. It has no SDF, modifiers,
// regions or interior. Only the Trace + Normal pairs in shapes/trace/ make one.
import {traceCatalogue} from './catalogue.js';
import {fail, nameOK, REQUIRED, take} from './check.js';
import {dependencies, inputs} from './declare.js';
import {lit} from './glsl.js';
import {materialOf} from './materials.js';

function checkQuad({u, v}){
    if(!Array.isArray(u) || !Array.isArray(v)) return;
    const area = Math.hypot(u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]);
    if(!area) fail('quad: u and v must be nonzero, nonparallel half-edges');
}

class Traced{
    constructor(def, name, spec){
        const {stem, params, normal, dataOutputs} = def;
        nameOK(`trace.${stem}`, name);
        const where = `trace.${stem} '${name}'`;
        const required = Object.fromEntries(params.map(p => [p.name, REQUIRED]));
        const values = take(where, spec, {at: [0, 0, 0], ...required, material: REQUIRED, enabled: null});
        // This condition must be identical for intersection, sampling and PDF.
        if(values.enabled !== null){
            if(!values.enabled?.__knob || values.enabled.type !== 'bool') fail(`${where}: enabled needs a bool knob`);
            this.enabled = lit('bool', values.enabled);
        }
        this.name = name;
        this.at = values.at;
        this.material = materialOf(where, values.material);
        if(this.material.hasMedium || this.material.scatters){
            fail(`${where}: use a surface finish. Put solids with interiors in objects.`);
        }
        if(stem === 'quad') checkQuad(values);
        if(stem === 'roomPanel'){
            const axis = values.outward;
            if(!Array.isArray(axis) || axis.length !== 3 || !axis.every(Number.isInteger) ||
               Math.hypot(...axis) !== 1) fail(`${where}: outward must be a unit coordinate axis`);
        }
        this[inputs] = dependencies([values, this.material]);

        const args = Object.fromEntries(params.map(p => [p.name, lit(p.type, values[p.name])]));
        const call = (fn, first, keys) => `${fn}(${[first, ...keys.map(key => args[key])].join(', ')})`;
        this.intersection = center => call(def.signature, `ray, ${center}`, params.map(p => p.name));
        this.normal = q => call(`${stem}Normal`, q, normal);
        this.data = dataOutputs.map(d => ({
            name: d.inject, type: d.type, call: q => call(d.fn, q, d.params),
        }));

        // Only emitters with a matching sampling distribution can be aimed at.
        if(!this.material.emits) return;
        if(stem === 'ball') this.light = center => ({sphere: `SphereLight(${center}, ${args.radius})`});
        if(stem === 'quad') this.light = center => ({quad: `QuadLight(${center}, ${args.u}, ${args.v})`});
        if(stem === 'roomPanel') this.light = center => ({quad: `roomPanelLight(${center}, ${args.halfSize}, ${args.outward})`});
    }
}

export const isTraced = entry => entry instanceof Traced;

export const trace = Object.freeze(Object.fromEntries(
    [...traceCatalogue].map(([stem, def]) => [stem, (name, spec) => new Traced(def, name, spec)])
));
