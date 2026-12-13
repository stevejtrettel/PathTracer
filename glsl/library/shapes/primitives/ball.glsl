//----------------------------------------------------------------------------
// ball
//----------------------------------------------------------------------------


// p is in the ball's own coordinates, with the origin at the centre
float ballDistance(vec3 p, float radius){
    return length(p) - radius;
}
