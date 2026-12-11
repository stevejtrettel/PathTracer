//-------------------------------------------------
// ACCUMULATE — running average across frames
//-------------------------------------------------

uniform float frameNumber;
uniform sampler2D newTex;
uniform sampler2D accTex;

out vec4 fragColor;

void main(){
    ivec2 pixelCoord = ivec2(gl_FragCoord.xy);
    vec4 next = texelFetch(newTex, pixelCoord, 0);
    vec4 prev = texelFetch(accTex, pixelCoord, 0);

    //discard a pixel if it has 'nan' or 'inf' values in the new frame
    //(either one would poison this pixel of the running average for good)
    float len = length(next.rgb);
    next = (isnan(len) || isinf(len)) ? vec4(0, 0, 0, 1) : next;

    //the alpha channel holds the weight of the last blend (1/n after n frames),
    //so this frame's weight is 1/(n+1).
    float blend = (frameNumber < 2. || prev.a == 0.0) ? 1.0 : 1. / (1. + 1./prev.a);
    vec3 color = mix(prev.rgb, next.rgb, blend);

    fragColor = vec4(color, blend);
}
