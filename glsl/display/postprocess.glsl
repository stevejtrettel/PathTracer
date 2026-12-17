// Tone mapping and gamma for the display shader.

vec3 gammaCorrect(vec3 color){
    return pow(color, vec3(0.4545));
}

// The exact sRGB curve, with its linear toe.
vec3 linearToSRGB(vec3 rgb){
    rgb = clamp(rgb, 0., 1.);
    return mix(
        1.055*pow(rgb, vec3(1./2.4)) - 0.055,
        12.92*rgb,
        lessThan(rgb, vec3(0.0031308))
    );
}

// The ACES filmic curve brings bright light into the displayable range.
// https://knarkowicz.wordpress.com/2016/01/06/aces-filmic-tone-mapping-curve/
vec3 acesFilm(vec3 x){
    return clamp(x*(2.51*x + 0.03) / (x*(2.43*x + 0.59) + 0.14), 0., 1.);
}
