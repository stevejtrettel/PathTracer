// Distances to the closest two sites coincide at a fracture. Jitter
// each lattice site by at most 0.245. Before jitter the second site is
// at most one unit away (step along the largest offset). Sites outside
// the 27 cells are at least 1.5 away, so neither winner can be missed.
float crackEdge(vec3 p, float scale, float seed){
    mat3 turn = mat3(2,2,-1, -1,2,2, 2,-1,2)/3.0;
    vec3 q = turn*p/scale + seed;
    // A gentle bend keeps the grain continuous through the solid.
    q += 0.10*sin(3.0*q.yzx + 0.4);
    vec3 cell = floor(q + 0.5);
    vec2 nearest = vec2(4.0);
    for(int x=-1; x<=1; ++x)
    for(int y=-1; y<=1; ++y)
    for(int z=-1; z<=1; ++z){
        vec3 site = cell + vec3(x,y,z);
        vec3 jitter = fieldCellPoint(site) - site - 0.5;
        vec3 v = q - site - jitter*(0.245/max(0.245,length(jitter)));
        float r2 = dot(v,v);
        nearest = vec2(min(nearest.x,r2), min(nearest.y,max(nearest.x,r2)));
    }
    // Each distance has slope at most 1 before the bend, 1.3 after.
    return scale*(sqrt(nearest.y) - sqrt(nearest.x))/2.6;
}

// A constant threshold opens a gap through the full thickness.
float opSplit(float d, float edge, float width){
    return width == 0.0 ? d : max(d, 0.5*width - edge);
}
