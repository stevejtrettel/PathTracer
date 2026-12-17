// Historical prototype from 14 December 2026. The public implementation lives in js/scenegen/materials.js.
function edit(materialRecord, patch) {
    if (!materialRecord || isGlsl(materialRecord) || typeof materialRecord === 'string') {
        fail('Edit the hand-written GLSL directly.');
    }
    if (materialRecord.cases) {
        const cases = materialRecord.cases.map(([mask, value]) => [mask, edit(value, patch)]);
        return choose(...cases, edit(materialRecord.otherwise, patch));
    }
    const {surface, medium, name, bump} = material(materialRecord);
    let relief = bump;
    for (const [key, value] of Object.entries(patch)) {
        if (value === undefined) fail('Missing value for ' + key);
        if (key === 'bump') { relief = value; continue; }
        const inside = key === 'glow' || (key !== 'emit' && Object.hasOwn(MEDIUM, key));
        const target = inside ? medium : surface;
        const field = key === 'glow' ? 'emit' : key;
        const types = inside ? MEDIUM : SURFACE;
        if (!Object.hasOwn(types, field)) fail('Unknown material property ' + key);
        lit(types[field], value);
        target[field] = value;
    }
    return material({surface, medium, name, bump: relief});
}
function methods(record) {
    return Object.defineProperties(record, {
        where: {value: where},
        with: {value(patch){ return edit(this, patch); }},
        gloss: {value(value){ return this.with({gloss:value}); }},
        roughness: {value(value){ return this.with({roughness:value}); }},
        subsurface: {value(options = {}){
            if(this.cases) fail('Give the base an interior before applying .where().');
            if(this.surface.gloss === 1) fail('All the light reflects. Lower gloss first.');
            const {transmit, ior, meanFreePath, scatter} = take('.subsurface()', options, {
                transmit: this.surface.transmit ?? 1,
                ior: this.medium.ior ?? 1.4,
                meanFreePath: this.medium.meanFreePath ?? 0.1,
                scatter: this.medium.scatter ?? 1,
            });
            return this.with({transmit, ior, meanFreePath, scatter});
        }},
    });
}
