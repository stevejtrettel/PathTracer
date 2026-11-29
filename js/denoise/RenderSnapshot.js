// Owned linear pixels and immutable provenance. A snapshot belongs to one
// accumulation, never to the canvas's current size or its next camera pose.
export default class RenderSnapshot {
    constructor(pathtracer){
        const {w: width, h: height} = pathtracer.accumulate.b;
        const uniforms = {};
        for(const [name, {value}] of Object.entries(pathtracer.tracer.material.uniforms)){
            if(typeof value === 'number' || typeof value === 'boolean') uniforms[name] = value;
            else if(value?.elements) uniforms[name] = Array.from(value.elements);
            else if(value && typeof value.x === 'number') uniforms[name] = [value.x, value.y, value.z].filter(v => v !== undefined);
        }
        this.width = width;
        this.height = height;
        this.spp = pathtracer.frameCount;
        this.revision = pathtracer.revision;
        this.color = pathtracer.accumulate.read();
        this.guides = null;
        this.metadata = Object.freeze({
            version: 1, scene: location.pathname, width, height, spp: this.spp,
            exposure: pathtracer.display.material.uniforms.exposure.value,
            uniforms, created: new Date().toISOString(),
        });
    }
}
