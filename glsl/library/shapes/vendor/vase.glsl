//----------------------------------------------------------------------------
// vase: an open vessel with horizontal ridges, from NVIDIA's sdf-explorer.
// The tracer supplies the primitives and the smooth union.
//----------------------------------------------------------------------------

/*
Copyright 2018 Wes Bakane @WB
License Creative Commons Attribution-NonCommercial-ShareAlike 3.0 Unported License.
Link: https://www.shadertoy.com/view/4tKfWW
*/

/******************************************************************************
 This work is a derivative of work by Wes Bakane used under CC BY-NC-SA 3.0.
 This work is licensed also under CC BY-NC-SA 3.0 by NVIDIA CORPORATION.
 ******************************************************************************/

float vaseDistance(vec3 p, float size){
    p /= size;
    float body = cylinderDistance(p, 0.2, 0.75, 0.0);
    float belly = ballDistance(p - vec3(0.0, -0.25, 0.0), 0.45);
    float lip = ballDistance(p - vec3(0.0, 1.0, 0.0), 0.4);
    float cut = cylinderDistance(p - vec3(0.0, 1.75, 0.0), 1.0, 1.0, 0.0);

    float d = opSmoothUnion(body, belly, 0.2);
    d = opSmoothUnion(d, lip, 0.2);
    d = opSubtract(opOnion(d, 0.01), cut);
    return size*(d + cos(p.y*100.0)/300.0);
}

// The upper sphere is centred at height 1 with radius 0.4. Allow for
// the two smooth joins, the wall and the ridges even before the cut.
float vaseBound(vec3 p, float size){
    return length(p) - 1.52*size;
}
