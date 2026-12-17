// True while the user types in a field, where X, H and the camera keys
// are just letters.
export function isTypingTarget(a){
    const tag = a && a.tagName;
    return tag === 'TEXTAREA' || tag === 'SELECT' ||
           (tag === 'INPUT' && (a.type === 'number' || a.type === 'text'));
}

// The largest {x, y} box of the given aspect ratio that fits the window.
// A null aspect gives the whole window.
export function fitAspect(aspect){
    let w = window.innerWidth, h = window.innerHeight;
    if(aspect){
        if(w / h > aspect) w = Math.round(h * aspect);
        else               h = Math.round(w / aspect);
    }
    return {x: w, y: h};
}

// Start a browser download of a Blob.
export function downloadBlob(blob, filename){
    const url  = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = filename;
    link.href = url;
    link.click();
    // Releasing the URL at once can cancel the download.
    setTimeout(() => URL.revokeObjectURL(url), 60000);
}
