//-------------------------------------------------
// SPECTRAL DISPERSION
//
// with the `spectral` switch on, each ray carries one random wavelength.
// its light is tinted that wavelength's color, and the index of refraction
// is shifted by it (blue bends more than red). averaged over many samples
// the tints add up to white, so nothing changes color except where
// refraction has pulled the wavelengths apart: prisms, rainbows.
//
// with the switch off the wavelength is the middle one and the tint is
// white, and nothing here does anything.
//
// `dispersion` is how strongly the wavelength shifts the index.
//-------------------------------------------------


float waveLength;   // this ray's wavelength, 0..1 across the visible band


// wavelength -> RGB tint: a bump for each of red, green and blue.
// each is divided by its average, so the tints average to white.
vec3 spectralWeight(float t){
    const float s = 0.14;
    const vec3 AVG = vec3(0.24276, 0.24814, 0.24276);   // each bump's average over [0,1]
    vec3 d = (vec3(t) - vec3(0.20, 0.50, 0.80)) / s;    // distance to each bump's centre
    return exp(-d*d) / AVG;
}


// the index of refraction at this ray's wavelength.
// the middle wavelength gets baseIOR itself. the shift grows with how far
// the index is from 1, so a material with index 1 is never shifted, and an
// index can never drop below 1.
float iorAt(float baseIOR){
    return baseIOR + dispersion * 2.*(baseIOR - 1.) * (waveLength - 0.5);
}
