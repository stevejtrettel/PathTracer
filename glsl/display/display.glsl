#pragma generated
#include postprocess.glsl

uniform vec2 iResolution;
uniform highp sampler2D accTex;
uniform int quantity;
uniform float exposure;

out vec4 fragColor;

// Only light passes through the camera's exposure and tone curve.
vec3 displayColor(vec3 value){
    if(quantity == SHOW_LIGHT)  return gammaCorrect(ACESFilm(exposure * value));
    if(quantity == SHOW_ALBEDO) return LinearToSRGB(value);
    if(quantity == SHOW_NORMAL) return 0.5 + 0.5 * value;
    return value;  // diagnostic colors
}

void main(){
    vec2 uv = gl_FragCoord.xy / iResolution;
    vec3 value = texture(accTex, uv).rgb;
    fragColor = vec4(displayColor(value), 1.);
}
