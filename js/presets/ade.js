// Real forms of the simple surface singularities. The two signs multiply
// the terms after x². A fixed rank lets the equation translator expand
// integer powers by squaring and differentiate the resulting polynomial.
import {variety, take, fail} from '../scenegen/index.js';

function terms(type){
    const match = typeof type === 'string' && /^([ADE])([1-9][0-9]*)$/.exec(type);
    if(match){
        const family = match[1], rank = Number(match[2]);
        if(family === 'A' && Number.isSafeInteger(rank+1)) return ['y^2', `z^${rank+1}`];
        if(family === 'D' && Number.isSafeInteger(rank) && rank >= 4) return ['y^2*z', `z^${rank-1}`];
        if(type === 'E6') return ['y^3', 'z^4'];
        if(type === 'E7') return ['y^3', 'y*z^3'];
        if(type === 'E8') return ['y^3', 'z^5'];
    }
    fail('ade(): choose A1 or higher, D4 or higher, or E6, E7, E8');
}

export function ade(type, options){
    const {signs, level} = take('ade()', options, {signs: [1,-1], level: 0});
    if(!Array.isArray(signs) || signs.length !== 2 || ![1,-1].includes(signs[0]) || ![1,-1].includes(signs[1])){
        fail('ade(): signs must be a pair of +1 or -1');
    }
    const [second, third] = terms(type);
    const [s,t] = signs.map(sign => sign === 1 ? '+' : '-');
    return variety(`x^2 ${s} ${second} ${t} ${third}`, {level});
}
