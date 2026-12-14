import ComputeShader from './ComputeShader.js';

// Remember what was actually drawn for Save Image. The original image
// supplies the camera's first-hit distance even when showing a filtered copy.
export default class Display extends ComputeShader {
    show(source, filtered = null){
        const {image, samples} = filtered ?? source;
        this.values.accTex = image.texture;
        this.values.quantity = source.view.quantity;
        this.renderToScreen();
        this.source = source;
        this.samples = samples;
        this.denoised = !!filtered;
    }
}
