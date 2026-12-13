// Read only the declarations that form the JS interface. Leave function
// bodies to GLSL. Keep offsets intact for substitutions in .modify().
const blank = text => text.replace(/[^\n]/g, ' ');

export function withoutComments(text){
    return text.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, blank);
}

// A component like color.q is not a reference to the local variable q.
export function bareCode(text){
    return withoutComments(text).replace(/\.\s*[A-Za-z_]\w*/g, blank);
}

// The opening brace distinguishes a definition from a call or prototype.
// Keep parameters as text until we know the function is part of the API.
export function definitions(text){
    const pattern = /\b(\w+)\s+([A-Za-z_]\w*)\s*\(([^()]*)\)\s*\{/g;
    return Array.from(withoutComments(text).matchAll(pattern), ([, type, name, args]) => ({
        type, name, args: args.trim() ? args.split(',').map(arg => arg.trim().replace(/\s+/g, ' ')) : [],
    }));
}
