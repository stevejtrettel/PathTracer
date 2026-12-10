//----------------------------------------------------------------------------
// bottle: a rounded cylinder for the base and one for the neck, joined
// smoothly, hollowed to a glass wall, with the neck cut open. `bump` adds a
// dimple under the base.
//
// bottleDistance is the glass. bottleCavity is the inside, for a liquid.
//----------------------------------------------------------------------------


//the solid before it is hollowed. The glass and the cavity both come from it.
float bottle_solid(vec3 p, float baseRadius, float baseHeight, float neckRadius,
                   float neckHeight, float rounded, float smoothJoin, float bump){
    float base = cylinderDistance(p, baseRadius, baseHeight, rounded);
    vec3  q    = p - vec3(0.0, baseHeight + neckHeight, 0.0);
    float neck = cylinderDistance(q, neckRadius, neckHeight, rounded);
    float solid = opSmoothUnion(base, neck, smoothJoin);
    if(bump != 0.0){
        float dimple = length(p + vec3(0.0, baseHeight, 0.0)) - 0.25;
        solid = opSmoothIntersect(solid, -dimple, 1.0);             //the dimple
    }
    return solid;
}


// p is in the bottle's own coordinates, with the origin at the centre of the
// base. The glass: the solid hollowed to a wall of `thickness`.
float bottleDistance(vec3 p, float baseRadius, float baseHeight, float neckRadius,
                     float neckHeight, float thickness, float rounded, float smoothJoin, float bump){
    float solid = bottle_solid(p, baseRadius, baseHeight, neckRadius, neckHeight, rounded, smoothJoin, bump);
    float shell = opOnion(solid, thickness);
    float top   = (p.y - (baseHeight + neckHeight)) - neckHeight/3.0;   //cut the neck open
    return opSmoothIntersect(shell, top, thickness);
}


// the cavity: the solid moved in by the wall. For a liquid in a group:
// `drink = max(bottleCavity(q, ...), q.y - level)`.
float bottleCavity(vec3 p, float baseRadius, float baseHeight, float neckRadius,
                   float neckHeight, float thickness, float rounded, float smoothJoin, float bump){
    return bottle_solid(p, baseRadius, baseHeight, neckRadius, neckHeight, rounded, smoothJoin, bump) + thickness;
}


// a bounding cylinder, centred on the shape and not on the origin
float bottleBound(vec3 p, float baseRadius, float baseHeight, float neckHeight,
                  float thickness, float rounded, float smoothJoin){
    float yTop = baseHeight + (4.0/3.0)*neckHeight + thickness + 0.1;
    float yBot = -(baseHeight + rounded + thickness + 0.1);
    float R    = baseRadius + thickness + 0.25*smoothJoin + 0.1;
    return cylinderSlab(p - vec3(0.0, 0.5*(yTop + yBot), 0.0), R, 0.5*(yTop - yBot));
}
