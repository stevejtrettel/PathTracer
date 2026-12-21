// A threaded rod along y. Its surface is a V-shaped ridge that climbs
// one pitch for each turn round the axis.
float threadedRodDistance(vec3 p, float radius, float pitch, float halfLength){
    float r = length(p.xz);
    float turns = atan(p.z, p.x)/(2.0*PI);

    // Where the point is within one turn of the ridge: 0 on the crest,
    // 0.5 at the bottom of the groove.
    float across = abs(fract(p.y/pitch - turns + 0.5) - 0.5);
    float depth = 0.54*pitch;
    float thread = r - (radius - 2.0*depth*across);

    // The flanks slope at 47 degrees, so a step of the full value could
    // overshoot. Scaling by the cosine of that slope keeps the march safe.
    return max(0.62*thread, abs(p.y) - halfLength);
}

float threadedRodBound(vec3 p, float radius, float halfLength){
    return cylinderSlab(p, radius + 0.01, halfLength + 0.01);
}
