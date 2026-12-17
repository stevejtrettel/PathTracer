// For each Gaussian denominator q = a + bi choose the closest numerator
// to q*(x + iy). Multiplication by q scales distances by |q|.
// Associates give the same grid. Unreduced fractions produce balls
// contained in the corresponding reduced balls at the same base point.
vec2 fordPacking(vec3 p, int limit){
    vec2 best = vec2(1e6, 0.);
    for(int a = 1; a*a <= limit; a++){
        for(int b = 0; a*a + b*b <= limit; b++){
            if(a == 1 && b == 0) continue;
            float norm = float(a*a + b*b);
            vec2 u = mat2(float(a), float(b), -float(b), float(a))*p.xy;
            vec2 offset = u - round(u);
            float r = 0.5/norm;
            float distance2 = dot(offset, offset);
            // If the closest numerator is a multiple of q, its ball belongs
            // to the hidden layer. The next closest is one grid step away.
            vec2 n = round(u);
            vec2 quotient = mat2(float(a), -float(b), float(b), float(a))*n/norm;
            if(all(equal(quotient, round(quotient)))){
                distance2 += 1. - 2.*max(abs(offset.x), abs(offset.y));
            }
            float gap = sqrt(distance2/norm + (p.z - r)*(p.z - r)) - r;
            if(gap < best.x) best = vec2(gap, norm);
        }
    }
    return best;
}

float gaussianDistance(vec3 p, int limit){
    return fordPacking(p, limit).x;
}

int gaussianPartData(vec3 p, int limit){
    return int(fordPacking(p, limit).y);
}
