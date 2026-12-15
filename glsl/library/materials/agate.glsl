// A cut through a single irregular cavity. The same depth coordinate
// drives all the mineral bands, even on the back of a thin slice.
float agateRadius(vec3 q, float distortion){
    vec3 p = q*vec3(0.87,1.12,1.) + vec3(0.14,-0.08,-0.18);
    vec3 warped = (fieldWarp(1.8*p,distortion)-0.47*distortion)/1.8;
    // Intersect two offset growth fronts for a crease in the layers.
    float a = length(warped);
    float b = length(warped+vec3(-0.26,0.14,0.04))-0.18;
    return max(a,b) + 0.012*(fbm(14.*p)-0.47);
}

float agateLayer(float radius, float bands){
    float layer = bands*radius;
    // A slowly varying deposition rate widens some bands and pinches others.
    layer += 0.61*(valueNoise(vec3(0.72*layer,4.,3.))-0.5);
    return layer;
}

// Broad washes and finer ribbons of iron. The pale ribbons stand proud
// of the dark bands. Both fade out at the same boundary of the core.
vec2 agateBands(float layer){
    return vec2(valueNoise(vec3(0.68*layer,1.,3.)),valueNoise(vec3(3.4*layer,5.,2.)));
}

float agateHeight(vec3 q, float bands, float distortion){
    float radius = agateRadius(q,distortion);
    vec2 pigment = agateBands(agateLayer(radius,bands));
    return dot(vec2(0.20,0.28),0.5-pigment)*smoothstep(0.15,0.18,radius);
}

// agateColor(q, 12.0, 0.32)
vec3 agateColor(vec3 q, float bands, float distortion){
    float radius = agateRadius(q,distortion);
    float layer = agateLayer(radius,bands);
    vec2 pigment = agateBands(layer);
    float wash = pigment.x, ribbon = pigment.y;
    float seam = smoothstep(0.69,0.94,valueNoise(vec3(5.8*layer,2.,7.)));
    vec3 rust = mix(vec3(0.055,0.01,0.023),vec3(0.78,0.22,0.092),smoothstep(0.15,0.8,wash));
    vec3 ivory = vec3(0.96,0.77,0.55);
    vec3 shell = mix(rust,ivory,0.45*ribbon*ribbon*ribbon+0.54*seam);
    vec3 core = vec3(0.82,0.66,0.56)*(0.62+0.55*fbm(42.*q));
    return mix(core,shell,smoothstep(0.15,0.18,radius));
}
