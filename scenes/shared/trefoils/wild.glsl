// A reduced prefix g maps the next ball and both of its contacts.
// Work in world space so the segment between g(a),g(b) stays straight.
float wildDistance(vec3 p, int depth, bool pearls, float width){
    int path[4] = int[4](0, 0, 0, 0);
    int level = 0, j = 0;
    float best = 1e5;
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
        for(int i = level - 1; i >= 0; i--){
            b = invertPearl(b, wildBalls[path[i]]);
        }
        float gap = length(p - b.xyz) - b.w;
        float inflate = pearls ? 0. : min(width, 0.50*b.w);
        if(pearls && level == depth){
            best = min(best, gap);
        } else if(gap - inflate < best){
            // All descendant balls lie inside b. The strand is inflated
            // by at most half the ball radius, also at every finer level.
            if(gap - inflate > 0.12*b.w){
                best = min(best, gap - inflate);
            } else if(level < depth){
                path[level++] = j;
                j = 0;
                continue;
            } else {
                vec3 a = wildContacts[(j + 26)%27], c = wildContacts[j];
                for(int i = level - 1; i >= 0; i--){
                    vec4 m = wildBalls[path[i]];
                    vec3 u = a - m.xyz, v = c - m.xyz;
                    a = m.xyz + u*(m.w*m.w/dot(u, u));
                    c = m.xyz + v*(m.w*m.w/dot(v, v));
                }
                float ra = min(inflate, 0.50*adjacentRadius(path, level, j, (j + 26)%27));
                float rc = min(inflate, 0.50*adjacentRadius(path, level, j, (j + 1)%27));
                // Envelope of linearly varying balls along the chord.
                float len = max(length(c - a), 1e-12);
                vec3 v = (c - a)/len;
                float x = dot(p - a, v), h = length(p - a - x*v);
                float slope = clamp((rc - ra)/len, -0.99999, 0.99999);
                float t = clamp((x + h*slope/sqrt(1. - slope*slope))/len, 0., 1.);
                best = min(best, length(p - mix(a, c, t)) - mix(ra, rc, t));
            }
        }
        j++;
    }
    return best;
}

int wildPartData(vec3 p, int depth, bool pearls, float width){
    return int(pearls);
}
