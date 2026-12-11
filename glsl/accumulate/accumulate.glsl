//-------------------------------------------------
// ACCUMULATE — running average of the samples at one pixel
//-------------------------------------------------

uniform float frameNumber;  //sample count, starting at 1
uniform sampler2D newTex;
uniform sampler2D accTex;

out vec4 fragColor;

void main(){
    ivec2 pixel = ivec2(gl_FragCoord.xy);
    vec3 next = texelFetch(newTex, pixel, 0).rgb;

    //Count a nonfinite sample as black so it cannot poison the average.
    if(any(isnan(next)) || any(isinf(next))) next = vec3(0.);

    //After a reset the buffer still holds the old image. Ignore it.
    if(frameNumber == 1.){
        fragColor = vec4(next, 1.);
        return;
    }

    //The previous n-1 samples together have weight (n-1)/n.
    vec3 previous = texelFetch(accTex, pixel, 0).rgb;
    vec3 average = mix(previous, next, 1. / frameNumber);
    fragColor = vec4(average, 1.);
}
