// Clip one paraboloid to each heptagon of {7,3}. In disk coordinates u,
// (1-|u|²) cosh(d) = (1+|u|²) C.z - 2 dot(u,C.xy) for tile center C
// on the hyperboloid. The height is therefore quadratic on each tile.
float mirrorsDistance(vec3 p, float rise, float shift){
    float r = length(p.xy);
    float bound = max(r - 0.982, max(-p.z, p.z - 0.5*(0.055 + rise)));
    if(bound > 0.0001) return bound;

    H2Triangle t = h2Triangle(7, 3, 2);
    vec3 v = h2Fold(h2TranslateX(h2Disk(p.xy), shift), t);
    float scale = 0.5*(1. - r*r);
    float height = scale*(0.055 + rise*(t.B.z - v.z)/(t.B.z - 1.));
    float wall = h2DiskStep(p.xy, 0.011 - h2LineDistance(v, t.a));

    float bevel = 0.014*scale;
    vec2 d = vec2(wall, max(-p.z, p.z - height)) + bevel;
    float gap = length(max(d, 0.)) + min(max(d.x, d.y), 0.) - bevel;
    return max(bound, 0.47*gap);
}
