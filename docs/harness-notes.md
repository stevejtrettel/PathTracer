# Harness notes: why some lines are the way they are

The comments in `js/` (outside `js/scenegen/`) say what the code does. This
file holds what used to sit beside them: the bugs that led to a line, where
something came from, and choices that look arbitrary. It is organised by
file. The same kind of notes for the shader are in
[tracer-notes.md](tracer-notes.md).

---

## PathTracer.js

The tracer and accumulator share a sample number starting at one. A display
frame can contain many samples. The accumulator uses the sample number for
its weight and ignores the old texture on sample one, so resetting only
needs to restart the count. The tracer keeps first-hit depth in its own alpha.

- **No antialiasing or depth on the canvas.** Every pass draws one
  full-screen triangle, so neither changes a pixel. They do cost memory:
  hundreds of megabytes at 4,000 pixels.
- **The number of buffers per shader is the minimum** (tracer 1, accumulate 2,
  display 0). Each is the image in 32-bit floats, about 180 MB at 4,000 pixels
  square, so a spare one matters in a big render.
- **A held view keeps its buffers when the size changes** (`scalePending`).
  Resizing a buffer clears it, so a paused view used to go black when the
  window was resized or the Scale or Aspect changed. Now the display stretches
  the old image over the new canvas, and the buffers are resized when the hold
  ends. This never applies during a big render, which must trace at its own
  size: `rendering` is set before its resize for that reason.
- **Preview while moving** starts on and remembers the last choice in
  local storage. Preview frames go straight to the display.
- **An animation frame can contain several samples.** `SampleBatch.js` uses
  the time between frames to choose how many to take. `PathTracer.newFrame`
  shortens a batch at an auto-save or stop. The render tests also pass in
  the remaining sample count so a faster machine gets the same random seeds.
- **Flying uses the time since the last frame, capped at a tenth of a
  second**, so one slow frame (a shader compiling) cannot fling the camera.
- **`saveImage` uses `toBlob`**, which copies the canvas at once and encodes
  off the main thread. `toDataURL` blocks and builds a very long string for a
  large image.
- **The download's address is released a minute later.** Releasing it at once
  can cancel the download in some browsers.
- A fit to the window that changes nothing does not restart the render: some
  resize events keep the size.

## sky.js

- **An `.hdr` is uploaded as full 32-bit floats when the browser can filter
  them.** A sun that is not clipped is brighter than the largest half-float
  (65,504). Half floats store that as infinity, the accumulator counts such
  samples as black, and the sun went black and lit nothing. Without the extension the
  values are clamped into range instead.
- An ordinary image gets mipmaps; the shader reads level 0 of an `.hdr` only.

## Controls.js — keyboard

- **⌘ on macOS.** No keyup arrives for a key released while ⌘ is held. A
  camera key pressed inside a shortcut (⌘A, ⌘E, ⌘↑) stuck on, and the camera
  kept turning and restarting the render by itself. So keys pressed with ⌘ or
  Ctrl are ignored, and letting go of ⌘ lets go of everything.
- **Losing focus lets go of every key**, for the same reason: the keyup never
  comes.
- **The speeds are the old per-frame steps** (0.03 and 0.007) at 60 frames per
  second, now per second.
- **The Speed slider and Shift do not change turning.** How fast you want to
  move depends on the size of the scene; how fast you want to turn does not.

## Controls.js — orbit

- **Adapted from the PathTracerGLSL repository's `OrbitControls.ts`.** That
  version keeps the camera as spherical coordinates about a target and
  rebuilds it with a look-at. Here the existing camera is turned rigidly about
  a point instead, so it shares its state with the keyboard and the two can be
  mixed. The pole limits are from that version; its drag speed was 0.01
  radians per pixel, against 0.003 here.
- **The point it turns about is fixed.** Moving it on each drag, to the focus
  distance for example, made orbiting feel different in every scene.
- The drag and pinch directions were chosen by eye; the lines to flip are
  marked.

## saveSettings.js

The file records a view. Its aspect comes from the current canvas setting,
so choosing Fill removes a previously saved ratio. The sky and marching
numbers live in the scene. The generator derives shader switches each time,
so removing a medium also removes its switch. A saved switch once outlived
the material that required it and broke compilation.

## UI.js

- **During a big render the panel is locked twice over.** The stylesheet
  blocks the mouse; a check in every knob's handler blocks the keyboard.
- The Quarter scale is what used to be a separate "preview" toggle.

## gui/widgets.js

- **A selected slider ignores the arrow keys.** A range input moves on the
  arrow keys, which are also the camera's: holding the up arrow flew forward
  and walked the slider. Only the slider's own response is cancelled, so the
  camera still flies.
- **A dropdown's options are stored by position**, so a value of any type,
  `null` and fractions included, comes back unchanged.

## gui/ErrorOverlay.js

- The line numbers in a shader error are lines of the assembled shader. Mapping
  them back to the `.glsl` file they came from would need a source map through
  the include plugin, which is a much larger job.

## shaderData/knobs.js

Only knob names and values go in the save file. Labels and ranges stay
with their declarations.

## shaderData/engineKnobs.js

The thin lens focuses on a plane. Its distance is saved as `focalLength`
and shown as Focus Distance. Marching parameters are constants supplied
by the scene when the shader is built.

## createScene.js

- **The fit to the window waits until the window stops changing size.**
  Resize events arrive continuously while an edge is dragged, and each fit
  restarts the render.

## ComputeShader.js

Each draw reads the current entries in `values`. The camera moves its
position vector and facing matrix in place, so the tracer can hold those
same objects throughout the render.
