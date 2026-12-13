// The solid binding and every page use the same polynomial on S³.
import {lib, take, fail} from '../scenegen/index.js';

function integer(value, min, label){
    const ok = value?.__knob ? value.type === 'int' && value.min >= min
                             : Number.isInteger(value) && value >= min;
    if(!ok) fail(`milnor(): ${label} must be an integer at least ${min} or an integer knob with that minimum`);
}

export function milnor(m, n){
    integer(m, 2, 'first exponent');
    integer(n, 2, 'second exponent');
    return {
        binding(options){
            const {radius} = take('binding()', options, {radius: 0.1});
            const ok = radius?.__knob ? radius.type === 'float' && radius.min > 0
                                      : Number.isFinite(radius) && radius > 0;
            if(!ok) fail('binding(): radius must be positive');
            return lib.milnorBinding({m,n,radius});
        },
        pages(options){
            const {count, phase} = take('pages()', options, {count: 1, phase: 0.5});
            integer(count, 1, 'page count');
            return lib.milnorPages({m,n,count,phase});
        },
    };
}
