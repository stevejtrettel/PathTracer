// One floating-point image. A shader can read its texture or draw into
// its framebuffer. WebGL numbers rows from the bottom of the image.
export default class FloatImage {
    constructor(gl, resolution){
        this.gl = gl;
        this.texture = gl.createTexture();
        this.framebuffer = gl.createFramebuffer();

        gl.bindTexture(gl.TEXTURE_2D, this.texture);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

        gl.bindFramebuffer(gl.FRAMEBUFFER, this.framebuffer);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.texture, 0);
        try {
            this.resize(resolution);
        } catch(error){
            this.dispose();
            throw error;
        }
    }

    resize({x, y}){
        const gl = this.gl;
        gl.bindTexture(gl.TEXTURE_2D, this.texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, x, y, 0, gl.RGBA, gl.FLOAT, null);
        gl.bindFramebuffer(gl.FRAMEBUFFER, this.framebuffer);
        const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        if(gl.getError() !== gl.NO_ERROR || status !== gl.FRAMEBUFFER_COMPLETE || gl.isContextLost()) throw Error('Could not allocate a floating-point image');
        this.width = x;
        this.height = y;
    }

    dispose(){
        this.gl.deleteFramebuffer(this.framebuffer);
        this.gl.deleteTexture(this.texture);
    }

    _read(x, y, width, height){
        const gl = this.gl;
        const data = new Float32Array(width * height * 4);
        gl.bindFramebuffer(gl.FRAMEBUFFER, this.framebuffer);
        gl.readPixels(x, y, width, height, gl.RGBA, gl.FLOAT, data);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        if(gl.getError() !== gl.NO_ERROR) throw Error('Could not read the image');
        return data;
    }

    // The camera picks a point in normalized screen coordinates.
    readPixel(u, v){
        const x = Math.min(this.width  - 1, Math.max(0, Math.floor(u * this.width)));
        const y = Math.min(this.height - 1, Math.max(0, Math.floor(v * this.height)));
        return this._read(x, y, 1, 1);
    }

    read(){
        const {width, height} = this;
        return {width, height, data: this._read(0, 0, width, height)};
    }

    write({width, height, data}){
        if(width !== this.width || height !== this.height) throw Error('Image sizes differ');
        const gl = this.gl;
        gl.bindTexture(gl.TEXTURE_2D, this.texture);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, width, height, gl.RGBA, gl.FLOAT, data);
        if(gl.getError() !== gl.NO_ERROR) throw Error('Could not upload the image');
    }
}
