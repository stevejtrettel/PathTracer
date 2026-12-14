import FloatImage from './FloatImage.js';
import {View} from './views.js';

// One optical ray gives us two images with the same sample count.
export default class Guides {
    constructor(sampler){
        this.sampler = sampler;
        this.target = 64;
        this.albedo = this.output(View.VISIBLE_ALBEDO);
        this.normals = this.output(View.VISIBLE_NORMALS);
        this.reset();
    }

    output(view){
        const guides = this;
        return {view, image: null, get samples(){ return guides.samples; }};
    }

    get(view){
        if(view === this.albedo.view) return this.albedo;
        if(view === this.normals.view) return this.normals;
    }

    // Lowering the minimum keeps the better average and frees any spare.
    setTarget(n){
        this.target = n;
        this.releaseSpareIfComplete();
    }

    releaseSpareIfComplete(){
        if(this.samples >= this.target){
            this.nextNormal?.dispose();
            this.nextNormal = null;
        }
    }

    reset(){
        this.samples = 0;
        this.packed = null;
    }

    sample(count = 1){
        const {sampler, albedo, normals} = this;
        const {gl, res} = sampler;
        albedo.image ??= new FloatImage(gl, res);
        normals.image ??= new FloatImage(gl, res);
        this.nextNormal ??= new FloatImage(gl, res);

        // Borrow the usual spare for albedo. Only normals need a second one.
        for(let i = 0; i < count; i++){
            sampler.setSample(albedo.view, this.samples + 1, albedo.image, normals.image);
            this.drawPair(sampler.next, this.nextNormal);
            [albedo.image, sampler.next] = [sampler.next, albedo.image];
            [normals.image, this.nextNormal] = [this.nextNormal, normals.image];
            this.samples++;
        }
        if(gl.getError() !== gl.NO_ERROR) throw Error('Could not draw the guide pair');
        this.packed = null;

        this.releaseSpareIfComplete();
    }

    drawPair(albedo, normals){
        const {gl} = this.sampler;
        this.framebuffer ??= gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, this.framebuffer);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, albedo.texture, 0);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, normals.texture, 0);
        gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
        this.sampler.renderTo(this.framebuffer, albedo.width, albedo.height);
    }

    release(){
        if(this.framebuffer) this.sampler.gl.deleteFramebuffer(this.framebuffer);
        this.albedo.image?.dispose();
        this.normals.image?.dispose();
        this.nextNormal?.dispose();
        this.framebuffer = this.albedo.image = this.normals.image = this.nextNormal = null;
        this.reset();
    }
}
