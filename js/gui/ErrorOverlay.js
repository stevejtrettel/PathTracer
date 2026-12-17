// Puts an error on screen instead of a black canvas and a console message.
//   showShaderError  A shader that failed to compile: the GLSL error and the
//                    lines it points at. Line numbers count the assembled
//                    shader with every #include joined in, not the .glsl
//                    file they came from.
//   watchErrors      Anything else: a scene the generator refuses or a
//                    JavaScript error.

import './gui.css';

let box = null;   // the overlay element, created on first error

function ensureBox(){
    if(box) return box;
    box = document.createElement('div');
    box.className = 'shader-error';

    const bar = document.createElement('div');
    bar.className = 'shader-error-bar';
    const title = document.createElement('span');
    const close = document.createElement('button');
    close.className = 'shader-error-close';
    close.textContent = '✕';
    close.addEventListener('click', () => { box.style.display = 'none'; });
    bar.append(title, close);

    const body = document.createElement('pre');
    body.className = 'shader-error-body';

    box.append(bar, body);
    box.body = body;
    box.titleEl = title;
    document.body.append(box);
    return box;
}

// The line numbers named in a WebGL info log:
// "ERROR: 0:1837: 'x' : undeclared identifier" gives [1837, ...].
function errorLines(log){
    const out = [];
    const re = /ERROR:\s*\d+:(\d+):/g;
    let m;
    while((m = re.exec(log)) !== null) out.push(parseInt(m[1], 10));
    return out;
}

// A few lines of the compiled source around each reported line, which is marked.
function sourceSnippet(source, lines){
    const src = source.split('\n');
    const seen = new Set();
    const chunks = [];
    for(const ln of lines){
        const lo = Math.max(1, ln - 3), hi = Math.min(src.length, ln + 3);
        const rows = [];
        for(let i = lo; i <= hi; i++){
            if(seen.has(i)) continue;
            seen.add(i);
            const mark = (i === ln) ? '>' : ' ';
            rows.push(`${mark} ${String(i).padStart(5)} | ${src[i - 1] ?? ''}`);
        }
        if(rows.length) chunks.push(rows.join('\n'));
    }
    return chunks.join('\n  …\n');
}

// Called by ComputeShader when a program fails to link.
export function showShaderError(gl, program, vs, fs){
    const fragLog = (gl.getShaderInfoLog(fs) || '').trim();
    const vertLog = (gl.getShaderInfoLog(vs) || '').trim();
    const progLog = (gl.getProgramInfoLog(program) || '').trim();
    const log = fragLog || vertLog || progLog || 'Unknown shader link error.';

    // The failure is almost always in the fragment shader.
    const source  = gl.getShaderSource(fs) || '';
    const snippet = fragLog ? sourceSnippet(source, errorLines(fragLog)) : '';

    // Log it to the console as well.
    console.error('Shader error:\n' + log + (snippet ? '\n\n' + snippet : ''));

    showError('Shader compile error', log + (snippet ? '\n\n' + snippet : ''));
}

// Show a message in the overlay, which has a title bar and a monospace body.
export function showError(title, text){
    const el = ensureBox();
    el.titleEl.textContent = title;
    el.style.display = 'flex';
    el.body.textContent = text;
}

// Show every uncaught error. createScene calls this on import, before the
// scene is generated.
let watching = false;
export function watchErrors(){
    if(watching) return;
    watching = true;
    window.addEventListener('error', (e) => showError('Scene error', e.error?.stack ?? e.message));
    window.addEventListener('unhandledrejection', (e) => showError('Scene error', e.reason?.stack ?? String(e.reason)));
}
