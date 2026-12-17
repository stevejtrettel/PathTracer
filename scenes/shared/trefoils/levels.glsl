// Depth-first traversal. The transformed parent encloses every child,
// so its distance is a safe step until the ray is near that branch.
float levelSetDistance(vec3 p, int depth, float cutoff){
    int path[16] = int[16](0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
    int level = 0, j = 0;
    float best = 1e5;
    while(true){
        if(j == 27){
            if(level == 0) break;
            level--;
            j = path[level] + 1;
            continue;
        }
        if(level > 0 && path[max(0, level - 1)] == j){
            j++;
            continue;
        }
        vec4 b = wildBalls[j];
        for(int i = level - 1; i >= 0; i--) b = invertPearl(b, wildBalls[path[i]]);
        float gap = length(p - b.xyz) - b.w;
        if(gap < best){
            // Keep the first enclosing ball below the selected radius or march precision.
            if(level == depth || b.w < max(cutoff, 0.000003) || gap > 0.12*b.w){
                best = gap;
            } else {
                path[level] = j;
                level++;
                j = 0;
                continue;
            }
        }
        j++;
    }
    return best;
}
