// Match OIDN's HDR input scale. Average small patches before taking logs
// so that individual dark samples do not skew the exposure of a noisy image.
// This scale is undone by the network, independent of the display slider.
export function inputScale({data, width, height}){
    const cols = Math.ceil(width / 16);
    const rows = Math.ceil(height / 16);
    let sum = 0, count = 0;

    for(let row = 0; row < rows; row++){
        const top = Math.floor(row * height / rows);
        const bottom = Math.floor((row + 1) * height / rows);
        for(let col = 0; col < cols; col++){
            const left = Math.floor(col * width / cols);
            const right = Math.floor((col + 1) * width / cols);
            let light = 0;
            for(let y = top; y < bottom; y++){
                let i = 4 * (y * width + left);
                for(let x = left; x < right; x++, i += 4){
                    light += 0.212671 * data[i] + 0.715160 * data[i+1] + 0.072169 * data[i+2];
                }
            }
            const mean = light / ((right - left) * (bottom - top));
            if(mean > 1e-8){
                sum += Math.log2(mean);
                count++;
            }
        }
    }
    return count ? 0.18 / 2 ** (sum / count) : 1;
}
