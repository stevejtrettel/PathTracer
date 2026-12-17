# Harness notes: why some lines are the way they are

The comments in `js/` (outside `js/scenegen/`) say what the code does. This
file holds the bugs that led to a line and the choices that look arbitrary. It
is organized by file. The same kind of notes for the shader are in
[tracer-notes.md](tracer-notes.md).

---

## PathTracer.js

A `Film` records the running average of one view. Each draw takes a sample
number starting at one, which seeds the ray and weights the new sample against
the previous image. Sample one ignores the previous image, so resetting only
needs to restart the count. A display frame can contain many samples. The
tracer keeps first-hit depth in its own alpha.

- **No antialiasing or depth on the canvas.** Every pass draws one
  full-screen triangle, so neither changes a pixel. They do cost memory:
  hundreds of megabytes at 4,000 pixels.
- **The number of buffers is the minimum.** Each film holds one image, and the
  sampler holds one spare that every film swaps with after a draw. Each buffer
  is the image in 32-bit floats, about 180 MB at 4,000 pixels square, so a spare
  one matters in a big render.
- **A paused view keeps its buffers when the size changes** (`pendingSize`).
  Resizing a buffer clears it, so a paused view would go black when the window
  was resized or the Aspect changed. `resize` records the new size, the
  display keeps the old image, and the buffers are resized when sampling
  resumes. A big render never does this: it traces at its own size, and
  `resize` returns while `rendering` is set.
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

## Controls.js — keyboard

- **⌘ on macOS.** No keyup arrives for a key released while ⌘ is held. A
  camera key pressed inside a shortcut (⌘A, ⌘E, ⌘↑) stuck on, and the camera
  kept turning and restarting the render by itself. So keys pressed with ⌘ or
  Ctrl are ignored, and letting go of ⌘ lets go of everything.
- **Losing focus lets go of every key**, for the same reason: the keyup never
  comes.
- **The speeds are per second** (`FLY_SPEED`, `TURN_SPEED`), so they do not
  depend on the frame rate.
- **The Speed slider and Shift do not change turning.** How fast you want to
  move depends on the size of the scene; how fast you want to turn does not.

## Controls.js — orbit

- **The camera is turned rigidly about the pivot.** It is not rebuilt from
  spherical coordinates, so the orbit shares its state with the keyboard and
  the two can be mixed. Elevation stops just short of the poles (`MAX_ELEV`).
- **The pivot moves only by deliberate actions.** It starts at the saved
  camera `target` or the subjects' center. Panning, keyboard strafing and turning,
  flying through it, and Alt-click or double-click move it. A drag does not
  change it, so orbiting does not depend on the focus distance.
- **Orbit speed is capped at a distance** (`ORBIT_SPEED`, 0.004 radians per
  pixel up close), so a far pivot does not swing the camera wildly.
- The drag and pinch directions were chosen by eye; the lines to flip are
  marked.

## saveSettings.js

The file records a view. Its aspect comes from the current canvas setting,
so choosing Fill removes a previously saved ratio. The sky and marching
numbers live in the scene. The generator derives shader switches each time,
so removing a medium also removes its switch. A saved switch could outlive
the material that required it and break compilation.

## UI.js

- **During a big render the panel is locked twice over.** The stylesheet
  blocks the mouse; a check in every knob's handler blocks the keyboard.

## gui/widgets.js

- **A selected slider ignores the arrow keys.** A range input moves on the
  arrow keys, which are also the camera's: holding the up arrow flew forward
  and walked the slider. Only the slider's own response is canceled, so the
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

The thin lens focuses on a plane at `focusDistance`. The view knobs
`heatScale` and `focusBand` belong to individual views; the selected view is
saved as `uiParams.view`. Marching parameters are constants supplied by the
scene when the shader is built.

## createScene.js

- **The fit to the window waits until the window stops changing size.**
  Resize events arrive continuously while an edge is dragged, and each fit
  restarts the render.

## ComputeShader.js

Each draw reads the current entries in `values`. The camera moves its
position vector and facing matrix in place, so the tracer can hold those
same objects throughout the render.
