#include postprocess.glsl

uniform vec2 iResolution;
uniform sampler2D accTex;
uniform float exposure;   //applied here, to the average: changing it needs no re-render

out vec4 fragColor;

void main(){
    //sample the accumulated image with normalized coordinates:
    //if the accumulation texture is smaller than the screen (preview mode),
    //it stretches to fill (pixelated, since the texture uses NearestFilter)
    vec3 color = texture(accTex, gl_FragCoord.xy / iResolution).rgb;

    color *= exposure;

    //convert unbounded HDR color range to SDR (alternate: Uncharted2 in postprocess.glsl)
    color = ACESFilm(color);

    //convert from linear to sRGB for display (alternate: LinearToSRGB in postprocess.glsl)
    color = gammaCorrect(color);

    fragColor = vec4(color, 1.0);
}
