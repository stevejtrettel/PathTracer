// Fold the unit three-sphere into a flag of the 120-cell.
// The edge lies in y = z = 0. Its pentagon lies in y = sqrt(3) z.
vec3 vaultCoordinates(vec3 p, float spin){
    float r2 = dot(p,p);
    vec4 q = vec4(2.*p, 1.-r2)/(1.+r2);
    q.xyw = rot3AxisAngle(vec3(1,0,0), spin)*q.xyw;
    vec4 c, d, vertex;
    p4_setup(5, vec4(0,1,0,0), c, d, vertex);
    q = p4_fold(q, c, d, 15);
    return vec3(dot(q,c), length(q.yz), q.x);
}

void vaultDistance(vec3 p, float spin, float ribs, float opening, out float frame, out float pane){
    float bound = length(p) - 5.;
    if(bound > 0.001){
        frame = pane = bound;
        return;
    }
    vec3 q = vaultCoordinates(p, spin);
    float scale = 0.46*(1.+dot(p,p));
    float lip = length(vec2(q.x, q.y-opening)) - 0.005;
    float molding = length(vec2(q.x, q.y-1.4*ribs)) - 0.008;
    frame = max(bound, scale*min(q.y-ribs, min(lip, molding)));
    pane = max(bound, max(-frame, scale*max(q.x-0.0025, q.y-opening)));
}

vec3 vaultDye(vec3 p, float spin){
    vec3 q = vaultCoordinates(p, spin);
    vec3 dye = q.z < 0.024 ? vec3(0.95,0.55,0.16) : vec3(0.12,0.47,0.87);
    return -log(dye)*400./(1.+dot(p,p));
}
