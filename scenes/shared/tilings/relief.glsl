// Distance to the raised pentagon borders and a second narrow moulding.
// The disk step shrinks each bevel as it approaches the ideal circle.
float carvingDistance(vec3 p, float depth){
    float r = length(p.xz);
    float slab = max(r - 1.075, abs(p.y + 0.105) - 0.105);
    if(slab > 0.001) return slab;
    float rim = abs(r - 1.032) - 0.017;
    float cut;
    if(r < 0.996){
        H2Triangle t = h2Triangle(5, 4, 2);
        vec3 v = h2Fold(h2Disk(p.xz), t);
        float edge = h2LineDistance(v, t.a);
        float lip = h2DiskStep(p.xz, edge - 0.042);
        float fillet = h2DiskStep(p.xz, abs(edge - 0.164) - 0.014);
        cut = max(0.0, min(depth, min(min(0.996 - r, 1.35*lip), 0.85*fillet + 0.012*(1.0 - r))));
    } else {
        cut = max(0.0, min(0.009, min(r - 0.996, rim)));
    }
    return max(slab, 0.48*(p.y + cut));
}
