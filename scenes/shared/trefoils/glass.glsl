// Each contact occurs exactly once as the outgoing end of a chord.
// The marker is small relative to both incident balls, so a parent
// inflated by the same fraction encloses all its descendants.
void jeweledDistance(vec3 p, int depth, float fraction, float seat, float thickness, bool visible,
                     out float crystal, out float pearl){
    int path[4] = int[4](0, 0, 0, 0);
    int level = 0, j = 0;
    crystal = pearl = 1e5;
    while(true){
        if(j == 27){
            if(level == 0) break;
            j = path[--level] + 1;
            continue;
        }
        if(level > 0 && path[level - 1] == j){
            j++;
            continue;
        }
        vec4 b = wildBalls[j];
        for(int i = level - 1; i >= 0; i--) b = invertPearl(b, wildBalls[path[i]]);
        float gap = length(p - b.xyz) - b.w;
        float lower = gap - fraction*b.w;
        if(level < depth){
            if(lower > 0.15*b.w){
                crystal = min(crystal, gap);
                pearl = min(pearl, lower);
            } else {
                path[level++] = j;
                j = 0;
                continue;
            }
        } else {
            if(lower < pearl || gap < crystal){
                vec3 a = wildContacts[j], z = wildContacts[(j + 26)%27];
                for(int i = level - 1; i >= 0; i--){
                    vec4 m = wildBalls[path[i]];
                    vec3 u = a - m.xyz, v = z - m.xyz;
                    a = m.xyz + u*(m.w*m.w/dot(u, u));
                    z = m.xyz + v*(m.w*m.w/dot(v, v));
                }
                float r = fraction*min(b.w, adjacentRadius(path, level, j, (j + 1)%27));
                float rz = fraction*min(b.w, adjacentRadius(path, level, j, (j + 26)%27));
                float outer = b.w - seat*min(r, rz);
                float cut = gap + seat*min(r, rz);
                if(thickness < 1.) cut = max(cut, -cut - max(0.00002, outer*thickness));
                crystal = min(crystal, cut);
                pearl = min(pearl, length(p - a) - r);
            }
        }
        j++;
    }
    // Leave a small air gap between the bead and its glass socket.
    crystal = visible ? max(crystal, 0.000025 - pearl) : 1e5;
}
