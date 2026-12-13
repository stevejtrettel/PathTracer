// A photographic studio with a seamless curve from the floor to the walls.
// Round a smaller box back out to the requested size, then turn it inside out.
float coveDistance(vec3 p, vec3 halfSize, float radius){
    return radius - boxDistance(p, halfSize - vec3(radius));
}
