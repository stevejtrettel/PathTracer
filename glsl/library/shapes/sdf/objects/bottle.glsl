// Join two rounded cylinders. The origin is at the center of the body.
// The wall and the liquid share this field, including the dimple in the base.
float bottle_body(vec3 p, float baseRadius, float baseHeight, float neckRadius,
                 float neckHeight, float rounded, float smoothJoin, float bump){
    float base = cylinderDistance(p, baseRadius, baseHeight + rounded, rounded);
    vec3 q = p - vec3(0.0, baseHeight + neckHeight, 0.0);
    float neck = cylinderDistance(q, neckRadius, neckHeight + rounded, rounded);
    float body = smin(base, neck, smoothJoin);
    if(bump == 0.0) return body;

    float dimple = length(p + vec3(0.0, baseHeight, 0.0)) - 0.25;
    return smax(body, -dimple, 1.0);
}

// Keep a wall on either side of the body surface. Cut the neck open
// one third of a half-height above its center.
float bottle_wall(float body, float y, float baseHeight, float neckHeight, float thickness){
    float rim = baseHeight + (4.0/3.0)*neckHeight;
    return smax(abs(body) - thickness, y - rim, thickness);
}

float bottleDistance(vec3 p, float baseRadius, float baseHeight, float neckRadius,
                     float neckHeight, float thickness, float rounded, float smoothJoin, float bump){
    float body = bottle_body(p, baseRadius, baseHeight, neckRadius, neckHeight, rounded, smoothJoin, bump);
    return bottle_wall(body, p.y, baseHeight, neckHeight, thickness);
}

void filledBottleDistance(vec3 p, float baseRadius, float baseHeight, float neckRadius, float neckHeight,
                          float thickness, float rounded, float smoothJoin, float bump, float fill,
                          out float glass, out float liquid){
    float body = bottle_body(p, baseRadius, baseHeight, neckRadius, neckHeight, rounded, smoothJoin, bump);
    glass = bottle_wall(body, p.y, baseHeight, neckHeight, thickness);
    liquid = max(body + thickness, p.y - baseHeight*fill);
}

// The full pair of cylinders is centered at y = neckHeight. A smooth
// union of width k grows by at most k/4, before adding the glass wall.
float bottleBound(vec3 p, float baseRadius, float baseHeight, float neckRadius,
                  float neckHeight, float thickness, float rounded, float smoothJoin){
    float extra = thickness + 0.25*smoothJoin;
    float radius = max(baseRadius, neckRadius) + extra;
    float halfHeight = baseHeight + neckHeight + rounded + extra;
    return cylinderSlab(p - vec3(0.0, neckHeight, 0.0), radius, halfHeight);
}

float filledBottleBound(vec3 p, float baseRadius, float baseHeight, float neckRadius,
                        float neckHeight, float thickness, float rounded, float smoothJoin){
    return bottleBound(p, baseRadius, baseHeight, neckRadius, neckHeight, thickness, rounded, smoothJoin);
}
