// Intersect the outside with a regular prism below the lip. The sloping
// ends of the cut leave the rounded foot and drinking edge untouched.
void cutTumblerDistance(vec3 p, float radius, float height, float base, float level,
                        float cut, out float glass, out float liquid){
    filledCocktailGlassDistance(p, radius, height, 0.1, base, level, glass, liquid);
    float angle = dot(p.xz, p.xz) > 0.0 ? atan(p.z, p.x) : 0.0;
    float stepAngle = 6.28318530718 / 16.0;
    float face = length(p.xz)*cos(angle - stepAngle*round(angle/stepAngle));
    float side = face - radius + cut*radius;
    float ends = abs(p.y + 0.1*height) - 0.68*height;
    glass = max(glass, min(side, 0.70710678*(side - ends)));
}

float cutTumblerBound(vec3 p, float radius, float height){
    return cylinderSlab(p, radius + 0.01, height + 0.11);
}
