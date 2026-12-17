// With dispersion enabled each path samples one wavelength. The RGB
// weights average to white. Different indices separate the colors at
// refraction. Without dispersion we use the middle wavelength.
float wavelength;   // This ray's wavelength, 0..1 across the visible band.

// Wavelength to RGB tint: a bump for each of red, green and blue.
// Each is divided by its average, so the tints average to white.
vec3 spectralWeight(float t){
    const float width = 0.14;
    const vec3 AVG = vec3(0.24276, 0.24814, 0.24276);   // Each bump's average over [0,1].
    vec3 d = (vec3(t) - vec3(0.20, 0.50, 0.80)) / width;    // Distance to each bump's center.
    return exp(-d*d) / AVG;
}

// The index of refraction at this ray's wavelength.
// The middle wavelength gets baseIOR itself. The shift grows with how far
// the index is from 1, so a material with index 1 is never shifted, and an
// index can never drop below 1.
float iorAt(float baseIOR){
    return baseIOR + dispersion * 2.*(baseIOR - 1.) * (wavelength - 0.5);
}
