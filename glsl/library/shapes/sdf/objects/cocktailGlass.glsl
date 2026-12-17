// Two rounded cylinders form the bowl. Raise the cavity to leave a
// heavy base, then scoop out the underside with a sphere.
float cocktailGlass_wall(vec3 p, float radius, float height,
                         float thickness, float base, out float cavity){
    float outside = cylinderDistance(p, radius, height + 0.1, 0.1);
    vec3 q = p - vec3(0.0, 2.0*base, 0.0);
    cavity = cylinderDistance(q, radius - thickness, height + 0.05, 0.05);

    float wall = max(outside, -cavity);
    vec3 centre = vec3(0.0, -height + 0.7*base, 0.0);
    float scoop = length(p - centre) - 0.8*base;
    return smax(wall, -scoop, 0.2);
}

float cocktailGlassDistance(vec3 p, float radius, float height, float thickness, float base){
    float cavity;
    return cocktailGlass_wall(p, radius, height, thickness, base, cavity);
}

void filledCocktailGlassDistance(vec3 p, float radius, float height, float thickness, float base, float level,
                                 out float glass, out float liquid){
    float cavity;
    glass = cocktailGlass_wall(p, radius, height, thickness, base, cavity);
    liquid = max(cavity, p.y - level);
}

// Enclose both cylinders, including the raised cavity.
float cocktailGlassBound(vec3 p, float radius, float height, float base){
    return cylinderSlab(p, radius, height + 2.0*base + 0.1);
}

float filledCocktailGlassBound(vec3 p, float radius, float height, float base){
    return cocktailGlassBound(p, radius, height, base);
}
