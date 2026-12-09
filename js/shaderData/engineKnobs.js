//-------------------------------------------------
// ENGINE KNOBS
//-------------------------------------------------
// the knobs every scene has: camera, render, scratch and debug. a scene's
// settings.uiParams gives their values (withValues() in knobs.js).

// Camera tab.
// `lens` picks the camera model (glsl/tracer/rays/camera.glsl). a scene that
// saves none gets Sphere Focus.
// `focalLength` is the distance to what is sharp. the panel calls it Focus
// Distance; the saved name is kept so old settings files still load.
const LENS_MODELS = [
    { name: 'pinhole',      label: 'Pinhole' },
    { name: 'sphereFocus',  label: 'Sphere Focus' },
    { name: 'thinLens',     label: 'Thin Lens' },
    { name: 'orthographic', label: 'Orthographic' },
];
const cameraKnobs = [
    { name: 'lens',        label: 'Lens', type: 'choice', options: LENS_MODELS, value: 'sphereFocus', group: 'camera' },
    { name: 'aperture',    label: 'Aperture',     min: 0,  max: 0.3, step: 0.0005, value: 0,    group: 'camera' },
    { name: 'focalLength', label: 'Focus Distance', min: 0, max: 40, step: 0.01,  value: 14.92, group: 'camera' },
    { name: 'fov',         label: 'FOV',          min: 15, max: 140, step: 1,     value: 29,    group: 'camera' },
    // pass: 'display' = a uniform of the display shader, so moving it does
    // not restart the render
    { name: 'exposure',    label: 'Exposure',     min: 0,  max: 2,   step: 0.01,  value: 1,     group: 'camera', pass: 'display' },
];

// Render tab
const renderKnobs = [
    { name: 'maxBounces', label: 'Max Bounces', type: 'int', min: 1, max: 100, step: 1, value: 50, group: 'render' },
    // spectral: each ray gets a random wavelength (glsl/tracer/rays/spectral.glsl).
    // `dispersion` below is how much the wavelength bends it, and does nothing
    // until spectral is on
    { name: 'spectral',   label: 'Spectral',   type: 'bool', value: false, group: 'render' },
    // aim diffuse bounces at the lights (glsl/tracer/interact/aimLights.glsl):
    // the same image with less noise. off, to compare
    { name: 'aimLights',  label: 'Aim at Lights', type: 'bool', value: true, group: 'render' },
    // the sky: how bright, and turned how far about the vertical (degrees)
    { name: 'skyIntensity', label: 'Sky Intensity', min: 0, max: 4,   step: 0.01, value: 1, group: 'render' },
    { name: 'skyRotation',  label: 'Sky Rotation',  min: 0, max: 360, step: 1,    value: 0, group: 'render' },
    { name: 'dispersion', label: 'Dispersion', min: 0, max: 0.3, step: 0.005, value: 0, group: 'render' },
];

// four spare dials, on the Scene tab, for trying a value before it gets a name
const scratchKnobs = [
    { name: 'scratch1', label: 'scratch1', min: 0, max: 1, step: 0.001, value: 0, group: 'scratch' },
    { name: 'scratch2', label: 'scratch2', min: 0, max: 1, step: 0.001, value: 0, group: 'scratch' },
    { name: 'scratch3', label: 'scratch3', min: 0, max: 1, step: 0.001, value: 0, group: 'scratch' },
    { name: 'scratch4', label: 'scratch4', min: 0, max: 1, step: 0.001, value: 0, group: 'scratch' },
];

// Debug tab. uDebugMode picks a debug view (glsl/tracer/trace/debugPass.glsl):
//   0 off | 1 normals | 2 cost heatmap | 3 DE quality | 4 depth
//   5 overstep | 6 albedo | 7 lit preview | 8 focus peaking | 9 bound shells
const debugKnobs = [
    { name: 'uDebugMode',   label: 'Mode',       type: 'int', min: 0,    max: 9,   step: 1,    value: 0,   group: 'debug' },
    { name: 'dbgHeatScale', label: 'Heat Scale',              min: 8,    max: 512, step: 1,    value: 128, group: 'debug' },
    { name: 'dbgFocusBand', label: 'Focus Band',              min: 0.002, max: 2, step: 0.002, value: 0.1, group: 'debug' },
];

// all of them, in the order they are declared in the shader
const engineKnobs = [...cameraKnobs, ...renderKnobs, ...scratchKnobs, ...debugKnobs];

export {cameraKnobs, renderKnobs, scratchKnobs, debugKnobs, engineKnobs};
