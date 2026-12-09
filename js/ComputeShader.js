import {Vector3} from "./math/index.js";
import {showShaderError} from "./gui/ErrorOverlay.js";


//-------------------------------------------------
// COMPUTE SHADER  (raw WebGL2)
//-------------------------------------------------
// runs a fragment shader over the whole of a float buffer. with two buffers
// it swaps them each time, so a shader can read what it drew last frame.
//
//   render() renderToScreen() getData() updateUniforms(obj) setSize(res)
//   material.uniforms[name].value     uniforms, read and written by callers
//
// that last shape, and the shaders writing gl_FragColor with no #version, are
// left from when this was three.js. shimFragment adds the header and renames
// those two words, so the .glsl files are untouched.


// one triangle that covers the screen
const VERT_SRC = `#version 300 es
void main(){
    vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
    gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const FRAG_PREFIX = `#version 300 es
precision highp float;
precision highp int;
out vec4 pc_fragColor;
`;

// the header, and the two renames WebGL2 needs
function shimFragment(src){
    return FRAG_PREFIX + src
        .replace(/\bgl_FragColor\b/g, 'pc_fragColor')
        .replace(/\btexture2D\b/g, 'texture');
}

// the vertex shader and an empty vertex array, made once per context
const glShared = new WeakMap();
function shared(gl){
    let s = glShared.get(gl);
    if(!s){
        let vs = gl.createShader(gl.VERTEX_SHADER);
        gl.shaderSource(vs, VERT_SRC);
        gl.compileShader(vs);
        if(!gl.getShaderParameter(vs, gl.COMPILE_STATUS)){
            console.error('vertex shader failed to compile: ' + (gl.getShaderInfoLog(vs) || ''));
        }
        s = { vs, vao: gl.createVertexArray() };
        glShared.set(gl, s);
    }
    return s;
}


class ComputeShader {
    //data = { shader: fragment source, uniforms: {name:{value}} }
    //numTargets = how many float buffers it needs:
    //  2  it reads its own last frame (accumulate)
    //  1  only another shader reads it (the tracer)
    //  0  it only draws to the screen (display)
    constructor(data, gl, res = {x: window.innerWidth, y: window.innerHeight}, numTargets = 2){
        this.gl  = gl;
        this.res = res;

        this.material = { uniforms: {} };
        for(let name in data.uniforms){
            this.material.uniforms[name] = { value: data.uniforms[name].value };
        }

        this.program = this._buildProgram(data.shader);
        this._cacheUniforms();

        //the buffers, swapped in render(). with one buffer, a and b are the same
        this.a = numTargets > 0 ? this._makeTarget(res.x, res.y) : null;
        this.b = numTargets > 1 ? this._makeTarget(res.x, res.y) : this.a;
        this.data = this.b ? this.b.tex : null;

        this.updateUniforms({ iResolution: new Vector3(res.x, res.y, 0.) });
    }

    _buildProgram(fragSrc){
        let gl = this.gl;
        let vs = shared(gl).vs;
        let fs = gl.createShader(gl.FRAGMENT_SHADER);
        gl.shaderSource(fs, shimFragment(fragSrc));
        gl.compileShader(fs);

        let program = gl.createProgram();
        gl.attachShader(program, vs);
        gl.attachShader(program, fs);
        gl.linkProgram(program);

        //a shader that fails shows its error on screen (gui/ErrorOverlay.js)
        if(!gl.getProgramParameter(program, gl.LINK_STATUS)){
            showShaderError(gl, program, vs, fs);
        }

        //(the program keeps its own copy of the fragment shader)
        gl.deleteShader(fs);
        return program;
    }

    //look up every uniform the shader uses: where it is, its type, and a
    //texture unit for each sampler
    _cacheUniforms(){
        let gl = this.gl;
        this.uniforms = {};
        let count = gl.getProgramParameter(this.program, gl.ACTIVE_UNIFORMS);
        let unit = 0;
        for(let i = 0; i < count; i++){
            let info = gl.getActiveUniform(this.program, i);
            if(!info) continue;
            let name = info.name.replace(/\[0\]$/, '');
            let entry = { loc: gl.getUniformLocation(this.program, name), type: info.type };
            if(info.type === gl.SAMPLER_2D) entry.unit = unit++;
            this.uniforms[name] = entry;
        }
    }

    //a float buffer: a texture and the framebuffer that draws into it
    _makeTarget(w, h){
        let gl = this.gl;
        let tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, w, h, 0, gl.RGBA, gl.FLOAT, null);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        let fbo = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
        if(gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE){
            console.error('float render target incomplete — is EXT_color_buffer_float supported?');
        }
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        return { tex, fbo, w, h };
    }

    updateUniforms(obj){
        for(let key in obj){
            if(this.material.uniforms[key]) this.material.uniforms[key].value = obj[key];
            else {
                //a new uniform is fine (a texture set later), but warn if the
                //shader has no such name: it is probably a typo
                if(!(key in this.uniforms)) console.warn(`ComputeShader: setting unknown uniform "${key}"`);
                this.material.uniforms[key] = { value: obj[key] };
            }
        }
    }

    //send every uniform to the shader, by its type
    _applyUniforms(){
        let gl = this.gl;
        for(let name in this.material.uniforms){
            let u = this.uniforms[name];
            if(!u || u.loc === null) continue;          //the shader does not use it
            let v = this.material.uniforms[name].value;
            switch(u.type){
                case gl.FLOAT:      gl.uniform1f(u.loc, v); break;
                case gl.INT:        gl.uniform1i(u.loc, v); break;
                case gl.BOOL:       gl.uniform1i(u.loc, v ? 1 : 0); break;
                case gl.FLOAT_VEC2: gl.uniform2f(u.loc, v.x, v.y); break;
                case gl.FLOAT_VEC3: gl.uniform3f(u.loc, v.x, v.y, v.z); break;
                case gl.FLOAT_MAT3: gl.uniformMatrix3fv(u.loc, false, v.elements); break;
                case gl.FLOAT_MAT4: gl.uniformMatrix4fv(u.loc, false, v.elements); break;
                case gl.SAMPLER_2D:
                    gl.activeTexture(gl.TEXTURE0 + u.unit);
                    gl.bindTexture(gl.TEXTURE_2D, v || null);
                    gl.uniform1i(u.loc, u.unit);
                    break;
            }
        }
    }

    _draw(fbo, w, h){
        let gl = this.gl;
        gl.useProgram(this.program);
        gl.bindVertexArray(shared(gl).vao);
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
        gl.viewport(0, 0, w, h);
        this._applyUniforms();
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.bindVertexArray(null);
    }

    //draw into one buffer, then swap: getData() gives what was just drawn,
    //and the next draw goes to the other buffer
    render(){
        this._draw(this.a.fbo, this.a.w, this.a.h);
        let t = this.a; this.a = this.b; this.b = t;
        this.data = this.b.tex;
    }

    renderToScreen(){
        this._draw(null, this.gl.canvas.width, this.gl.canvas.height);
    }

    getData(){ return this.data; }

    setSize(res){
        let gl = this.gl;
        this.res = res;
        for(let t of new Set([this.a, this.b])){
            if(!t) continue;
            gl.bindTexture(gl.TEXTURE_2D, t.tex);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, res.x, res.y, 0, gl.RGBA, gl.FLOAT, null);
            t.w = res.x; t.h = res.y;
        }
        this.updateUniforms({ iResolution: new Vector3(res.x, res.y, 0.) });
    }
}


export default ComputeShader;
