// Long calls, products of rotations and material expressions grow as the
// generator substitutes arguments. Break at outer separators first, so a
// vector or nested call normally stays together on the continuation line.
import {withoutComments} from './readGLSL.js';

const width = 108;

function wrapLine(line){
    const indent = line.match(/^ */)[0] + '    ';
    const parts = [];
    while(line.length > width){
        let depth = 0;
        let bestDepth = Infinity;
        let cut = 0;
        for(let i = 0; i < width; i++){
            const c = line[i];
            if(c === '(' || c === '[') depth++;
            if(c === ')' || c === ']') depth--;
            if(depth > bestDepth || i < indent.length + 12) continue;

            // Split after commas, before binary operators. Never split a
            // compound operator, a unary sign or an exponent.
            const comma = c === ',';
            const product = c === '*' && line[i + 1] !== '=';
            const operator = line[i - 1] === ' ' && /^(?:[+?:-]|&&|\|\|) /.test(line.slice(i));
            if(comma || product || operator){
                cut = comma ? i + 1 : i;
                bestDepth = depth;
            }
        }
        if(!cut) break;
        parts.push(line.slice(0, cut).trimEnd());
        line = indent + line.slice(cut).trimStart();
    }
    return [...parts, line].join('\n');
}

export function wrapGLSL(text){
    // Use the same comment mask as the declaration reader. Keep comments
    // intact and leave preprocessor directives on their original lines.
    const code = withoutComments(text).split('\n');
    let continued = false;
    return text.split('\n').map((line, i) => {
        const skip = continued || code[i] !== line || /^\s*#/.test(line);
        continued = line.endsWith('\\');
        return skip || continued || line.length <= width ? line : wrapLine(line);
    }).join('\n');
}
