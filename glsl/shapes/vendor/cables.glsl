//----------------------------------------------------------------------------
// cables: a bundle of fifty wires with three turns around a ring.
// From NVIDIA's sdf-explorer, at the original fixed time of 1.
//----------------------------------------------------------------------------

/*
Copyright 2020 @yuntaRobo
License Creative Commons Attribution-NonCommercial-ShareAlike 3.0 Unported License.
Link: https://www.shadertoy.com/view/wlKXWc
*/

/******************************************************************************
 This work is a derivative of work by yuntaRobo used under CC BY-NC-SA 3.0.
 This work is licensed also under CC BY-NC-SA 3.0 by NVIDIA CORPORATION.
 ******************************************************************************/

// The cross-section is a cluster of disks. Their centres span half a
// turn, at varying radii. Keep the source's rounded value for the phases.
float cables_section(vec2 q){
    const float tau = 2.0*3.1415;
    const int count = 50;
    float d = 100.0;
    for(int i = 0; i < count; i++){
        float j = float(i);
        float angle = (j + 1.0)*0.5*tau/float(count);
        float r = 0.5 + 0.25*sin(j*1.618*tau) + 0.1*sin(1.0 + j);
        vec2 centre = -r*vec2(cos(angle), sin(angle));
        d = min(d, length(q - centre) - 0.035);
    }
    return d;
}

float cablesDistance(vec3 p, float size){
    const float scale = 0.23;
    p = p/size/scale;
    p.yz = rot2(PI/5.0)*p.yz;
    p.y -= 0.5;

    // The small sphere pulls the sample towards it before either distance
    // is measured. This local warp makes the bulge in the bundle.
    vec3 centre = 3.0*vec3(cos(1.0), 0.0, sin(1.0));
    vec3 delta = centre - p;
    float r = length(delta);
    if(r > 0.0) p += exp(-r)*(delta/r);

    // Undo three turns once per sample. All fifty disk centres then stay
    // fixed in the plane, independent of the angle around the ring.
    float angle = length(p.xz) > 0.0 ? atan(p.z, p.x) : 0.0;
    vec2 q = rot2(3.0*angle)*opRevolution(p, 3.0);
    float d = min(cables_section(q), ballDistance(p - centre, 0.1));
    return d * scale * 0.7 * size;
}

// Ring, outer wire, warp and shift: 0.23 * (3 + 0.85 + 0.035 + 1 + 0.5).
float cablesBound(vec3 p, float size){
    return length(p) - 1.25*size;
}
