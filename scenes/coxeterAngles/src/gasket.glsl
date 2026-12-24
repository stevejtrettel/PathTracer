// All orders use the same outer radius. Choose the initial inversion
// so it takes a corner ball of radius rho to the exterior of this sphere.
float mirrorGasketDistance(vec3 p, float width, int order, float cut){
    const float outer = 2.473;
    float cosine = cos(PI/float(order));
    float mirror2 = order == 4 ? 2.0 : 1.0/(cosine*cosine);
    float rho = sqrt(3.0 - mirror2);

    // Enlarge the section to fill the frame, keeping width in view units.
    // At π/4 the exterior is a complete sphere, so start inside it.
    float section = order == 4 ? mix(0.65, 1.0, cut) : cut;
    float fraction = 1.0 - 0.65*section;
    float depth = cubicCavityDepth(p*fraction, mirror2, outer*rho, 48, 0.1*width*fraction);
    float field = 0.75*(depth/fraction - width);
    if(section > 0.0) field = max(field, length(p) - outer);
    return field;
}
