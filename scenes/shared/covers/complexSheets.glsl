// Horizontal input z = (X, -Z). Height is Re w or, for the threefold cover, Im w.
// Pick the closest height among all roots, independently of the branch cut.
vec2 sheetRoot(vec2 value, int order, float height){
    float a = cArg(value)/float(order);
    vec2 w = pow(length(value), 1.0/float(order))*vec2(cos(a), sin(a));
    if(order == 2) return height < 0.0 ? -w : w;
    vec2 v = cMul(w, vec2(-0.5, 0.866025404));
    vec2 u = -w - v;
    if(abs(v.x - height) < abs(w.x - height)) w = v;
    return abs(u.x - height) < abs(w.x - height) ? u : w;
}

// To plot Im w, solve for v = -iw. Then Re v = Im w and v³ = i(z² - 1).
vec2 rootValue(vec2 z, int power, bool imaginary){
    vec2 value = power > 1 ? cPow(z, power) - vec2(1, 0) : z;
    return imaginary ? vec2(-value.y, value.x) : value;
}

vec2 sheetCoord(vec3 p, int order, int power, bool imaginary, float rise){
    vec2 z = vec2(p.x, -p.z);
    vec2 value = rootValue(z, power, imaginary);
    vec2 v = sheetRoot(value, order, p.y/rise);
    return imaginary ? vec2(-v.y, v.x) : v;
}

void rootGlassDistance(vec3 p, int order, int power, bool imaginary,
                       float rise, float width, float radius,
                       out float trim, out float crystal){
    vec2 z = vec2(p.x, -p.z);
    vec2 value = rootValue(z, power, imaginary);
    vec2 w = sheetRoot(value, order, p.y/rise);
    float gap = abs(p.y - rise*w.x);
    float n = float(order);
    float derivative = power > 1 ? float(power)*pow(length(z), float(power - 1)) : 1.0;
    float slope = rise*derivative/(n*pow(max(length(value), 0.00001), 1.0 - 1.0/n));
    float scale = sqrt(1.0 + slope*slope);
    float edge = length(z) - radius;
    float bead = length(p);
    if(power > 1){
        // Nearest root of unity, where all branches have w = 0.
        float sector = 2.0*PI/float(power);
        float phi = sector*floor(cArg(z)/sector + 0.5);
        bead = length(vec3(z - vec2(cos(phi), sin(phi)), p.y));
    }
    float metal = min(bead - 0.085, length(vec2(edge, gap/scale)) - 0.047);
    float slab = max(edge, (gap - width)/scale);
    trim = 0.52*metal;
    crystal = 0.52*max(slab, -metal);
}
