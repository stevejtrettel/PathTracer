// Each lesson is a runnable scene. Explanations live here so the gallery
// can display the actual scene and camera files alongside each exercise.
export const chapters = [
    {
        id: 'first-scene', title: 'Your first scene',
        lessons: [
            {
                name: 'firstSphere', title: 'Place a sphere',
                summary: 'Start with one object in a ready-made studio.',
                idea: 'A solid pairs a shape with a material. Its position is [x, y, z], with y pointing up. The studio supplies the floor at y = 0, the walls and the lights. A sphere of radius 1 rests on the floor when its center is at y = 1.',
                experiment: 'Open the scene and drag to orbit. In scene.js, change the position to [0, 1.2, 0] and save. Look at the gap between the sphere and its shadow. What radius would close it?',
            },
            {
                name: 'twoFinishes', title: 'Reuse a shape',
                summary: 'Give one sphere two different finishes and positions.',
                idea: 'The sphere describes geometry. Each call to solid gives that geometry a name, a position and a material. The green pigment colors the body of the sphere while the coating reflects the studio lights. The gold colors the reflections themselves.',
                experiment: 'Swap the two material lines. Watch which highlights move with the material and which depend on the position of the lamps. Then change the shared radius to 0.8 and lower both centers to match.',
            },
            {
                name: 'firstKnob', title: 'Add a control',
                summary: 'Use one slider for both the radius and the height.',
                idea: 'A knob has a name for saved values and a label for the Scene tab. Feed the same knob into several places to keep them synchronized. The gold sphere uses it for both radius and y, so the bottom stays at zero.',
                experiment: 'Drag Gold radius. Then replace the gold sphere’s y coordinate with 0.65 while leaving the radius linked. Predict where the ball will float or sink before moving the slider again.',
            },
            {
                name: 'sphereCollection', title: 'Make a collection',
                summary: 'Turn a list of radii into a centered row of beads.',
                idea: 'JavaScript builds the object list when the scene loads. A knob can resize a bead while the scene runs. To change how many beads exist, edit the list. The loop gives each bead a unique name and uses its radius to place it on the floor.',
                experiment: 'Remove the first and last radii and save. Why is the shorter row still centered? Change i % 2 === 0 to i % 2 === 1 to swap the finishes.',
            },
        ],
    },
    {
        id: 'geometry', title: 'Working with geometry',
        lessons: [
            {
                name: 'basicShapes', title: 'Measure four shapes',
                summary: 'Put a sphere, box, cylinder and torus on the same floor.',
                idea: 'Measure from the center down to the lowest point. For the box, use its second half-size. For the cylinder, use halfHeight. Rounding the rim keeps the bottom in place. This torus stands upright, so its reach is the ring radius plus the tube radius.',
                experiment: 'Make the cylinder exactly 2 units tall. Set halfHeight and its center height to 1. Try rounding the rim. Then make the torus tube thicker while keeping its outside diameter fixed.',
            },
            {
                name: 'hingedBook', title: 'Hinge a book cover',
                summary: 'Move the cover and its brass seal around a shared pivot.',
                idea: 'Group the board and seal so they turn together. The board extends 0.85 units to either side of its center. Placing that center at z = 0.85 puts its rear edge on the x axis. Rotate the group there, then translate the hinge to the spine.',
                experiment: 'Set Opening angle to zero, then open the book. Find the last line of the objects list and swap rotate and translate. Watch the back edge swing away from the spine. Restore the original order to keep the hinge on the spine.',
            },
            {
                name: 'booleanForms', title: 'Combine volumes',
                summary: 'Read union, intersection and subtraction from left to right.',
                idea: 'Start with an offset ball and a box. Union keeps points in either shape. Intersection keeps only the common volume. Subtraction cuts the ball out of the box. Each result is one new shape that takes one finish.',
                experiment: 'Orbit until you can see into the scoop. In the last sample, reverse the operands to ball.subtract(block) and set its center height to 0.86. Which part of the ball remains?',
            },
            {
                name: 'softEdges', title: 'Soften a joint',
                summary: 'Compare a sharp block, rounded edges and a blended neck.',
                idea: 'The round method offsets the block outward, so the middle block needs a little extra height above the floor. The blend option works at the junction of two shapes. On the right it softens the shoulder where the neck meets the body.',
                experiment: 'Set Join width to its minimum and compare the two right-hand pieces. Increase it slowly. Follow the reflection across the shoulder while the bottom corners stay the same.',
            },
            {
                name: 'flutedVase', title: 'Make a fluted vase',
                summary: 'Build a foot, join the neck, cut grooves and hollow the body.',
                idea: 'The box trims the ball to a flat base. The neck overlaps the body so they can blend into one form. Fluting measures distance along y, cutting rings around the outside. Subtracting the cavity last leaves its walls smooth.',
                experiment: 'Start with Groove depth at zero. Bring back the ridges, then double the spacing to 0.2 in the source. Look down the neck to check the smooth interior. Keep this shape for lessons 14 and 23.',
            },
        ],
    },
    {
        id: 'materials', title: 'Working with materials',
        lessons: [
            {
                name: 'paintFinish', title: 'Paint a pebble',
                summary: 'Separate the pigment from the sheen of a coating.',
                idea: 'Both pebbles read the same pigment. The left one is matte. On the right, gloss controls how strongly the coating reflects, and roughness spreads that reflection over a larger area.',
                experiment: 'Change Pigment and watch both pebbles. Hold Roughness near 0.1 and vary Gloss. Then hold Gloss near 0.2 and increase Roughness. Compare the width of the bright spot.',
            },
            {
                name: 'metalRings', title: 'Color a reflection',
                summary: 'Compare copper, silver and gold under the same lights.',
                idea: 'A polished metal shows a reflected view of its surroundings. The specular value controls how much red, green and blue light returns. Named metals give you useful starting colors. The loops reveal the studio from many angles at once.',
                experiment: 'Raise Metal roughness until the reflected lamps lose their outlines. Restore a low roughness and replace metals.silver with metals.chrome. Compare the brightness of the center ring.',
            },
            {
                name: 'tintedGlass', title: 'See through glass',
                summary: 'Make three marbles from the same piece of sea glass.',
                idea: 'The index of refraction controls how light bends at a boundary. Inside the glass, absorption depends on distance traveled. Tint gives the fraction of each color left after traveling the specified depth. A longer path through the larger sphere deepens its color.',
                experiment: 'Move Index of refraction toward 1 and watch the distortion fade. Then shorten Tint depth. The same amount of absorption now happens in less distance, so the glass gets darker.',
            },
            {
                name: 'naturalMaterials', title: 'Cut wood and stone',
                summary: 'Turn a block to see its grain follow the local axes.',
                idea: 'Walnut and marble evaluate a pattern throughout a volume. Both walnut blocks use exactly the same finish. Rotating the middle solid turns its local x axis upward, carrying the grain with it. Scale sets the size of features within the pattern.',
                experiment: 'Change Pattern size without changing the blocks. Find the same grain line on the two wooden faces. Orbit to follow it around a corner, then substitute maple for walnut in the import and the recipe.',
            },
            {
                name: 'vaseGlazes', title: 'Reuse a glaze',
                summary: 'Give the vase from lesson 09 two colors with the same polish.',
                idea: 'Use material() to set the pigment, gloss and roughness. The call glaze.with() returns another finish with just the diffuse color changed. The original glaze stays blue-green. Both objects use the same vase shape.',
                experiment: 'Change roughness from 0.14 to 0.35 in glaze. Compare the highlights on both vases. Now add roughness: 0.05 inside the coral override. Which vase keeps the softer reflection?',
            },
        ],
    },
    {
        id: 'lighting', title: 'Building a world',
        lessons: [
            {
                name: 'chooseEnvironment', title: 'Choose an environment',
                summary: 'Move a brass ring and a green sphere from the studio to a window.',
                idea: 'An environment preset can supply a backdrop, lamps and a sky in one call. The familiar studio() gives you a seamless floor. windowRoom({table}) takes a material for the tabletop and lights it from the side. backlitTable() puts a bright panel behind the subject.',
                experiment: 'In Scene, dim Window and Cool fill in turn. In scene.js, replace windowRoom({table}) with studio(), then backlitTable(). Follow the reflections in the brass ring. Keep the objects and camera fixed for the next four lessons.',
            },
            {
                name: 'skyLight', title: 'Light with the sky',
                summary: 'Remove the room and light the same two objects with a gradient.',
                idea: 'When a ray escapes, the sky supplies its color. The ring reflects different parts of that sky around its curve. The same gradient supplies soft illumination to the sphere. There is no ground yet, so the objects float.',
                experiment: 'In the Scene tab, lower Sky Intensity to zero. Restore it, then replace the gradient with the solid sky in the comment. Which parts of the ring lose contrast?',
            },
            {
                name: 'groundPlane', title: 'Add a ground plane',
                summary: 'Give the ring and sphere a place to rest.',
                idea: 'Use trace.halfSpace() for an infinite floor. Put it in environment and keep the ring and sphere in objects. The floor receives shadows and reflects light back onto both objects. Its upward normal sets the direction it faces.',
                experiment: 'Change the floor color to [0.6, 0.035, 0.02]. Look at the lower half of the brass ring. Which colors in the image changed even though you only repainted the floor?',
            },
            {
                name: 'lightShapes', title: 'Shape the light',
                summary: 'Read the size and shape of a light in its reflection.',
                idea: 'A sphere acts like a round lamp. Two perpendicular vectors set the size and orientation of a rectangular panel. Power controls brightness per unit area. Doubling the sphere radius gives four times the area. Divide power by radius squared to soften the shadows while keeping total output fixed.',
                experiment: 'Turn Panel power down to zero. Compare Sphere radius at 0.4 and 1.2 by watching the edges of the shadows. Restore the panel and locate its rectangular reflection in the ring.',
            },
            {
                name: 'buildStudio', title: 'Build a photographic studio',
                summary: 'Balance a key, a fill and a rim against a curved backdrop.',
                idea: 'The cove bends upward behind the objects to remove the horizon. The warm key defines the form. The wide fill reveals detail in shadow. The cool rim behind the objects draws a bright contour. These are the same roles played by the lights in studio().',
                experiment: 'Start with Fill and Rim at zero. Bring back Fill until you can read the dark side of the jade, then raise Rim until its edge separates from the wall. Try the same lighting on your vase from lesson 09.',
            },
            {
                name: 'fogBeam', title: 'A beam in fog', optional: true,
                summary: 'Make the path of light visible as it passes through a window.',
                idea: 'Cut an opening in a wall and place a spherical light outside. The ambient field fills the air with fog. Mean free path is the average distance light travels between scattering events. Some of that light scatters toward the camera, revealing the beam.',
                experiment: 'Raise Mean free path from 12 to 80 to thin the fog. Compare the beam in the air with the patch of light on the floor. Give the image time to settle after each change.',
            },
        ],
    },
    {
        id: 'photography', title: 'Taking a photograph',
        lessons: [
            {
                name: 'cameraFrame', title: 'Frame the shot', showSettings: true,
                summary: 'Separate the effect of moving the camera from changing its field of view.',
                idea: 'In settings.js, orbitView aims at the center bead from 8 units away. Elevation sets how far above the bead the camera sits, in degrees. FOV is the horizontal angle in degrees.',
                experiment: 'In Camera, widen FOV from 34 to 50. Then in settings.js, change distance to 5.5 and fov to 50. Compare the sizes of the front and back beads with the original view.',
            },
            {
                name: 'lensFocus', title: 'Choose what stays sharp', showSettings: true,
                summary: 'Keep the framing and open the aperture.',
                idea: 'Aperture is the radius of the lens opening. At zero, every distance stays sharp. A wider opening blurs points away from the focus plane. The Camera panel calls its distance Focus Distance. In settings.js the same control is named focusDistance.',
                experiment: 'Double-click the front bead and then the back one. Each double-click also moves the orbit pivot. Switch on Focus Peaking to see sharp areas in cyan. Turn it off and reduce Aperture to zero to recover the previous lesson’s pinhole view.',
            },
            {
                name: 'finalRender', title: 'Save the setup and the image', showSettings: true,
                summary: 'Keep a camera and control setup you can return to, then export a PNG.',
                idea: 'In Scene, Download Settings saves the camera and controls as settingsNew.js. To restore them, use that file as src/settings.js in your own scene. When running locally, Save to Scene writes settings.js directly. Saved knob values in values take priority over the defaults in scene.js. Save Image (X) exports only the picture.',
                experiment: 'In Render, compare Max Bounces at 1 and 12. A path needs several bounces to see through glass. Leave it at 12, choose a resolution and start a render. Compare the grain at 16 and 64 samples per pixel. Try Denoise if available. Press X and download the settings too.',
            },
        ],
    },
    {
        id: 'still-life', title: 'Putting it together',
        lessons: [
            {
                name: 'vaseStillLife', title: 'Photograph your vase',
                summary: 'Compose a still life with the fluted vase, a brass ring and amber glass.',
                idea: 'Start with the vase from lesson 09 and its glaze from lesson 14. Move it left and back to leave room for the glass. Lay the torus flat with rotateX(90). Its center sits one tube radius above the walnut. The window draws a highlight across all three materials.',
                experiment: 'In a copy of lesson 14, keep one vase. Copy the preset imports from this scene and switch to windowRoom() with a walnut table. Add the ring and marble from this scene one at a time. Move the window by changing windowZ in the source. Choose a focus point, save your settings and export a PNG.',
            },
        ],
    },
];
