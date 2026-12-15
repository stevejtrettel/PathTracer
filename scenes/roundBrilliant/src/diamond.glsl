// A round brilliant in eight sectors. Each sloping plane is normalized
// so the maximum of the cuts gives a conservative marching distance.
float brilliantPlane(float radius, float height, float slope, float intercept){
    return (height + slope*radius - intercept)*inversesqrt(1. + slope*slope);
}

float brilliantDistance(vec3 p){
    float r = length(p.xz);
    float angle = r > 0. ? atan(p.z,p.x) : 0.;
    float a = abs(mod(angle + PI/8., PI/4.) - PI/8.);
    float mainRay = r*cos(a);
    float starRay = r*cos(PI/8. - a);
    float halfRay = r*cos(a - PI/16.);

    // Table, eight bezels, eight stars and sixteen upper halves.
    float crown = max(p.y - 0.31, brilliantPlane(mainRay, p.y, 0.69, 0.71));
    crown = max(crown, brilliantPlane(starRay, p.y, 0.50, 0.60));
    crown = max(crown, brilliantPlane(halfRay, p.y, 0.93, 0.02 + 0.93*cos(PI/16.)));

    // Eight pavilion mains meet at the culet, with sixteen lower halves.
    float pavilion = brilliantPlane(mainRay, -p.y, 0.865, 0.885);
    pavilion = max(pavilion, brilliantPlane(halfRay, -p.y, 0.904, 0.02 + 0.904*cos(PI/16.)));
    return max(r - 1., max(crown, pavilion));
}

float brilliantBound(vec3 p){ return length(p) - 1.06; }
