//----------------------------------------------------------------------------
// tumbler: a straight glass and the drink in it. Two regions from one call:
// the cup is a cylinder with a cylinder taken out, and the drink is that
// inner cylinder cut off at the waterline.
//----------------------------------------------------------------------------


const float CUP_R   = 1.1;             //outer radius
const float CUP_H   = 1.3;             //outer half-height
const float CAV_R   = 0.95;            //cavity radius  -> 0.15 wall
const float CAV_H   = 1.15;            //cavity half-height
const float CAV_Y   = 0.3;             //cavity centre, raised to leave a base
const float WATER_Y = 0.5;             //waterline, in cup-local y


// p is in the glass's own coordinates, with the origin at the centre of the cup
void tumblerDistance(vec3 p, out float cup, out float drink){
    float outer  = cylinderDistance(p, CUP_R, CUP_H, 0.08);
    float cavity = cylinderDistance(p - vec3(0.0, CAV_Y, 0.0), CAV_R, CAV_H, 0.05);
    cup   = max(outer, -cavity);
    drink = max(cavity, p.y - WATER_Y);
}


float tumblerBound(vec3 p){
    return cylinderSlab(p, CUP_R + 0.15, CUP_H + 0.15);
}
