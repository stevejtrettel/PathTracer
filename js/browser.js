// is the user typing in a field? (then X, H and the camera keys are just letters)
export function isTypingTarget(a){
    let tag = a && a.tagName;
    return tag === 'TEXTAREA' || tag === 'SELECT' ||
           (tag === 'INPUT' && (a.type === 'number' || a.type === 'text'));
}


// the largest {x,y} box of the given width/height that fits the window
// (null = the whole window)
export function fitAspect(aspect){
    let w = window.innerWidth, h = window.innerHeight;
    if(aspect){
        if(w / h > aspect) w = Math.round(h * aspect);
        else               h = Math.round(w / aspect);
    }
    return {x: w, y: h};
}


// trigger a browser download of a Blob
export function downloadBlob(blob, filename){
    let url  = URL.createObjectURL(blob);
    let link = document.createElement('a');
    link.download = filename;
    link.href = url;
    link.click();
    //(letting go of the url at once can cancel the download)
    setTimeout(() => URL.revokeObjectURL(url), 60000);
}
