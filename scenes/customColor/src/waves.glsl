vec3 wavesColor(vec3 q, float bend, vec3 ink){
    float z = q.z + bend * sin(5.0 * q.x);
    float stripe = smoothstep(-0.06, 0.06, cos(13.0 * z));
    return mix(vec3(0.92, 0.87, 0.74), ink, stripe);
}
