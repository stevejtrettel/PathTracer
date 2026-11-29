// Encoders consume linear float pixels, never the viewport. Array rows are
// bottom first. PFM preserves float32 radiance; PNG16 is ACES + exact sRGB.
export function downloadBlob(blob, filename){
    const url = URL.createObjectURL(blob), link = document.createElement('a');
    link.download = filename; link.href = url; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
}

export function cropRGBA(pixels, width, rect){
    const result = new Float32Array(rect.width * rect.height * 4);
    for(let y = 0; y < rect.height; y++){
        const start = ((y + rect.y) * width + rect.x) * 4;
        result.set(pixels.subarray(start, start + rect.width * 4), y * rect.width * 4);
    }
    return result;
}

export function encodePFM(pixels, width, height){
    const rgb = new ArrayBuffer(width * height * 12), view = new DataView(rgb);
    for(let p = 0; p < width * height; p++) for(let c = 0; c < 3; c++){
        view.setFloat32((p * 3 + c) * 4, pixels[p * 4 + c], true);
    }
    return new Blob([`PF\n${width} ${height}\n-1.0\n`, rgb], {type: 'application/octet-stream'});
}

function displayValue(v, exposure, exact){
    const x = Math.max(0, v * exposure);
    const y = Math.min(1, (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14));
    return exact ? (y <= 0.0031308 ? 12.92 * y : 1.055 * y ** (1 / 2.4) - 0.055) : y ** 0.4545;
}

const crcTable = Uint32Array.from({length: 256}, (_, i) => {
    let c = i;
    for(let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
});
function chunk(type, data){
    const bytes = new Uint8Array(data.length + 12), view = new DataView(bytes.buffer);
    view.setUint32(0, data.length);
    bytes.set(new TextEncoder().encode(type), 4); bytes.set(data, 8);
    let crc = 0xffffffff;
    for(let i = 4; i < bytes.length - 4; i++) crc = crcTable[(crc ^ bytes[i]) & 255] ^ (crc >>> 8);
    view.setUint32(bytes.length - 4, (crc ^ 0xffffffff) >>> 0);
    return bytes;
}

export async function encodePNG16(pixels, width, height, exposure = 1){
    const stride = width * 6 + 1;
    const scanlines = new Uint8Array(height * stride), view = new DataView(scanlines.buffer);
    for(let y = 0; y < height; y++) for(let x = 0; x < width; x++) for(let c = 0; c < 3; c++){
        const v = pixels[((height - 1 - y) * width + x) * 4 + c];
        view.setUint16(y * stride + 1 + x * 6 + c * 2, Math.round(65535 * displayValue(v, exposure, true)));
    }
    return encodeScanlines(scanlines, width, height);
}

async function encodeScanlines(scanlines, width, height){
    const stream = new Blob([scanlines]).stream().pipeThrough(new CompressionStream('deflate'));
    const compressed = new Uint8Array(await new Response(stream).arrayBuffer());
    const header = new Uint8Array(13), hv = new DataView(header.buffer);
    hv.setUint32(0, width); hv.setUint32(4, height); header[8] = 16; header[9] = 2;
    return new Blob([new Uint8Array([137,80,78,71,13,10,26,10]), chunk('IHDR', header),
        chunk('sRGB', new Uint8Array([0])), chunk('IDAT', compressed), chunk('IEND', new Uint8Array())], {type: 'image/png'});
}

// Join our own filter-0 PNG16 tiles without going through an 8-bit canvas.
// Allocation failure leaves the already-downloaded print tiles intact.
export async function stitchPNG16(tiles, width, height, cancelled = () => false){
    const stride = width * 6 + 1;
    if(height * stride > 512 * 1024 ** 2) throw new Error('Image exceeds the 512 MB stitching budget; assemble the saved print tiles externally');
    const full = new Uint8Array(height * stride);
    for(const tile of tiles){
        if(cancelled()) throw new DOMException('Export cancelled', 'AbortError');
        const bytes = new Uint8Array(await tile.blob.arrayBuffer()), view = new DataView(bytes.buffer);
        const tw = view.getUint32(16), th = view.getUint32(20), chunks = [];
        for(let p = 8; p < bytes.length;){
            const length = view.getUint32(p);
            if(String.fromCharCode(...bytes.subarray(p + 4, p + 8)) === 'IDAT') chunks.push(bytes.subarray(p + 8, p + 8 + length));
            p += length + 12;
        }
        const stream = new Blob(chunks).stream().pipeThrough(new DecompressionStream('deflate'));
        const data = new Uint8Array(await new Response(stream).arrayBuffer());
        for(let y = 0; y < th; y++){
            const start = y * (tw * 6 + 1);
            if(data[start] !== 0) throw new Error('Unexpected PNG filter in print tile');
            full.set(data.subarray(start + 1, start + 1 + tw * 6), (tile.y + y) * stride + 1 + tile.x * 6);
        }
    }
    if(cancelled()) throw new DOMException('Export cancelled', 'AbortError');
    return encodeScanlines(full, width, height);
}

export async function encodePNG8(pixels, width, height, exposure = 1){
    const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
    const ctx = canvas.getContext('2d'), img = ctx.createImageData(width, height);
    for(let y = 0; y < height; y++) for(let x = 0; x < width; x++){
        const dst = (y * width + x) * 4, src = ((height - 1 - y) * width + x) * 4;
        for(let c = 0; c < 3; c++) img.data[dst + c] = Math.round(255 * displayValue(pixels[src + c], exposure, false));
        img.data[dst + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
    if(!blob) throw new Error('Could not encode the export image');
    canvas.width = canvas.height = 1;
    return blob;
}

export const encodeImage = (pixels, width, height, format, exposure) => format === 'png16'
    ? encodePNG16(pixels, width, height, exposure) : encodePNG8(pixels, width, height, exposure);
