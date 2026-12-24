// A cap (v, h) cuts the unit sphere where v·u > h. All four caps have
// |v|² - h² = k². Keeping k = sqrt(2) for the tetrahedron lets us do
// its replacements with integer coefficients.
//
// Start with the three caps around a face. Layer one adds the fourth,
// then each further layer replaces the cap of greatest power.
float sphericalPacking(vec3 p, mat4 caps, float k, int layers, float width){
    float radius = length(p);
    float shell = abs(radius - 1.0) - width;
    if(shell > 0.06) return shell;

    vec3 u = p/radius;
    for(int layer = 1; ; layer++){
        int farthest = 0;
        float largest = -1.0;
        vec4 sum = vec4(0);
        for(int i = 0; i < 4; i++){
            if(i == 3 && layers == 0) return shell;
            vec3 v = caps[i].xyz;
            float h = caps[i].w;
            float axial = dot(v, u);
            // On the forward hemisphere, |v × u| < k is equivalent to
            // v·u > h and stays accurate even for very small caps.
            if(axial > 0.0 && length(cross(v, u)) < k){
                // Within the cap the nearest point lies on its rim.
                // In axial and radial coordinates the rim is (h, k)/|v|.
                vec2 local = vec2(dot(v, p), length(cross(v, p)));
                return length(local - vec2(h, k))/length(v) - width;
            }
            sum += caps[i];
            float power = h - axial;
            if(power > largest){
                largest = power;
                farthest = i;
            }
        }
        if(layer >= layers) break;
        vec4 next = 2.0*sum - 3.0*caps[farthest];
        if(next.w*width > k) break; // The tube covers the next cap.
        caps[farthest] = next;
    }
    return shell;
}

float shellDistance(vec3 p, mat4 seed, int steps, float width){
    // Aim the gap opposite (1, 1, 1) at the camera along +z.
    const vec3 x = vec3(1, -1, 0)/sqrt(2.0);
    const vec3 y = vec3(-1, -1, 2)/sqrt(6.0);
    const vec3 z = vec3(-1)/sqrt(3.0);
    return sphericalPacking(mat3(x, y, z)*p, seed, sqrt(2.0), steps + 1, width);
}

float icosahedralDistance(vec3 p, int steps, float width){
    const float phi = (1.0 + sqrt(5.0))/2.0;
    // Fold into the positive octant, then pick the closest face normal.
    // Its vertices are either cyclic permutations of a or a pair
    // related by reflection and a third vertex on the mirror.
    p = abs(p);
    vec3 a = vec3(0, 1, phi);
    vec3 b = a.zxy;
    vec3 c = a.yzx;
    vec3 scores = phi*p.yzx + (phi - 1.0)*p.zxy;
    if(max(scores.x, max(scores.y, scores.z)) > p.x + p.y + p.z){
        if(scores.y >= max(scores.x, scores.z)) p = p.yzx;
        else if(scores.z > scores.x) p = p.zxy;
        b = vec3(-1, phi, 0);
    }

    // The smaller circle tangent to the three vertex caps is centered
    // on the face normal. Its h is the cotangent of its angular radius.
    const float h = 3.0*phi + 2.0*sqrt(3.0*phi*phi - 1.0);
    vec3 axis = normalize(a + b + c);
    vec4 inner = vec4(axis*sqrt(1.0 + h*h), h);
    mat4 caps = mat4(vec4(a, phi), vec4(b, phi), vec4(c, phi), inner);
    return sphericalPacking(p, caps, 1.0, steps, width);
}
