// The plane passes through the origin. Its outward unit normal gives
// the signed height, negative in the solid half. For a standalone floor,
// trace.halfSpace finds the crossing directly even at shallow angles.
//
// Keep a floor that cuts off detail inside a fractal in the fractal's
// own field. A separate floor leaves that detail in the march.
float halfSpaceDistance(vec3 p, vec3 normal){
    return dot(p, normal);
}
