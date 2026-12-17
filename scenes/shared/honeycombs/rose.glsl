// The face mirror is y = 0. Move its centre to the origin by a
// boost along z. The other two spatial coordinates span the window.
vec3 roseStone(vec3 p, float opening, float petals, float rim){
    vec4 x = coxeterChamber(p, vec3(4, 4, 5), 1, vec3(0));
    float a = PI/5.0;
    vec2 uv = vec2(x.x, (x.z + cos(a)*x.w)/sin(a));
    float height = asinh(abs(x.y));
    float radius = asinh(length(uv));

    // Rotate the nearest petal onto the horizontal axis. A boost
    // by 0.46 puts its centre at the origin for the second bore.
    float stepAngle = 2.0*PI/petals;
    float angle = atan(uv.y, uv.x + 1e-8);
    angle -= stepAngle*round(angle/stepAngle);
    vec2 petal = length(uv)*vec2(cos(angle), sin(angle));
    float w = sqrt(1.0 + dot(uv, uv) + x.y*x.y);
    petal.x = cosh(0.46)*petal.x - sinh(0.46)*w;

    // Smaller perforations sit halfway between neighbouring petals.
    float between = 0.5*stepAngle - abs(angle);
    vec2 lace = length(uv)*vec2(cos(between), sin(between));
    lace.x = cosh(0.626)*lace.x - sinh(0.626)*w;
    float bore = min(0.15, 1.2/petals);
    float holes = min(radius - opening, asinh(length(petal)) - bore);
    holes = min(holes, asinh(length(lace)) - 0.071);
    float stone = max(max(height - 0.033, radius - 0.78), -holes);
    float gilding = length(vec2(min(abs(holes), abs(radius - 0.73)), height)) - rim;

    // The common line of two mirrors carries a rib between windows.
    float rib = asinh(length(x.yz)) - 0.054;
    return vec3(stone, 0.707*gilding, rib);
}

float roseDistance(vec3 p, float opening, float petals, float rim){
    if(p.z < 0.02) return 0.04 - p.z;
    vec3 d = roseStone(p, opening, petals, rim);
    return max(0.04 - p.z, hypHalfSpaceStep(p, min(d.x, min(d.y, d.z))));
}

int rosePartData(vec3 q, float opening, float petals, float rim){
    vec3 d = roseStone(q, opening, petals, rim);
    if(d.y <= min(d.x, d.z)) return 1;
    return d.x < d.z ? 0 : 2;
}
