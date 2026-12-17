// A V groove centered on f = 0. At the original surface d = 0 the
// lips are at f = +/- width/2. At the tip d = -depth. The two fields
// have unit slope bounds, so divide by the sum of their weights.
float opEngrave(float d, float f, float width, float depth){
    if(width == 0.0 || depth == 0.0) return d;
    float r = width*0.5;
    float bevel = (r*d + depth*(r - abs(f)))/(r + depth);
    return max(d, bevel);
}
