// Remove softer material throughout the solid. With layers = 0 the
// noise has equal scale in every direction. At 1, beds are 3.5 times
// finer along the unit normal n and bend with a broad underlying drift.
float opWeather(vec3 p, float d, float scale, float depth, float layers, vec3 n, float seed){
    if(depth == 0.0) return d;
    // The cubic interpolation in valueNoise has slope <= 1.5 along
    // each axis, hence gradient <= 2.6. Bound the coordinate stretch
    // first, then add the slopes of the three bands.
    float stretch = 1.0 + layers*(2.5 + 1.8*0.425*2.6);
    float slope = 2.6*(0.55 + 0.30*2.1 + 0.15*4.3)*stretch/scale;

    // Outside this band even the most extreme wear is clamped below.
    if(d*slope >= 1.0) return d;
    if((d + depth)*slope <= -1.0) return d + depth;

    vec3 q = p/scale + seed;
    float drift = valueNoise(0.425*q + 19.0);
    vec3 rock = q + n*layers*(2.5*dot(q,n) + 1.8*drift);
    float wear = 0.55*valueNoise(rock)
               + 0.30*valueNoise(2.1*rock)
               + 0.15*valueNoise(4.3*rock);

    float worn = (d + depth*wear)/(1.0 + depth*slope);

    // The new surface lies between d = -depth and d = 0. Far from
    // that band the original field gives a longer safe step.
    return clamp(worn, d, d + depth);
}
