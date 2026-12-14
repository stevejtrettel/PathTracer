import FloatImage from './FloatImage.js';
import ComputeShader from './ComputeShader.js';

// Every film can borrow the same destination for its next average.
// The guide pair supplies a second destination for its normals.
export class Sampler extends ComputeShader {
    constructor(shader, gl, size){
        super(shader, gl, size);
        this.next = new FloatImage(gl, size);
    }

    // The sample number seeds the ray and weights the average.
    // Bind both inputs even for a draw that only uses the first.
    setSample(view, number, image, normal = image){
        this.values.uView = view.id;
        this.values.sampleNumber = number;
        this.values.previousImage = image.texture;
        this.values.previousNormal = normal.texture;
    }

    resize(size){
        this.setSize(size);
        this.next.resize(size);
    }
}

// A film records successive samples of one view.
export default class Film {
    constructor(sampler){
        this.sampler = sampler;
        this.image = null;
        this.reset();
    }

    sample(view, count = 1){
        if(this.dirty || view !== this.view) this.reset(view);
        const sampler = this.sampler;
        if(!this.image) this.image = new FloatImage(sampler.gl, sampler.res);

        for(let i = 0; i < count; i++){
            sampler.setSample(this.view, this.samples + 1, this.image);
            sampler.draw(sampler.next);

            // Keep the new average. The old one is free for any film.
            [this.image, sampler.next] = [sampler.next, this.image];
            this.samples++;
        }
    }

    // Sample one replaces the image, so there's nothing to clear.
    reset(view = this.view){
        this.dirty = false;
        this.view = view;
        this.samples = 0;
    }

    release(){
        this.image?.dispose();
        this.image = null;
        this.reset();
    }
}
