import {test} from 'node:test';
import assert from 'node:assert/strict';
import {inflateSync} from 'node:zlib';
import {encodePFM, encodePNG16, stitchPNG16, cropRGBA} from '../../js/export/images.js';
import {tileWindow, planHD} from '../../js/export/HDRender.js';
import {executeTiles} from '../../js/denoise/executeTiles.js';

async function png(blob){
    const bytes = Buffer.from(await blob.arrayBuffer());
    assert.deepEqual([...bytes.subarray(0, 8)], [137,80,78,71,13,10,26,10]);
    const idat = []; let srgb = false;
    for(let p = 8; p < bytes.length;){
        const length = bytes.readUInt32BE(p), type = bytes.toString('ascii', p + 4, p + 8);
        let crc = 0xffffffff;
        for(const b of bytes.subarray(p + 4, p + 8 + length)){
            crc ^= b;
            for(let k = 0; k < 8; k++) crc = crc & 1 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
        }
        assert.equal((crc ^ 0xffffffff) >>> 0, bytes.readUInt32BE(p + 8 + length), `${type} CRC`);
        if(type === 'IDAT') idat.push(bytes.subarray(p + 8, p + 8 + length));
        if(type === 'sRGB') srgb = true;
        p += length + 12;
    }
    assert.equal(bytes[24], 16); assert.equal(bytes[25], 2); assert.ok(srgb);
    return {width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20), data: inflateSync(Buffer.concat(idat))};
}

test('PFM preserves HDR float32 values, RGB channels and bottom-first row order', async () => {
    const pixels = new Float32Array([100000, 0.125, 0, 1, 1, 2, 3, 0.5]);
    const bytes = Buffer.from(await encodePFM(pixels, 1, 2).arrayBuffer());
    const header = 'PF\n1 2\n-1.0\n';
    assert.equal(bytes.toString('ascii', 0, header.length), header);
    assert.deepEqual(Array.from({length: 6}, (_, i) => bytes.readFloatLE(header.length + i * 4)), [100000, .125, 0, 1, 2, 3]);
});

test('PNG16 uses genuine 16-bit values, exact sRGB, and flips GL rows once', async () => {
    const pixels = new Float32Array([0, 0, 0, 1, .001, 1, 100, 1]);
    const result = await png(await encodePNG16(pixels, 1, 2));
    const mapped = (.001 * (2.51 * .001 + .03)) / (.001 * (2.43 * .001 + .59) + .14);
    assert.equal(result.data.readUInt16BE(1), Math.round(mapped * 12.92 * 65535));
    assert.equal(result.data.readUInt16BE(5), 65535);
    assert.equal(result.data.readUInt16BE(8), 0);
    assert.notEqual(result.data.readUInt16BE(1) % 257, 0);
});

test('print tile stitching is byte-exact before compression', async () => {
    const width = 37, height = 29;
    const pixels = Float32Array.from({length: width * height * 4}, (_, i) => (i * 97 % 1013) / 1013);
    const tiles = [];
    for(let i = 0; i < 9; i++){
        const w = tileWindow(width, height, 3, i, 0);
        const inner = {x: w.x + w.crop.x, y: w.y + w.crop.y, width: w.crop.width, height: w.crop.height};
        const px = cropRGBA(pixels, width, inner);
        tiles.push({x: w.outputX, y: w.outputY, blob: await encodePNG16(px, inner.width, inner.height)});
    }
    const whole = await png(await encodePNG16(pixels, width, height));
    const joined = await png(await stitchPNG16(tiles, width, height));
    assert.deepEqual(joined, whole);
});

test('HD windows cover odd image sizes once, with aligned origins and adequate halos', () => {
    for(const [width, height, root] of [[193,129,2], [2053,1027,3], [8001,6001,5]]){
        let area = 0;
        for(let i = 0; i < root * root; i++){
            const w = tileWindow(width, height, root, i, 112);
            assert.equal(w.x % 16, 0); assert.equal(w.y % 16, 0);
            assert.ok(w.width > 0 && w.height > 0);
            assert.ok(w.x + w.width <= width && w.y + w.height <= height);
            if(w.x > 0) assert.ok(w.crop.x >= 112);
            if(w.y > 0) assert.ok(w.crop.y >= 112);
            if(w.x + w.width < width) assert.ok(w.width - w.crop.x - w.crop.width >= 112);
            if(w.y + w.height < height) assert.ok(w.height - w.crop.y - w.crop.height >= 112);
            area += w.crop.width * w.crop.height;
        }
        assert.equal(area, width * height);
    }
    assert.equal(planHD(8000,6000,4000,true).root, 4);
    assert.throws(() => planHD(Infinity, 100), /dimensions/);
});

function fakeNetwork(execute){
    return {executeCPU: execute};
}
function inputs(width, height){
    const device = {lost: new Promise(() => {}), queue: {onSubmittedWorkDone: async () => {}}};
    return {width,height,device,inputScale:1,edge:16,halo:16,
        color:new Float32Array(width*height*4),albedo:new Float32Array(width*height*4),normal:new Float32Array(width*height*4)};
}
test('async tile failures reject instead of hanging the completion', async () => {
    const net = fakeNetwork(async () => { throw new Error('tile failed'); });
    await assert.rejects(executeTiles(net, inputs(32,16), {}, null), /tile failed/);
});
test('cancellation drains the current tile and skips remaining tiles', async () => {
    const job = {cancelled:false}; let calls = 0;
    const net = fakeNetwork(async () => { calls++; job.cancelled = true; return {}; });
    assert.equal(await executeTiles(net, inputs(64,64), job), null);
    assert.equal(calls, 1);
});

test('network tiling round-trips odd sizes and HDR without wrapping padded rows', async () => {
    const data=inputs(37,29);
    for(let i=0;i<data.color.length;i++) data.color[i]=(i*31%139)*.1;
    let calls=0;
    const net=fakeNetwork(async (input,w,h)=>{
        assert.equal(w%16,0); assert.equal(h%16,0); calls++;
        const output=new Float32Array(w*h*3);
        for(let i=0;i<w*h;i++) output.set(input.subarray(i*9,i*9+3),i*3);
        return output;
    });
    const result=await executeTiles(net,data,{});
    assert.equal(calls,6);
    for(let i=0;i<result.length;i++) assert.ok(Math.abs(result[i]-data.color[i])<0.00002);
});
