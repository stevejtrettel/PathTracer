// The Jos Leys Kleinian distance estimate, inverted in a sphere about center.
// The loop ends when the orbit settles into a two-cycle.
float printKleinDistance(vec3 p){
    vec3 center = vec3(0, 1, 1);
    vec2 mu = vec2(-0.1, 1.89);
    vec3 prev = p + 1.0, older = p - 1.0;
    float r = length(p - center);
    if(r == 0.0) return 0.0;
    vec3 z = center + (p - center)*(0.64/(r*r));
    float scale = 1.0;
    for(int i = 0; i < 80; i++){
        z = kleinianCell(z, mu, vec2(-0.8089, 0.68));
        if(z.y >= kleinianWall(z.x, mu, 0.45)) z = vec3(mu, 0) - z;
        opInvert(z, scale, 1.0);
        z.yz = -z.yz;
        z.xy += mu;
        if(dot(z - older, z - older) < 1e-5) break;
        older = prev;
        prev = z;
    }
    float d = min(0.3, min(z.y, mu.y - z.y))/max(scale, 2.0);
    return d*r*r/(0.8 + r*d);
}
