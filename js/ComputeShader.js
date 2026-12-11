import {showShaderError} from "./gui/ErrorOverlay.js";


//-------------------------------------------------
// COMPUTE SHADER  (raw WebGL2)
//-------------------------------------------------
// runs a fragment shader over the whole of a float buffer. with two buffers
// it swaps them each time, so a shader can read what it drew last frame.
//
//   render() renderToScreen() getData() updateUniforms(obj) setSize(res)
//   values[name]     plain uniform values, read and written by callers


// one triangle that covers the screen
const VERT_SRC = `#version 300 es
void main(){
    vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
    gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const FRAG_PREFIX = `#version 300 es
precision highp float;
precision highp int;
`;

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
    //data = { shader: fragment source, uniforms: {name: value} }
    //numTargets = how many float buffers it needs:
    //  2  it reads its own last frame (accumulate)
    //  1  only another shader reads it (the tracer)
    //  0  it only draws to the screen (display)
    constructor(data, gl, res = {x: window.innerWidth, y: window.innerHeight}, numTargets = 2){
        this.gl  = gl;
        this.res = res;
        this.values = {...data.uniforms};

        this.program = this._buildProgram(data.shader);
        this._cacheUniforms();

        //the buffers, swapped in render(). with one buffer, a and b are the same
        this.a = numTargets > 0 ? this._makeTarget(res.x, res.y) : null;
        this.b = numTargets > 1 ? this._makeTarget(res.x, res.y) : this.a;
        this.data = this.b ? this.b.tex : null;

        if('iResolution' in this._locs) this.values.iResolution = {x: res.x, y: res.y};
    }

    _buildProgram(fragSrc){
        let gl = this.gl;
        let vs = shared(gl).vs;
        let fs = gl.createShader(gl.FRAGMENT_SHADER);
        gl.shaderSource(fs, FRAG_PREFIX + fragSrc);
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
        this._locs = {};
        let count = gl.getProgramParameter(this.program, gl.ACTIVE_UNIFORMS);
        let unit = 0;
        for(let i = 0; i < count; i++){
            let info = gl.getActiveUniform(this.program, i);
            if(!info) continue;
            let name = info.name.replace(/\[0\]$/, '');
            let entry = { loc: gl.getUniformLocation(this.program, name), type: info.type };
            if(info.type === gl.SAMPLER_2D) entry.unit = unit++;
            this._locs[name] = entry;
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
            if(!(key in this.values) && !(key in this._locs)){
                console.warn(`ComputeShader: setting unknown uniform "${key}"`);
            }
            this.values[key] = obj[key];
        }
    }

    //send every uniform to the shader, by its type
    _applyUniforms(){
        let gl = this.gl;
        for(let name in this.values){
            let u = this._locs[name];
            if(!u || u.loc === null) continue;          //the shader does not use it
            let v = this.values[name];
            switch(u.type){
                case gl.FLOAT:      gl.uniform1f(u.loc, v); break;
                case gl.INT:        gl.uniform1i(u.loc, v); break;
                case gl.BOOL:       gl.uniform1i(u.loc, v ? 1 : 0); break;
                case gl.FLOAT_VEC2: gl.uniform2f(u.loc, v.x, v.y); break;
                case gl.FLOAT_VEC3: gl.uniform3f(u.loc, v.x, v.y, v.z); break;
                case gl.FLOAT_MAT3: gl.uniformMatrix3fv(u.loc, false, v.elements); break;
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

    //read one RGBA float pixel from the latest output buffer at normalized
    //screen coordinates (u: 0 left .. 1 right, v: 0 bottom .. 1 top)
    readPixel(u, v){
        if(!this.b) return null;
        let gl = this.gl;
        let px = Math.min(this.b.w - 1, Math.max(0, Math.floor(u * this.b.w)));
        let py = Math.min(this.b.h - 1, Math.max(0, Math.floor(v * this.b.h)));
        let out = new Float32Array(4);
        gl.bindFramebuffer(gl.FRAMEBUFFER, this.b.fbo);
        gl.readPixels(px, py, 1, 1, gl.RGBA, gl.FLOAT, out);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        return out;
    }

    setSize(res){
        let gl = this.gl;
        this.res = res;
        for(let t of new Set([this.a, this.b])){
            if(!t) continue;
            gl.bindTexture(gl.TEXTURE_2D, t.tex);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, res.x, res.y, 0, gl.RGBA, gl.FLOAT, null);
            t.w = res.x; t.h = res.y;
        }
        if('iResolution' in this._locs) this.values.iResolution = {x: res.x, y: res.y};
    }
}


export default ComputeShader;
