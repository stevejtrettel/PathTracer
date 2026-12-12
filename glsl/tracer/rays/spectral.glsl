// With dispersion enabled each path samples one wavelength. The RGB
// weights average to white. Different indices separate the colors at
// refraction. Without dispersion we use the middle wavelength.
float waveLength;   // this ray's wavelength, 0..1 across the visible band

// wavelength -> RGB tint: a bump for each of red, green and blue.
// each is divided by its average, so the tints average to white.
vec3 spectralWeight(float t){
    const float width = 0.14;
    const vec3 AVG = vec3(0.24276, 0.24814, 0.24276);   // each bump's average over [0,1]
    vec3 d = (vec3(t) - vec3(0.20, 0.50, 0.80)) / width;    // distance to each bump's centre
    return exp(-d*d) / AVG;
}

// the index of refraction at this ray's wavelength.
// the middle wavelength gets baseIOR itself. the shift grows with how far
// the index is from 1, so a material with index 1 is never shifted, and an
// index can never drop below 1.
float iorAt(float baseIOR){
    return baseIOR + dispersion * 2.*(baseIOR - 1.) * (waveLength - 0.5);
}
