// The twelve edges of a box, grouped by direction (Inigo Quilez).
// An x strut spans the full width in x and hugs a face in both y and z.
float boxFrameDistance(vec3 p, vec3 halfSize, float halfThickness){
    vec3 face = abs(p) - halfSize;
    // Each strip extends from the face inward by twice halfThickness.
    vec3 strip = abs(face + halfThickness) - halfThickness;

    float x = boxFromFaces(vec3(face.x, strip.y, strip.z));
    float y = boxFromFaces(vec3(strip.x, face.y, strip.z));
    float z = boxFromFaces(vec3(strip.x, strip.y, face.z));
    return min(x, min(y, z));
}
