// looseTiles stores the new center and the original radius. Find the
// winning tile only once more at a hit to recover its stone pattern.
float nearestTile(vec3 p, float stock, float kerf, float lift, out int winner){
    float best = 1.e10;
    winner = 0;
    for(int i = 0; i < looseTiles.length(); i++){
        vec3 tile = looseTiles[i];
        vec2 delta = p.xy - tile.xy;
        float cut = cutRadius(tile.z, kerf);
        float reach = cut + best;
        if(dot(delta, delta) > reach*reach) continue;
        float d = tileProfile(length(delta), p.z, cut, tileHeight(tile.z, stock, lift), 0.0);
        if(d < best){
            winner = i;
            best = d;
        }
    }
    return best;
}

float looseDistance(vec3 p, float stock, float kerf, float lift, float bendScale){
    int winner;
    return nearestTile(p, stock, kerf, lift, winner);
}

InlayTile looseTileData(vec3 q, float stock, float kerf, float lift, float bendScale){
    int i;
    nearestTile(q, stock, kerf, lift, i);
    vec3 tile = looseTiles[i];
    // Translate back into the assembled tray before sampling the veins.
    return movedTile(homes[i], tile.xy, tile.z, bendScale/tile.z);
}
