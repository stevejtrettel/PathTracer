// Runs in the comparison tab in headless Chrome. Preserve each camera's crop.
export async function contactSheet(entries, columns, width){
    const height = Math.round(width * 0.75);
    const pad = 12, stride = height + 36;
    const canvas = document.createElement('canvas');
    canvas.width = (width + pad)*columns + pad;
    canvas.height = stride*Math.ceil(entries.length / columns) + pad;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#101318';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.font = '14px system-ui';
    ctx.fillStyle = '#e3e8f0';
    ctx.imageSmoothingQuality = 'high';
    for(const [i,[name,src]] of entries.entries()){
        const img = new Image();
        img.src = src;
        await img.decode();
        const scale = Math.min(width/img.width, height/img.height);
        const w = img.width*scale, h = img.height*scale;
        const x = pad + (i%columns)*(width+pad), y = pad + Math.floor(i/columns)*stride;
        ctx.drawImage(img, x+(width-w)/2, y+(height-h)/2, w, h);
        ctx.fillText(name, x+(width-w)/2, y+height+19, width);
    }
    return canvas.toDataURL('image/jpeg',0.94);
}
