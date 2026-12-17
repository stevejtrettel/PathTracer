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
                idea: 'The sphere describes geometry. Each call to solid gives that geometry a name, a position and a material. The jade finish scatters green light and reflects the studio lights. The gold colors the reflections themselves.',
                experiment: 'Swap the two material lines. Watch which highlights move with the material and which depend on the position of the lamps. Then change the shared radius to 0.8 and lower both centers to match.',
            },
            {
                name: 'firstKnob', title: 'Add a control',
                summary: 'Use one slider for both the radius and the height.',
                idea: 'A knob has a name for the shader and a label for the Scene tab. Feed the same knob into several places to keep them synchronized. The gold sphere uses it for both radius and y, so the bottom stays at zero.',
                experiment: 'Drag Gold radius. Then replace the y coordinate with 0.65 while leaving the radius linked. Predict where the ball will float or sink before moving the slider again.',
            },
            {
                name: 'sphereCollection', title: 'Make a collection',
                summary: 'Turn seven numbers into a row of alternating beads.',
                idea: 'JavaScript builds the object list when the scene loads. A loop can make any number of solids, provided each has a unique name. Subtracting 3 centers the seven positions around x = 0. The remainder after division by 2 selects a finish.',
                experiment: 'Reverse which beads are gold by changing the comparison from 0 to 1. Then vary the radii. Keep the sum of each neighboring pair below the spacing of 0.85 to leave a gap.',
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
                name: 'localTransforms', title: 'Move the pivot',
                summary: 'Scale, shift and rotate a stack of porcelain tiles.',
                idea: 'Shape methods run in the order you write them. Each tile gets narrower in x and z, slides sideways, then revolves around the local y axis. The final at position sets its height in the stack. Rotation angles here are in degrees.',
                experiment: 'Swap translate and rotate. The tiles still turn, but now their centers sit directly above one another. Try a turn of 9 degrees per tile instead of 18.',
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
                experiment: 'Start with Groove depth at zero. Bring back the ridges, then double the spacing to 0.2 in the source. Look down the neck to see where the inner and outer cuts meet.',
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
                name: 'grainDetail', title: 'Catch the grain',
                summary: 'Watch the highlight break into streaks on the right board.',
                idea: 'Both boards use the same cut. The right preset also darkens and roughens pores. Bump mapping tilts the local direction used for reflection. The board keeps its flat face and straight silhouette.',
                experiment: 'Set Bump depth to zero. The right board still has roughness variation. Increase depth and watch the reflected light. To remove the whole pore treatment, omit bump from the recipe as on the left.',
            },
        ],
    },
    {
        id: 'lighting', title: 'Building a world',
        lessons: [
            {
                name: 'skyLight', title: 'Light with the sky',
                summary: 'Remove the studio and let a gradient illuminate two objects.',
                idea: 'When a ray escapes, the sky supplies its color. The ring reflects different parts of that sky around its curve. The same gradient supplies soft illumination to the sphere. There is no ground yet, so the objects float.',
                experiment: 'In the Scene tab, lower Sky Intensity to zero. Restore it, then replace the gradient with the solid sky in the comment. Which parts of the ring lose contrast?',
            },
            {
                name: 'groundPlane', title: 'Add a ground plane',
                summary: 'Give the ring and sphere a place to rest.',
                idea: 'The tracer finds the floor first, then marches the ring and sphere up to that distance. The floor receives shadows and reflects light back onto both objects. Its upward normal sets the direction it faces.',
                experiment: 'Change the floor color to [0.6, 0.035, 0.02]. Look at the lower half of the brass ring. Which colors in the image changed even though you only repainted the floor?',
            },
            {
                name: 'lightShapes', title: 'Shape the light',
                summary: 'Read the size and shape of a light in its reflection.',
                idea: 'A sphere acts like a round lamp. Two perpendicular vectors set the size and orientation of a rectangular panel. Larger sources tend to soften shadow boundaries. Here power sets the brightness per emitting area, so enlarging the sphere also brightens the scene.',
                experiment: 'Turn Panel power down to zero. Compare Sphere radius at 0.4 and 1.2 by watching the edges of the shadows. Restore the panel and locate its rectangular reflection in the ring.',
            },
            {
                name: 'buildStudio', title: 'Build a photographic studio',
                summary: 'Balance a key, a fill and a rim against a curved backdrop.',
                idea: 'The cove bends upward behind the objects to remove the horizon. The warm key defines the form. The wide fill reveals detail in shadow. The cool rim behind the objects draws a bright contour. These are the same roles played by the lights in studio().',
                experiment: 'Start with Fill and Rim at zero. Bring back Fill until you can read the dark side of the jade, then raise Rim until its edge separates from the wall. Try the same lighting on your vase from lesson 09.',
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
                experiment: 'Double-click the front bead and then the back one. Switch on Focus Peaking to see sharp areas in cyan. Turn it off and reduce Aperture to zero to recover the previous lesson’s pinhole view.',
            },
            {
                name: 'finalRender', title: 'Finish a render',
                summary: 'Give glass enough bounces, let noise settle and save a PNG.',
                idea: 'Max Bounces limits how far each light path can travel. Samples per pixel (spp) count how many paths contribute to each pixel. More samples reduce noise. Exposure changes the displayed brightness without restarting the render.',
                experiment: 'Compare Max Bounces at 1 and 12 in Render. At 12, choose a resolution and start the render. Watch the image at 16 and 64 spp. Try Denoise if WebGPU is available, compare with the raw render, then press X or click Save to export the displayed image.',
            },
        ],
    },
    {
        id: 'still-life', title: 'Putting it together',
        lessons: [
            {
                name: 'windowStillLife', title: 'Still life by a window',
                summary: 'Speckled stoneware, maple chopsticks, brass and glass on walnut.',
                idea: 'A box cuts a slice from a sphere to give the bowl a level foot and rim. Subtracting a second sphere just above the first leaves a thin lip and a thicker base. Each chopstick is a tapered cone tilted just enough for both ends to touch the table.',
                experiment: 'Start with the table and bowl. Add the brass band, glass marble and chopsticks one at a time. Move the window with windowZ and watch its reflection travel across the glaze, brass and glass. Choose a focus point and save your photograph with X.',
            },
        ],
    },
];
