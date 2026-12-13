// Breathe, after Connor Bell. One cycle of a travelling radial wave.
// Each point keeps the same three angles throughout its orbit.
vec3 breatheAngles(float radius, float time){
    float tau = 2.0 * PI;
    float twist = 0.12 * radius;
    float phase = tau * time - 5.0 * twist;

    vec3 rest = tau * vec3(0.591, 0.366, 0.5005);
    vec3 wave = sin(phase + tau * vec3(-0.42, 0.33, 0.0));
    return rest + twist + vec3(-0.06, 0.06, -0.18) * wave;
}

const vec3 breatheOffset = vec3(0.66, 0.37, 0.18);

float breatheDistance(vec3 p, float time){
    vec3 angle = breatheAngles(length(p), time);
    float scale = 1.0;

    for(int i = 0; i < 20; i++){
        p.xz = abs(p.zx);
        p = 1.5 * p - breatheOffset;
        p.xz = rot2(angle.x) * p.xz;
        p.yz = rot2(angle.y) * p.yz;
        p.xy = rot2(angle.z) * p.xy;
        scale *= 1.5;
    }
    return length(p) / scale;
}

// Folds and rotations preserve radius. In the original coordinates the
// offsets add up to at most |offset| (1/1.5 + 1/1.5² + ...) = 2 |offset|.
// Match the scene’s 0.6 step fraction.
float breatheBound(vec3 p){
    return 0.6 * (length(p) - 2.0 * length(breatheOffset));
}
