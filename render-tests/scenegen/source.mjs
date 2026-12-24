// Run in Node so the reader and the build use the same import resolver.
import assert from 'node:assert/strict';
import {listScenes} from '../../scripts/scenes.mjs';
import {sceneFiles} from '../../scripts/sceneFiles.mjs';
import {wrapGLSL} from '../../js/scenegen/wrapGLSL.js';

for(const name of listScenes()) sceneFiles(name);

const pearls = sceneFiles('trefoilPearlDetail');
assert.deepEqual(pearls.slice(0, 2), [
    'trefoilPearlDetail/src/scene.js',
    'trefoilPearlDetail/src/settings.js',
]);
assert.ok(pearls.includes('shared/trefoils/pearls.js'));
assert.ok(pearls.includes('shared/trefoils/levels.glsl'));

const vector = 'vec4(1.0, -1.0, 2.0e-8, 0.0)';
const matrix = 'mat4(' + Array(4).fill(vector).join(', ') + ')';
const line = '    return packing(q, ' + matrix + ', steps);';
const wrapped = wrapGLSL(line);
assert.ok(wrapped.split('\n').every(row => row.length <= 110));
assert.equal(wrapped.replace(/\s+/g, ' '), line.replace(/\s+/g, ' '));
assert.equal(wrapped.split(vector).length, 5);
assert.equal(wrapGLSL(wrapped), wrapped);

for(const text of ['#define FIELD ' + line, '// ' + line, '/*\n' + line + '\n*/']){
    assert.equal(wrapGLSL(text), text);
}
