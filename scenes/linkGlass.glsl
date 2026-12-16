// Pull a rounded strip and a circular bead back from the F-plane.
// The strip follows the negative real ray. Its width in space varies
// with the derivative of F and the stereographic magnification.
void castPageDistance(vec3 p, int n, float width, out float seam, out float crystal){
    vec2 f = milnor_value(p, 2, n);
    float bead = length(f) - 0.112;
    float strip = length(vec2(max(f.x, 0.0), f.y)) - width;
    seam = milnor_step(p, bead, 2, n);
    crystal = milnor_step(p, max(strip, -bead), 2, n);
}
