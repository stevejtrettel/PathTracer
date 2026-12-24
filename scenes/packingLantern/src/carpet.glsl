// A spherical carpet. Reflect the twelve vertex caps in the twenty face
// mirrors. Adjacent mirrors meet at pi/order.
float carpetDistance(vec3 p, int order, int steps, float width){
    float r = length(p);
    float shell = abs(r - 1.0) - width;
    if(shell > 0.05) return shell;

    const float phi = (1.0 + sqrt(5.0))/2.0;
    const vec3 vertex = normalize(vec3(0, 1, phi));
    const vec3 face = normalize(vec3(0, phi, 1.0/phi));
    const vec3 corner = vec3(1.0/sqrt(3.0));
    float angle = PI/float(order);
    float sin2 = (1.0 - dot(face, corner))/(1.0 + cos(angle));
    float mirror = sqrt(1.0 - sin2);
    float cap = dot(vertex, corner)/mirror;
    float k2 = 1.0 - cap*cap;

    // Reflect the query as a null vector. Carry the original time axis
    // through the same folds to recover each circle in the initial frame.
    vec4 q = vec4(p/r, 1);
    vec4 origin = vec4(0, 0, 0, 1);
    for(int i = 0; i <= steps; ++i){
        origin.xyz *= mix(vec3(-1), vec3(1), greaterThanEqual(q.xyz, vec3(0)));
        q.xyz = abs(q.xyz);
        vec3 v = dot(q.xyz, vertex) > dot(q.xyz, vertex.yzx) ? vertex : vertex.yzx;
        if(dot(q.xyz, vertex.zxy) > dot(q.xyz, v)) v = vertex.zxy;
        float power = dot(q.xyz, v) - cap*q.w;
        if(power > 0.0){
            float h = cap*origin.w - dot(origin.xyz, v);
            float radial = sqrt(max(0.0, k2 - power*(2.0*h + power)));
            vec2 delta = vec2((r - 1.0)*h + r*power, r*radial - sqrt(k2));
            return length(delta)/sqrt(h*h + k2) - width;
        }
        vec3 f = dot(q.xyz, face) > dot(q.xyz, face.yzx) ? face : face.yzx;
        if(dot(q.xyz, face.zxy) > dot(q.xyz, f)) f = face.zxy;
        if(dot(q.xyz, corner) > dot(q.xyz, f)) f = corner;
        float depth = dot(q.xyz, f) - mirror*q.w;
        if(depth <= 0.0 || q.w*width > 2.0) break;
        vec4 n = vec4(f, mirror);
        q -= (2.0*depth/sin2)*n;
        origin -= (2.0*(dot(origin.xyz, f) - mirror*origin.w)/sin2)*n;
    }
    return shell;
}
