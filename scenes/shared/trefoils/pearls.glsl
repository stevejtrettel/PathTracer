// The 27 balls of the necklace as (centre, radius), and the points where
// neighbours touch. geometry.js fills in the data.
const vec4 wildBalls[27] = vec4[27](MIRRORS);
const vec3 wildContacts[27] = vec3[27](CONTACTS);

// The image of ball b under inversion in ball m.
vec4 invertPearl(vec4 b, vec4 m){
    vec3 v = b.xyz - m.xyz;
    float k = m.w*m.w/(dot(v, v) - b.w*b.w);
    return vec4(m.xyz + k*v, k*b.w);
}

// Across a contact the two words swap their maximal alternating suffix.
// The two mirrors involved both fix this point.
float adjacentRadius(int path[4], int level, int j, int other){
    vec4 b = wildBalls[other];
    bool swapTail = true;
    for(int i = level - 1; i >= 0; i--){
        int k = path[i];
        swapTail = swapTail && (k == j || k == other);
        if(swapTail) k = (k == j ? other : j);
        b = invertPearl(b, wildBalls[k]);
    }
    return b.w;
}
