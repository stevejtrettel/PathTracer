import {showShaderError} from "./gui/ErrorOverlay.js";


// A WebGL2 program that draws a full-screen triangle.
// The caller supplies a destination image or draws to the screen.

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
            throw Error('vertex shader failed to compile: ' + (gl.getShaderInfoLog(vs) || ''));
        }
        s = { vs, vao: gl.createVertexArray() };
        glShared.set(gl, s);
    }
    return s;
}


class ComputeShader {
    constructor(data, gl, res){
        this.gl = gl;
        this.values = {...data.uniforms};

        this.program = this._buildProgram(data.shader);
        this._cacheUniforms();

        this.setSize(res);
    }

    setSize(res){
        this.res = res;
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
            throw Error(gl.getShaderInfoLog(fs) || gl.getProgramInfoLog(program) || 'Shader link failed');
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

    renderTo(fbo, w, h){
        let gl = this.gl;
        gl.useProgram(this.program);
        gl.bindVertexArray(shared(gl).vao);
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
        gl.viewport(0, 0, w, h);
        this._applyUniforms();
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.bindVertexArray(null);
    }

    draw(image){
        this.renderTo(image.framebuffer, image.width, image.height);
    }

    renderToScreen(){
        this.renderTo(null, this.gl.canvas.width, this.gl.canvas.height);
    }
}

export default ComputeShader;
