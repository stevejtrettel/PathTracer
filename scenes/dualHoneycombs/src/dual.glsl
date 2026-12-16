// Both graphs use the same [5,3,4] orthoscheme. Mirrors 2 and 3
// contain a primal edge. Mirrors 0 and 1 contain the dual edge.
vec2 graphGaps(vec3 p, vec3 center, float porcelain, float gold){
    vec3 symbol = vec3(5,3,4);
    vec4 x = coxeterChamber(p,symbol,0,center);
    HoneyMirrors m = honeyMirrors(symbol);
    // Remove the x component from the slanted mirror normal.
    // Its remaining Lorentz length is sin(pi/5).
    float u = (m.slant.z*x.z-m.slant.w*x.w)/sin(PI/5.);
    float primal = asinh(length(x.yz))-porcelain;
    float dual = asinh(length(vec2(x.x,u)))-gold;
    float node = hypDistance(x.xyz/(1.+x.w),center)-1.43*gold;
    return vec2(primal,min(dual,node));
}

float graphsDistance(vec3 p, vec3 center, float porcelain, float gold, float cut){
    float bound = length(p)-cut;
    if(bound>0.0001) return bound;
    vec2 d = graphGaps(p,center,porcelain,gold);
    return max(bound,hypToEuclidean(p,min(d.x,d.y)));
}

int graphsPartData(vec3 p, vec3 center, float porcelain, float gold){
    vec2 d = graphGaps(p,center,porcelain,gold);
    return int(d.y<d.x);
}
