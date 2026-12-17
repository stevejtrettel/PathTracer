// Revolve a rounded rectangle around the y axis.
float cuffDistance(vec3 p, int repeats){
    vec2 section = vec2(length(p.xz) - 0.948, p.y);
    return sdBox2D(section, vec2(0.032, 0.328), 0.02);
}

// On the center line of the band, one hexagon spans two inradii.
// Reduce the angle to one repeat before lifting to keep sinh small.
int cuffPartData(vec3 q, int repeats){
    if(length(q.xz) < 0.97 || abs(q.y) >= 0.34) return 1;

    H2Triangle t = h2Triangle(6, 4, 2);
    float r = h2LineDistance(t.A, t.a);
    float turns = float(repeats)*atan(q.x, q.z)/(2.0*PI);
    float x = (turns - round(turns))*2.0*r;
    vec2 uv = vec2(2.0*x/PI, q.y/0.342);
    vec3 p = h2Fold(h2Band(uv), t);

    float edge = h2LineDistance(p, t.a);
    float bead = h2PointDistance(p, t.B);
    float ring = h2PointDistance(p, t.A);
    if(bead < 0.12 || edge < 0.032) return 1;
    if(abs(ring - 0.54) < 0.023 || ring < 0.105) return 1;
    if(ring < 0.54) return 2;
    return 0;
}
