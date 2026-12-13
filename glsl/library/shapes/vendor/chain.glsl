//----------------------------------------------------------------------------
// chain: twenty links in two staggered sets of ten, from NVIDIA's sdf-explorer.
// Each link follows the rim of a rounded rectangle in its own xy plane.
//----------------------------------------------------------------------------

/*
Copyright 2019 @eiffie
License Creative Commons Attribution-NonCommercial-ShareAlike 3.0 Unported License.
*/

/******************************************************************************
 * The MIT License (MIT)
 * Copyright (c) 2021, NVIDIA CORPORATION.
 * Permission is hereby granted, free of charge, to any person obtaining a copy of
 * this software and associated documentation files (the "Software"), to deal in
 * the Software without restriction, including without limitation the rights to
 * use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of
 * the Software, and to permit persons to whom the Software is furnished to do so,
 * subject to the following conditions:
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS
 * FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR
 * COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER
 * IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN
 * CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
 ******************************************************************************/

// Rotate the sample into a link's frame. Its local x axis runs along the
// chain. The radius varies around the ring and the link rolls about x.
// Both phase offsets in the original are 60 radians.
float chain_link(vec3 p, float angle){
    p.xy = rot2(angle)*p.xy;
    p.y += 1.0 + 0.2*sin(angle + 60.0);
    p.yz = rot2(4.5*angle + 60.0)*p.yz;

    // Stretch a circular ring in two directions to make the straight runs.
    vec3 q = opElongate(p, vec3(0.125, 0.025, 0.0));
    return torusDistance(q, 0.1, 0.02);
}

float chainDistance(vec3 p, float size){
    const float scale = 0.7;
    p = (p/size - vec3(0.11, 0.0, 0.0))/scale;

    // Measure the angle from -y in units of one ten-link sector.
    // Check the nearest whole sector and the nearest half sector. The two
    // links straddle the sample, with 18 degrees of arc and 81 of roll.
    const float stepAngle = 2.0*PI/10.0;
    float angle = length(p.xy) > 0.0 ? atan(p.x, -p.y) : 0.0;
    float sector = angle/stepAngle;
    float a = floor(sector + 0.5)*stepAngle;
    float b = (floor(sector) + 0.5)*stepAngle;
    return min(chain_link(p, a), chain_link(p, b)) * scale * 0.6 * size;
}

// 0.7 * (1.2 + length(vec2(0.125, 0.025)) + 0.1 + 0.02) < 1.03.
float chainBound(vec3 p, float size){
    return length(p - vec3(0.11*size, 0.0, 0.0)) - 1.03*size;
}
