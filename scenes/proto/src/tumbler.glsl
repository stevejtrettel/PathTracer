// A straight glass and the drink in it. The cup is a cylinder with a cylinder
// taken out, and the drink is that inner cylinder cut off at the waterline.

const float CUP_R = 1.1;      // Outer radius.
const float CUP_H = 1.38;     // Outer half-height.
const float CAV_R = 0.95;     // Cavity radius, leaving a wall of 0.15.
const float CAV_H = 1.2;      // Cavity half-height.
const float CAV_Y = 0.3;      // Cavity centre, raised to leave a base.
const float WATER_Y = 0.5;    // Waterline.

// The origin is at the centre of the cup.
void tumblerDistance(vec3 p, out float cup, out float drink){
    float outer = cylinderDistance(p, CUP_R, CUP_H, 0.08);
    float cavity = cylinderDistance(p - vec3(0.0, CAV_Y, 0.0), CAV_R, CAV_H, 0.05);
    cup = max(outer, -cavity);
    drink = max(cavity, p.y - WATER_Y);
}

float tumblerBound(vec3 p){
    return cylinderSlab(p, CUP_R + 0.15, CUP_H + 0.07);
}
