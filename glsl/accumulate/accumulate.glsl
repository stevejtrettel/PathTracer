// Average one more sample into the image. A bad sample counts as black.
vec3 accumulate(highp sampler2D previous, vec3 next, float n){
    if(any(isnan(next)) || any(isinf(next))) next = vec3(0.);
    if(n == 1.) return next;

    ivec2 pixel = ivec2(gl_FragCoord.xy);
    vec3 average = texelFetch(previous, pixel, 0).rgb;
    return mix(average, next, 1. / n);
}
