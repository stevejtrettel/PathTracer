// The central cell w = 1 and its eight neighbors in the 24-cell with
// vertices (±1, ±1, 0, 0) and permutations. Project from w = -k to w = 1.
vec3 chamberWalls(vec3 p, float gap){
    float k = 1.55;
    vec3 q = abs(p) - gap;
    float s = q.x + q.y + q.z;
    float center = (s + 3.*gap - 1.) / sqrt(3.);

    // In the positive orthant x+y+z+w = 2. Each coordinate lies in [0,1].
    // After projection the eight bounding planes are still triangular faces.
    vec3 d = (vec3(k+1.+s) - (k+2.)*q) / length(vec3(k+1.,1.,1.));
    vec2 walls = vec2(s-1., 2.*(k+1.)/k-s) / sqrt(3.);
    walls = vec2(min(walls.x,walls.y), max(walls.x,walls.y));
    for(int i=0; i<3; i++){
        vec2 pair = vec2(min(q[i],d[i]), max(q[i],d[i]));
        walls = vec2(min(walls.x,pair.x), min(min(walls.y,pair.y), max(walls.x,pair.x)));
    }
    return vec3(center,walls);
}

float jewelDistance(vec3 p, float gap, float window, bool reveal){
    vec3 wall = chamberWalls(p,gap);
    float shell = abs(wall.y-0.044)-0.036;
    float outer = max(shell, wall.z-window);
    // Remove the two cells along the viewing diagonal.
    if(reveal){
        outer = max(outer, min(-p.x, min(p.y,p.z)));
        outer = max(outer, min(p.x, min(-p.y,-p.z)));
    }
    return min(wall.x+0.008, outer);
}

int jewelPartData(vec3 p, float gap, float window, bool reveal){
    vec3 wall = chamberWalls(p,gap);
    if(wall.x < 0.) return 0;
    return wall.z < 0.042 || wall.z > window-0.018 ? 1 : 2;
}
