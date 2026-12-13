// Pale celadon. Larger fractures collect more pigment than the fine crazing.
// celadonColor(q, 5.5, 0.72)
vec3 celadonColor(vec3 q, float cells, float crackle){
    vec3 p = fieldWarp(cells*q,0.35);
    float d = worleyEdge(p,1.);
    float fine = worleyEdge(p+2.7,2.35);
    float seam = 1.-smoothstep(0.,0.044,d);
    float hairline = 1.-smoothstep(0.,0.036,fine);
    float depth = fbm(2.4*q) + 0.16*(fbm(31.*q)-0.5);
    vec3 glaze = mix(vec3(0.056,0.29,0.235),vec3(0.67,0.86,0.67),depth);
    float ink = 0.84*seam + 0.38*hairline*smoothstep(0.2,0.6,depth);
    return mix(glaze,vec3(0.018,0.059,0.042),clamp(crackle*ink,0.,1.));
}
