// A porcelain disk. The scene adds the thin gold rim separately.
float lotusDistance(vec3 p, float arcRadius){
    return sdBox2D(vec2(length(p.xy), p.z), vec2(0.98, 0.022), 0.018);
}

// One arc reflected in the horizontal mirror makes a pointed petal.
// The other two mirrors complete the flower and repeat it to infinity.
int lotusPartData(vec3 q, float arcRadius){
    H2Triangle t = h2Triangle(8, 4, 2);
    vec3 p = h2Fold(h2Disk(q.xy), t);
    vec3 centre = h2Disk(vec2(0.31, -0.23));
    float petal = h2PointDistance(p, centre) - arcRadius;
    float heart = h2PointDistance(p, t.A);
    float dotRadius = h2PointDistance(p, t.B);
    float edge = h2LineDistance(p, t.a);

    if(heart < 0.16 || dotRadius < 0.14) return 1;
    if(heart < 0.21 || dotRadius < 0.18 || edge < 0.016) return 2;
    if(abs(petal) < 0.022 || abs(petal + 0.14) < 0.014) return 2;
    if(petal < -0.14) return 3;
    if(petal < 0.0) return 4;
    return 0;
}
