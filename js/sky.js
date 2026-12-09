import {parseHDR} from "./hdr.js";


//-------------------------------------------------
// THE SKY TEXTURE
//-------------------------------------------------
// makes the texture the tracer reads an image sky from. desc is the sky as
// buildSky() describes it (js/shaderData/buildTraceShader.js).
//
// the texture starts as one white pixel, so the shader always has something
// to read. if the sky is an image, it loads and replaces the pixel:
//     .hdr             stored as floats, already linear
//     anything else    an ordinary image (the shader converts it from sRGB)
// and onLoad({linear}) is called.
//
// the window gets a 'pt-sky-ready' event once the sky is final (at once when
// there is no image to load). the render tests wait for it.

function makeSkyTexture(gl, desc, onLoad){
    let tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255,255,255,255]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    let ready = () => window.dispatchEvent(new Event('pt-sky-ready'));

    if(desc && desc.src && /\.hdr$/i.test(desc.src)){
        fetch(desc.src)
            .then((r) => { if(!r.ok) throw new Error(`HTTP ${r.status}`); return r.arrayBuffer(); })
            .then((buffer) => {
                let {width, height, data} = parseHDR(buffer);
                gl.bindTexture(gl.TEXTURE_2D, tex);
                //full floats if the browser can filter them; otherwise half
                //floats, with the brightest values clamped to what those can hold
                let full = !!gl.getExtension('OES_texture_float_linear');
                if(!full){ for(let i = 0; i < data.length; i++){ data[i] = Math.min(data[i], 65504); } }
                //(parseHDR gives the rows bottom to top already)
                gl.texImage2D(gl.TEXTURE_2D, 0, full ? gl.RGBA32F : gl.RGBA16F, width, height, 0, gl.RGBA, gl.FLOAT, data);
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
                onLoad({linear: true});
            })
            .catch((err) => console.error(`sky .hdr failed to load: ${desc.src} (${err.message ?? err})`))
            .finally(ready);
    }
    else if(desc && desc.src){
        let img = new Image();
        img.onload = () => {
            gl.bindTexture(gl.TEXTURE_2D, tex);
            gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
            gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
            gl.generateMipmap(gl.TEXTURE_2D);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
            onLoad({linear: false});
            ready();
        };
        img.onerror = () => { console.error('sky image failed to load: ' + desc.src); ready(); };
        img.src = desc.src;
    }
    else {
        ready();
    }
    return tex;
}


export {makeSkyTexture};
