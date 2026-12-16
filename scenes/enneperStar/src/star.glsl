vec2 starProduct(vec2 a, vec2 b){
    return vec2(a.x*b.x-a.y*b.y, a.y*b.x+a.x*b.y);
}

// Weierstrass data g(w)=w², with the y axis reflected.
// The tangent vectors are orthogonal with equal length 1+|w|^4.
vec3 starPoint(vec2 w, out vec3 du, out vec3 dv){
    vec2 g = starProduct(w,w), h = starProduct(g,g);
    du = vec3(1.0-h.x, h.y, 2.0*g.x);
    dv = vec3(h.y, 1.0+h.x, -2.0*g.y);
    return vec3(w + vec2(-0.2,0.2)*starProduct(w,h), (2.0/3.0)*dot(g,vec2(w.x,-w.y)));
}

// Project onto the tangent plane and restrict the search to the disk.
vec3 starPatch(vec3 p, float extent){
    vec2 w = p.xy/max(1.0,length(p.xy)/extent);
    vec3 du,dv;
    for(int i=0; i<9; ++i){
        vec3 delta = p-starPoint(w,du,dv);
        vec2 stepUV = vec2(dot(du,delta),dot(dv,delta))/dot(du,du);
        w += stepUV;
        w /= max(1.0,length(w)/extent);
        if(dot(stepUV,stepUV)<1e-11) break;
    }
    return vec3(w,length(p-starPoint(w,du,dv)));
}

float starDistance(vec3 p, float extent){
    return 0.38*(starPatch(p,extent).z-0.012);
}

vec2 starChartData(vec3 q, float extent){
    return starPatch(q,extent).xy;
}
