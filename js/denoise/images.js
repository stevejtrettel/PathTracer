// The tracer numbers rows from the bottom, OIDN from the top. Reverse
// all three inputs and the result in place, using one scanline of scratch.
export function flipRows(image){
    const {width, height, data} = image;
    const stride = width * 4;
    const row = new data.constructor(stride);
    for(let y = 0; y < Math.floor(height / 2); y++){
        const a = y * stride, b = (height - 1 - y) * stride;
        row.set(data.subarray(a, a + stride));
        data.copyWithin(a, b, b + stride);
        data.set(row, b);
    }
    return image;
}

// OIDN's albedo-only model works in sRGB. Convert just the albedo for
// that pass. The final HDR model expects linear albedo again.
export function toSRGB(x){
    return x <= 0.0031308 ? 12.92*x : 1.055*x**(1/2.4) - 0.055;
}

export function toLinear(x){
    return x <= 0.04045 ? x/12.92 : ((x + 0.055)/1.055)**2.4;
}

export function convert(image, transfer){
    const table = Uint8ClampedArray.from({length: 256}, (_, i) => 255 * transfer(i / 255));
    const data = image.data;
    for(let i = 0; i < data.length; i++) data[i] = table[data[i]];
    return image;
}
