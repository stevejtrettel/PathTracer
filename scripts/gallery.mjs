import {existsSync, readFileSync} from 'node:fs';
import path from 'node:path';
import {sceneFiles} from './sceneFiles.mjs';
import {root, listScenes, sceneSource} from './scenes.mjs';
import {chapters} from './getting-started.mjs';
import {archiveScenes} from './gallery-predecessors.mjs';

const categories = [
    {
        id: 'getting-started', label: 'Getting Started', cover: 'vaseStillLife',
        title: 'From a sphere to a still life',
        summary: 'Build, glaze and photograph a fluted vase in ' + chapters.flatMap(c => c.lessons).filter(l => !l.optional).length + ' JavaScript lessons.',
    },
    {
        id: 'shapes', label: 'Shapes', cover: 'elementaryShapes',
        title: 'Shape workshop', summary: 'Explore primitives, combine solids and turn a flat profile into a wooden bowl.',
        groups: [
            {id: 'primitives', title: 'Solids and surfaces', entries: [
                ['elementaryShapes', 'Elementary shapes', 'Back row from left to right, box, boxFrame, triangle (prism), cone and doubleCone. Front row, ball, ellipsoid, torus, cylinder and capsule. Find each constructor under lib in the source.', 'reference'],
                ['sheet', 'A solid and a surface', 'Use the same ball with solid() on the left and surface() on the right. A solid encloses a medium. A surface only needs front and back finishes. Follow the red rod through both.'],
                ['polyhedronStudy', 'Polyhedra and a hypercube', 'Rotation turns the six polyhedra on the table. Use 4D spin to turn the hypercube before stereographic projection. Follow the red beads at its 16 vertices.'],
            ]},
            {id: 'construction', title: 'Constructive solid geometry', entries: [
                ['smoothBooleans', 'Smooth booleans', 'Union, intersection and difference, from left to right. Increase Blend width on the front row. The bridge fills in as the lens narrows and the scoop loses its sharp rim.'],
                ['shellsAndRounding', 'Shells and rounding', 'A solid box, a hollow shell and a rounded shell share the same outer dimensions. Increase Wall thickness and watch the openings shrink while the outsides stay fixed.'],
                ['mugStages', 'A mug in four stages', 'A cylinder gains rounded edges, an open rim and a handle made from half a torus. Change Wall thickness and compare the last two pieces. The celadon glaze catches the light where the handle blends into the cup.', 'wide'],
            ]},
            {id: 'profiles', title: 'Profiles', entries: [
                ['planeProfiles', 'Plane profiles', 'A circle, rectangle and triangle sit behind a regular polygon, a segment and an arc. Change the polygon’s side count or thicken the two open curves.'],
                ['twistedExtrusions', 'Twisted extrusions', 'Each column has the same clover cross-section. The first rises straight up and the second turns 60°. Move Twist through zero to reverse the third spiral.'],
                ['profileRevolutions', 'Revolutions', 'Look into the ends of the hollow hexagon. The left tube turns 90° and the middle one starts at 180°. Increase Sweep to 360° to close it into a ring.'],
                ['bowlStages', 'A turned oak bowl', 'The arc and foot form a single profile before the wood turns. Change Foot radius to see the same base in the drawing, the partial turn and the finished bowl. Set Sweep to 360° to complete the third piece.', 'wide'],
            ]},
            {id: 'repetition', title: 'Repetition and assemblies', entries: [
                ['mirrorDomains', 'Mirror a shape', 'Place one tilted capsule in the positive quadrant before mirroring it across x and z. Change either offset to move all four copies. Try mirroring x alone in the source.'],
                ['gridDomains', 'Repeat a tile', 'The limit [2, 0, 1] adds two tiles on each side along x and one on each side along z. Change Cell width to adjust the spacing. Try [2, 0, 0] for a single row.'],
                ['radialDomains', 'Repeat around an axis', 'Move one ellipsoid away from the y axis before calling .radial(count). Ring radius sets the offset and Sectors sets the number of petals.'],
                ['groupAssembly', 'Groups and assemblies', 'Group the glazed base and brass ball once, then reuse the pair. Set Right piece size to 1 to match the center. Both parts scale around the point where the base meets the table.'],
                ['lanternStages', 'A pierced brass lantern', 'One petal spins into a flower. Three flowers stack into a column, and eight columns wrap around the tube. Subtract the whole pattern to pierce the brass. Change Petals and follow the same flower from the first cut to the glowing lantern.', 'wide'],
            ]},
            {id: 'modifiers', title: 'Surface modifiers', entries: [
                ['workedCopper', 'Worked copper', 'Smooth, hammered and fluted copper. Watch the highlights as you reduce Cut depth to zero. The insides stay smooth.'],
                ['engravedMedals', 'Engraving', 'The left medal shows y = x² and both coordinate axes. The right traces y² = x³ − x + b. Raise Constant b toward 0.385 and watch the oval meet the open branch.'],
                ['sandstoneWear', 'Sandstone erosion', 'The largest pits break through the middle jar. Change Pit size to open or close the holes. On the right, lower Layer strength to turn horizontal bands into even wear.'],
                ['porcelainFracture', 'Porcelain fractures', 'The same seams run shallow, deep and all the way through. Increase Gap width and watch the edges of the bottom two discs.'],
                ['kintsugi', 'Kintsugi', 'Intact, broken and repaired. The same fracture pattern cuts the middle bowl and places gold in the gaps on the right. Change Fracture seed and follow one seam from the rim down into the bowl.', 'wide'],
            ]},
            {id: 'custom-shapes', title: 'Custom shapes', entries: [
                ['fromEquation', 'From an equation', 'Give variety() the left side of an equation and set the right side with Level. Lower Level through 1 to separate the lobes. Try replacing the expression with x^2 + y^2 + z^2 for a sphere.'],
                ['customLink', 'From a distance function', 'Open link.glsl under View source. The generator turns linkDistance into link() and the arguments after p into named options. Set Half span to zero to turn the link into a circular ring.'],
            ]},
        ],
    },
    {
        id: 'materials', label: 'Materials', cover: 'materialPortrait',
        title: 'Materials', summary: 'Write a material, combine finishes and explore how glass bends light.',
        groups: [
            {id: 'basic', title: 'Basic materials',
                intro: 'Start with a preset. Each example shows which properties to give it and what to look for in the render.',
                entries: [
                    ['mattePigments', 'Matte pigments', 'Set the diffuse color of each wall with matte(). Change one pigment and watch the color it casts onto the white sphere.'],
                    ['metalCatalogue', 'Eight metals', 'Back row from left to right, silver, aluminum, iron and chrome. Front row, gold, copper, brass and bronze. Use metal({specular: metals.copper}) for the second band in front.', 'reference'],
                    ['glassFinishes', 'Glass finishes', 'Start with glass({ior}). Add tint and depth to make colored glass, then add roughness to frost it. Each .with() call leaves the previous finish available for comparison.'],
                    ['scatteringStudy', 'Subsurface scattering', 'Use subsurface() for wax. Increase meanFreePath to let light travel farther between scattering events. Compare how clearly the flutes stand out on the three pieces.'],
                    ['emissionStudy', 'Light and glow', 'Use light({emit}) for the left ring and glow for emission inside the right one. Increase Ring tube radius to see how a longer path through the glowing material changes the brightness.'],
                ],
            },
            {id: 'procedural', title: 'Procedural materials',
                intro: 'Choose a preset for wood, stone, ceramic or a gem. Adjust the scale and orientation of the pattern to fit the object.',
                entries: [
                    ['turnedTimbers', 'Four timbers', 'Oak and burl are in the back row, walnut and maple in front. Use walnut({scale, roughness}) for the dark bowl at lower left. Swap walnut for any of the other three presets.', 'reference'],
                    ['buildingStones', 'Building stones', 'From left to right, marble, concrete, granite and slate. Use granite({scale}) for the speckled block. Pattern scale adjusts the size of the features in all four stones.', 'reference'],
                    ['ceramicPair', 'Ceramic glazes', 'Use celadon({crackle}) for fine cracks in a glaze and stoneware({iron}) for dark inclusions in clay. The same vase takes either finish.'],
                    ['gemPair', 'Agate and lapis', 'Make the stone material an argument of jewel(). Pass in agate({bands}) or lapis({flecks}) to change the stone while keeping its gold setting.'],
                    ['grainCut', 'Through the grain', 'Pass q.yxz as the pattern point to turn the trunk upright. The scoops and the top sample the same walnut. Follow a growth ring across the rim as you change Scoop radius.'],
                    ['marbleScale', 'Scale of the veins', 'Use scale to change the spacing of the marble pattern and width to broaden the veins within it. Match Center scale to either neighbor, then vary Vein width.'],
                    ['walnutLayers', 'One grain, three finishes', 'Start with the color of walnut. Add textured: true to vary the polish with the grain, then supply bump to give the reflection fine ridges.'],
                    ['materialPortrait', 'Twelve trefoils', 'Top row, walnut, maple, oak and burl. Middle row, marble, concrete, granite and slate. Bottom row, agate, lapis, celadon and stoneware. Each preset accepts the same scale control.', 'reference'],
                ],
            },
            {id: 'properties', title: 'Material properties',
                intro: 'Use .with() to change one property at a time. Compare the shape, brightness and texture of the reflections.',
                entries: [
                    ['roughness', 'Roughness', 'Start with copper and change only roughness. Raise Center roughness to spread the image of the window across a larger area.'],
                    ['slateRelief', 'Bump depth', 'Use stone.with({bump: null}) on the left to isolate the effect of bump mapping. Vary Bump depth on the right and watch the reflection bend while the outline stays straight.'],
                    ['marbleFinishes', 'One marble, three finishes', 'Make two edits to the same polished stone. Raise roughness for the frosted center piece. On the right, add transmission and scattering so light reaches the thin edge from behind.'],
                ],
            },
            {id: 'custom-materials', title: 'Custom materials',
                intro: 'Start with a JavaScript function that makes a finish for each bowl. Then compute color at each point on a surface and turn a speckled glaze into a reusable preset.',
                entries: [
                    ['enamelColors', 'Write a material function', 'Turn the color into an argument of enamel(color). Each bowl calls the function with a different RGB triple. Edit roughness once inside the function to soften all three reflections.'],
                    ['colorGradient', 'Color by position', 'Replace the RGB triple with a GLSL expression. The local coordinate q.x runs along the capsule. Map a sine wave to the range from zero to one and use mix() to blend blue and green. Raise Frequency to see the wave repeat.'],
                    ['speckledGlaze', 'Speckled glaze', 'Use worley() to find the distance to the nearest random point. The glaze is dark near that point and ivory farther away. Lower the frequency from 10.0 to 6.0 for larger speckles.'],
                    ['glazeRecipe', 'Make a reusable preset', 'Open speckle.glsl to see where frequency and base color became arguments. In scene.js, recipe() gives them defaults. The left bowl uses glaze(). The right overrides both values.'],
                ],
            },
            {id: 'fields', title: 'Mathematical patterns',
                intro: 'Read the same saddle three ways. Map height to color, draw a grid in the horizontal plane or trace curves of equal height. On the sphere, use the result of an iteration to choose a glaze.',
                entries: [
                    ['heightColors', 'Color by height', 'Pass q.y to colorRamp(). Set min and max to the lowest and highest points of the clipped saddle. Replace q.y with another scalar expression and adjust the range to match.'],
                    ['coordinateGrid', 'Coordinate grid', 'Divide q.xz by Cell size and pass the pair to grid() to draw lines at integer coordinates. To fill alternate squares, import checker instead and use checker(uv).'],
                    ['contourLines', 'Height contours', 'Use isolines() to mark every 0.15 units of height and isoline() to pick out one level in orange. Move Height through zero to see the contours meet and separate.'],
                    ['newtonBasins', 'Newton basins', 'Turn off Shade by step count to see one pigment for each root of z³ − 1. Turn it back on to see how many steps Newton’s method takes near the boundaries.'],
                ],
            },
            {id: 'composition', title: 'Combining materials',
                intro: 'Choose a finish with a condition, assign materials to named regions, or coat a surface while keeping its interior.',
                entries: [
                    ['coloredPencils', 'Select a finish', 'Start with lacquer. The first .where() exposes maple beneath the paint. The second selects pigment at the core. The last matching condition wins, so the pigment replaces the wood there.'],
                    ['bottleLiquid', 'Assign materials by region', 'The empty bottle uses one material. The filledBottle() shape defines two regions that share a wall. Pass materials with keys glass and liquid to give each region its own finish.'],
                    ['porcelainTeacup', 'Coat a surface', 'Combine gold.surface with porcelain.medium to make a coating. Apply it at the lip with .where(). The right cup has a gold rim and the same scattering interior as the center cup.'],
                ],
            },
            {id: 'optics', title: 'Optics',
                intro: 'Start with glass. Set how sharply it bends light and how much color survives a trip through it. Then let the index depend on wavelength or position.',
                entries: [
                    ['refractiveIndex', 'Refractive index', 'Set ior in glass() to control how rays bend at the boundary. The three indices start at 1.08, 1.33 and 1.8. Lower Center index to 1, then raise it until the gold stripe flips.'],
                    ['absorptionSteps', 'Absorption and thickness', 'Set tint to the color remaining after light travels the distance given by depth. All four blocks use the same filter. Increase Tint depth to weaken absorption in each one.'],
                    ['prismSpectrum', 'Split white light', 'The screen has one white slit. Look above the prism to see it directly. Set Dispersion to zero to bring the colors back together. Open settings.js to see how the scene starts with dispersion enabled.'],
                    ['indexCubes', 'A black hole index in a cube', 'The left cube has a constant index of 1.5. On the right, gradedIndex() uses the distance from the center to calculate the index at each point. Set Mass to zero, then raise it and follow the gold stripe around the shadow.'],
                ],
            },
        ],
    },
    {
        id: 'math', label: 'Math', cover: 'barthCloseup',
        title: 'Mathematical objects', summary: 'Trace the 27 lines on a cubic, turn the pages of a trefoil and explore hyperbolic space.',
        groups: [
            {id: 'algebraic-surfaces', title: 'Algebraic surfaces',
                intro: 'From the 27 lines on a cubic to the folds of a degree-twelve surface. Follow the portraits into three studies of singularities in enamel, crystal and translucent pink.',
                series: [
                    {title: 'Classical portraits', entries: [
                        ['clebschLines', 'Clebsch cubic', 'All 27 lines on this cubic are real. Set Inlay width to zero, then bring the gold back and follow a straight line across the curved porcelain.'],
                        ['clebschPortrait', 'Clebsch and its Hessian', 'The ivory sheet is the Clebsch cubic. Its Hessian quartic passes through the folds in blue glass. Turn the sculpture to see the glass cones meet at their tips.'],
                        ['cayleyNodes', 'Cayley cubic', 'Four gold beads mark the vertices of a tetrahedron. Reduce Gold radius to see where the lapis sheets meet.'],
                        ['romanJade', 'Steiner’s Roman surface', 'Turn the glass sphere to see how four rounded lobes fit between three perpendicular gold lines. The lobes meet at the center.'],
                        ['kummerNodes', 'Kummer quartic', 'Sixteen champagne pearls mark the nodes of the deep teal quartic. Turn the surface to find the hidden pearls, then shrink them away.'],
                        ['porcelainQuartic', 'Goursat quartic', 'Eight rounded lobes share one porcelain glaze. Increase Piercing to open a window on each of the six sides.'],
                        ['togliattiWood', 'Togliatti quintic · Dervish', 'Small pewter spheres mark the 31 nodes of the Dervish form. Shrink Node radius to see where the tips of the solid walnut carving meet.'],
                        ['barthCloseup', 'Barth sextic', 'Walnut spheres mark the 50 finite nodes of the sextic. Five frame the opening in the lapis. Set Node radius to zero to see where the tips meet.'],
                        ['labsSeptic', 'Labs septic', 'Gold follows seven mirror planes and the cut rims of the celadon. Increase Surface scale to see the flared openings spread into broad petals.'],
                        ['octicCrystal', 'Endrass octic', 'Turquoise, mint and violet meet around the central opening. Lower Glaze saturation to see the folds in a single color.'],
                        ['barthDecic', 'Barth decic', 'Gold caps the red tips where they reach a sphere. Reduce Window radius to follow the cut toward the center.'],
                        ['sartiDodecic', 'Inside the Sarti dodecic', 'Look between the folds of marble to find another layer beyond. Reduce Outer radius to cut away the most distant sheets.'],
                    ]},
                    {title: 'Discriminants in enamel', entries: [
                        ['cuspidalEdge', 'Cuspidal edge', 'Two folds of enamel meet along a sharp ridge. Move Section z to slide the tip of the gold cusp along the ridge.'],
                        ['swallowtail', 'Swallowtail', 'The gold band follows a plane section. Turn on Section only and move Section z through zero to watch the curve change.'],
                        ['ellipticUmbilic', 'Elliptic umbilic', 'Follow the three cusps around the gold triangle. As Section z approaches zero, the three tips draw together at a single point.'],
                        ['hyperbolicUmbilic', 'Hyperbolic umbilic', 'One gold curve bends smoothly and the other comes to a cusp. Turn on Section only to see both branches against the dark background.'],
                    ]},
                    {title: 'The A, D and E families', entries: [
                        ['adeA', 'A singularities in jade', 'From left to right, A₁, A₂ and a split A₃. Move Level through zero to open the neck between the two cones on the left.'],
                        ['adeD', 'D singularities in vermilion', 'The first two spheres hold the two real forms of D₄. The third holds D₅. Turn on Links only to compare the gold curves where the surfaces meet their spheres.'],
                        ['adeE', 'E singularities in cobalt', 'E₆, E₇ and E₈ share the same blue glaze. Follow the pale throat of E₇ to the point where it meets the broad sheet below.'],
                    ]},
                    {title: 'Singularities in pink', entries: [
                        ['whitneyUmbrella', 'Whitney umbrella', 'Two sheets cross along a line that narrows to a pinch point. Below the pinch, the line continues on its own as the handle.'],
                        ['doublePinch', 'Double pinch', 'Two sheets cross along the line between the two pinch points. Beyond either tip the line continues alone.'],
                        ['steinerRose', 'The double lines of Steiner’s surface', 'Three lines meet at the center. Follow each one through a pinch point on either side and out beyond the sheets.'],
                        ['cubicDiscriminant', 'Discriminant of a cubic', 'Each point on the pink sheet represents a cubic with a repeated root. Follow the curved ridge where all three roots coincide.'],
                        ['dingDong', 'Ding Dong', 'The rounded drop and the flared skirt meet at a single node. Lower the view until the gap beneath the rim comes into sight.'],
                        ['nodalFibers', 'A nodal fiber', 'Five real fibers of an elliptic fibration. Look through the two small ovals to find the node where the wider middle ribbon crosses itself.'],
                    ]},
                ],
                get entries(){ return this.series.flatMap(part => part.entries); },
            },
            {id: 'curvature', title: 'Curvature', entries: [
                ['normalSections', 'Normal sections', 'Turn the glass disk from 0° to 90°. At 45° the gilded section of the saddle becomes a straight line before bending the other way.'],
                ['asymptoticLines', 'Asymptotic lines', 'Each straight rod follows a direction of zero normal curvature on the hyperboloid. Hide the gold rulings, then the silver ones, to see how each family traces the same surface.'],
                ['curvatureGlaze', 'Gaussian curvature', 'Deep blue marks strongly negative curvature and warm colors mark positive curvature. Change Bulges and follow a dark contour of constant curvature around the handles.'],
                ['gaussMap', 'The Gauss map', 'Each point on the torus takes its color from the point on the sphere with the same outward normal. Tilt the grid and find the two copies of its north pole on the torus.'],
                ['cyclide', 'Dupin cyclide', 'The gold lines trace both families of principal circles. They cross at right angles. Reduce Focal distance to zero and follow the same grid around a torus.'],
                ['umbilicDetail', 'An umbilic', 'Gold lines follow one family of principal curves on an ellipsoid. Turn on Second family and look for the point where every normal section has the same curvature.'],
                ['parallelSurfaces', 'Parallel surfaces', 'Follow the gold edges as you raise Normal offset from 0.9 to 2.75. The red sheet first pinches at 1, then folds across itself. The ivory sheet follows at 2.'],
            ]},
            {id: 'minimal-surfaces', title: 'Minimal surfaces', intro: 'The last five photographs use Fourier approximations of triply periodic minimal surfaces, which repeat in three independent directions.', entries: [
                ['catenoidAndHelicoid', 'Catenoid and helicoid', 'A patch of the catenoid can bend into a helicoid without stretching. Change the rise per radian and compare the waist of the catenoid with the pitch of the helicoid.'],
                ['scherkPair', 'Scherk’s two minimal surfaces', 'The first surface repeats in two directions and the second in one. Shorten the period to fit more repetitions inside each ball.'],
                ['scherkSecond', 'Scherk’s singly periodic surface', 'The oval cut frames two openings. Follow the gold border to see how the four ends of the surface meet the cut.'],
                ['costa', 'Costa’s minimal surface', 'Follow the gold grid through the handle. The middle end flattens toward a plane while the upper and lower ends flare like catenoids. Adjust Middle disk radius to see the planar end extend beyond the other two.'],
                ['enneper', 'Enneper’s surface', 'The grid follows the two principal curvature directions. Its lines meet at right angles on the surface. Raise Cut radius past 3 and follow the grid through the first self-intersections.'],
                ['schwarzP', 'Inside Schwarz P', 'Six passages meet at each junction. Look through the nearest opening to find the same junction one period away.'],
                ['schwarzPCutaway', 'A diagonal section of Schwarz P', 'The marble block spans three periods. Move the cutting plane to see where neighboring passages join.'],
                ['schwarzD', 'Schwarz D', 'The walnut fills one of the two regions separated by the surface. Four branches meet at each junction, as in the bonds of a diamond crystal.'],
                ['gyroidLabyrinths', 'The two labyrinths of the gyroid', 'Copper and celadon trace two interlocking networks of opposite handedness. Lower the cut through the copper to expose the celadon.'],
                ['fischerKochS', 'Fischer–Koch S', 'A shallow cut through the porcelain exposes a repeating pattern of openings. Change the period length while keeping the cut fixed.'],
            ]},
            {id: 'knots', title: 'Knots, links and fibrations', entries: [
                ['trefoilGlass', 'A trefoil in emerald glass', 'Follow the single gold edge through three crossings. Set Glass index to 1, then raise it to see the far edge bend through the folds.'],
                ['solomonGlass', 'Solomon’s link', 'The silver and gold loops bound the same blue glass surface. Trace one loop through all four crossings and vary the thickness of the glass.'],
                ['milnorGlass', 'Inside the (3,4) torus knot', 'Focus on the gold strand between two openings in the glass. Zoom out to trace the full knot around this genus-three surface.'],
                ['hopfPorcelain', 'Hopf fibers over a loxodrome', 'A spiral crosses each meridian of the sphere at the same angle. Sixteen points along it lift to these linked porcelain circles. Reduce the radius to see how they thread through one another.'],
                ['hopfTangle', 'Inside the Hopf fibration', 'Fifteen points on a sphere lift to fifteen ceramic rings. Every pair links once. Reduce the radius and zoom out to follow a single ring through the tangle.'],
                ['openBookPage', 'A trefoil open book', 'Eighteen pages meet along the gold trefoil. Move Full page to extend a different leaf while the others stay short. The selection wraps after the last page.'],
                ['e7Book', 'The E₇ open book', 'Eight pages meet along a trefoil and a circle linked three times. Amber marks the trefoil and teal marks the circle. Set Full page to 1 to see a surface spanning both.'],
            ]},
            {id: 'hyperbolic-tilings', title: 'Hyperbolic plane',
                intro: 'In the disk, tiles grow smaller toward the rim. On the mosaic floor, the same geometry fills a strip and the tiles shrink toward both edges.',
                entries: [
                    ['walnutTiling', 'Pentagons in the Poincaré disk', 'Four pentagons meet at each vertex. The brass inlay follows hyperbolic geodesics across the carved walnut.'],
                    ['castGlass', 'A hyperbolic checkerboard', 'Six squares meet at a vertex, so the two glass colors alternate all the way around it. Try five squares and look for neighbors of the same color.'],
                    ['dualTiling', 'Dual tilings {7,3} and {3,7}', 'Seven gold wires radiate from the center of the green heptagon. Each crosses a white edge to reach the center of a neighboring tile.'],
                    ['weaveDomain', 'A fundamental triangle for the weave', 'The glass holds a reflection triangle and its mirror image. Turn off Reflect across curved side to isolate the piece of wire that generates the weave.'],
                    ['mosaicBands', 'Mosaic bands', 'Brass lines divide each band of the floor into smaller and smaller tiles. Turn off Triangular tiles to see the pentagons, then switch Pentagons off to try hexagons.'],
                    ['indigoCuff', 'Indigo Cuff', 'Sixteen enamel flowers encircle the middle of the bracelet. Rows of smaller hexagons crowd toward both gold rims.'],
                    ['azureWall', 'The upper half-plane', 'Glazed pentagons grow from a fine blue line at the foot of the wall. Follow a gold border toward the floor to see four tiles meet at each corner.'],
                    ['fareyArches', 'Farey arches', 'Each brass arch frames two smaller ones that meet on the slate. Lower Generations to see how the fans of arches form near the ends of the interval.'],
                    ['hyperboloidTiles', 'A hyperboloid in porcelain', 'Green and ivory triangles cover the upper sheet of a hyperboloid. Raise Waist scale to flatten the bowl and watch the triangles spread across the glaze.'],
                    ['lagoonGlass', 'Lagoon Glass', 'Eight petals fill each octagon of the stained glass. Three octagons meet at each amber roundel.'],
                    ['bronzeScreen', 'A bronze screen', 'Sunlight carries the sevenfold pattern of the bronze lattice onto slate. Move Hyperbolic translation to slide the pattern through its circular frame.'],
                    ['tilingLantern', 'Stereographic lantern', 'Three brass wires meet at each enamel bead. Light from the north pole projects their shadows onto the floor in a Poincaré disk. Lower Light height from 1 to see the outer tiles stretch.'],
                    ['modelShadows', 'Poincaré and Klein disks', 'Raise each lamp above the stone table. The amber disk grows as its bulb rises with the dome. Nearly vertical blue light through the open shade keeps the Klein disk almost the same size.', 'wide'],
                ]},
            {id: 'hyperbolic', title: 'Hyperbolic 3-space',
                intro: 'Four right-angled dodecahedra fit around a single edge. Step inside the honeycomb they form, then look up through its pentagonal faces.',
                entries: [
                    ['poincare', 'An ideal octahedron', 'Jade horoballs decorate the six ideal vertices. Move the octahedron through the ball and watch the gold tubes appear thinner near the boundary.'],
                    ['amberIcosahedron', 'Amber and gold', 'The gold edges of an ideal icosahedron curl around a sphere of amber glass. Turn off Dark slate to see how a pale surface changes the light inside the glass.'],
                    ['rightAngledDodecahedron', 'A right-angled dodecahedron', 'Adjacent faces meet at right angles in the Poincaré ball. Reduce the spherical cut to zero to restore the full dodecahedron.'],
                    ['screwPorcelain', 'A hyperbolic helicoid', 'A gold line follows each rim of the porcelain ribbon. Raise Twist to bring the red and ivory curls closer together.'],
                    ['glassOrbitPair', 'Loxodromic orbits in glass', 'Amber and turquoise beads spiral toward the same two points on the glass globe. Increase Turn per bead to wind the strands more tightly around each other.'],
                    ['horosphereLace', 'A lattice on a horosphere', 'Six gold wires meet at each jade bead. Follow one wire toward the point where the triangular mesh becomes too fine to see.'],
                    ['honeycombBall', 'Honeycomb Ball', 'Look through the central pentagon of a right-angled dodecahedral honeycomb. Each red edge joins two of the 860 ivory vertices. Choose another honeycomb to see a hexagon or a square at the center.'],
                    ['dodecahedralHoneycomb', 'Dodecahedral honeycomb {5,3,4}', 'Look through a pentagonal face from inside the Poincaré ball. Four dodecahedra meet along each edge.'],
                    ['cubicVertex', 'Cubic honeycomb {4,3,5}', 'Follow a copper edge between two porcelain vertices. Five cubes share that edge.'],
                    ['dualHoneycombs', 'Dual honeycombs {5,3,4} and {4,3,5}', 'The gold edges join the centers of neighboring porcelain dodecahedra. Each passes through the center of a shared pentagonal face. Thin the cubic edges to see the crossings.'],
                    ['dodecahedralSection', 'Dodecahedral Section', 'A wedge opens the central chamber of the {5,3,5} honeycomb. Follow the gold cut edges toward the teal rim, where the chambers grow smaller.'],
                    ['polarDisks', 'Polar disks of the {4,4,5} honeycomb', 'Five hyperbolic squares meet at each silver junction. Increase Sphere radius toward 1 to see rows of smaller disks appear around the cusps.'],
                    ['twinCities', 'Twin Cities', 'The {5,4,5} reflection group gives two families of planes. Look for squares in one family and pentagons in the other.'],
                    ['vaultCeramic', 'Honeycomb vault', 'Seen from above, the ivory vaults of the {4,4,5} honeycomb frame disks of smaller and smaller tiles.'],
                    ['pavilionBronze', 'Hexagonal pavilion', 'Follow the bronze rails around a roof to pick out the hexagons in the {3,6,4} honeycomb.'],
                    ['roseWindowPorcelain', 'Rose windows', 'Look straight down through the central opening to find a ring of smaller windows. Change the number of petals and follow the pattern into the next ring.'],
                ]},
            {id: 'limit-sets', title: 'Limit sets',
                intro: 'Start with seven intersecting mirrors, then eight tangent ones. Follow the spirals of Kleinian groups and the branching patterns of repeated inversions all the way to a wild trefoil.',
                entries: [
                    ['sevenMirrors', 'Seven spherical mirrors', 'Gold marks the circles where the glass spheres intersect. Adjacent outer mirrors meet at right angles. Each meets the central mirror at 36°.'],
                    ['sevenChamber', 'The fundamental domain', 'Start with the central ball and remove the interiors of the six outer balls. The six gold circles on the central mirror become the rims of the windows.'],
                    ['sevenLimit', 'The limit set', 'Repeated reflections produce finer copies of the openings. Lower Thickness to reveal smaller cavities. Turn on Spherical cut to explore a finite portion of the unbounded limit set.'],
                    ['tangentChamber', 'A fundamental domain for tangent mirrors', 'Six equal spheres surround a smaller one inside an enclosing sphere. Move Section through the concrete to see where the spherical walls touch.'],
                    ['glassOrbitDark', 'Iterated inversions in glass', 'Set Generations to zero to see the eight original mirrors. Raise it to add the reflected spheres. The glass deepens to blue where many shells overlap in the view.'],
                    ['tangentLimit', 'The limit set of the tangent mirrors', 'Follow the chains of spheres toward a point of tangency. Turn off Refine large spheres to see which chains shrink most slowly.'],
                    ['schottkySpiralDetail', 'Spirals of a cyclic Schottky group', 'Each step turns and shrinks the spheres toward one fixed point. The inverse sends them toward the other. Increase Word length to follow both spirals inward.'],
                    ['schottkyRankTwo', 'A rank-two Schottky group', 'One generator rotates and shrinks the spheres. The other pairs two disks. Set Disk pairings to zero, then raise it to see smaller spirals appear between the larger spheres.'],
                    ['kleinianDawn', 'Kleinian Dawn', 'Follow the teal curl into the smaller spirals along its edge. Gold marks points that pass close to the folding plane. Lower Iterations to see how the fine detail develops.'],
                    ['kleinianPorcelain', 'Kleinian Porcelain', 'Follow the slender bridge between the two largest ivory spheres. Tiny spirals curl away from it on both sides. Lower Iterations to see which curls disappear first.'],
                    ['kleinianJadePrint', 'Kleinian Jade', 'A reconstruction of an early print. The same jade glass forms the pale curls and the deep green pockets. Raise Pigment density to see how the color deepens where light travels farther through the glass.'],
                    ['tetrahedralInversions', 'Tetrahedral inversions', 'Four mirrors surround a smaller one at the center of a tetrahedron. Follow the copper branches through the triangular openings.'],
                    ['octahedralInversions', 'Octahedral inversions', 'Six mirrors sit at the vertices of an octahedron. Switch off Central inversion to see which branches depend on the seventh mirror. Those branches are gold.'],
                    ['icosahedralInversions', 'Icosahedral inversions', 'Look down a fivefold axis of the icosahedron. The blue branches pass through the central mirror, and the gold ones use only the twelve outer mirrors.'],
                    ['inversions24', 'Inversions from the 24-cell', 'Stereographic projection turns caps around the vertices of the 24-cell into spherical mirrors. The camera looks out from the central gap. Lower Inversions to three for a faster preview.'],
                    ['trefoilInversions', 'A trefoil necklace', 'Twenty-seven spheres follow a trefoil knot. At the first inversion, each sphere holds two blue images of its neighbors and gold images of the other twenty-four spheres.'],
                    ['trefoilLimit', 'A trefoil with 243 inversion spheres', 'Eight smaller mirrors form a ring at each of the 27 joins. Set Mirrors per join to zero to recover the original necklace.'],
                    ['trefoilLimitDetail', 'Between two rings of inversion spheres', 'Look between the two rings to find a smaller copy of the trefoil. Gold marks images of the small mirrors in the rings.'],
                    ['trefoilPearlDetail', 'A wild trefoil, detail', 'At generation 4, smaller knots appear along each loop. Set Generation to zero and step forward to see each ball replaced by a chain of 26 tangent balls. The nested necklaces converge to a wild knot.'],
                ]},
            {id: 'packings', title: 'Circle and sphere packings', entries: [
                ['fordSpheres', 'Ford spheres', 'Each reduced fraction p/q between 0 and 1 has a sphere with radius proportional to 1/q². Raise the maximum denominator to fill the gaps between neighbors.'],
                ['gaussianHoroballs', 'Ford horoballs over the Gaussian rationals', 'Here p and q are Gaussian integers. The horoball at each reduced fraction p/q has radius 1/(2|q|²). Copper marks |q|² = 4. Lower the maximum denominator norm to 4 to isolate the two largest visible sizes.'],
                ['pappusLace', 'Along the Pappus chain', 'Each large gold sphere touches the sapphire and the enclosing rim. Turn off Fill the gaps to isolate the chain, then bring back the smaller spheres to see the pattern repeat.'],
                ['apollonianPuzzle', 'Apollonian puzzle', 'The 52 loose pieces belong to the tray on the right. Set Left generations to zero to see how both puzzles begin. Raise it one step at a time to watch the four gaps in the left tray fill with smaller disks.'],
                ['apollonianEnamel', 'Apollonian enamel', 'Each disk gets its color from its bend, the reciprocal of its radius in the original packing. Change Bend rule to Prime brass to pick out the disks with prime bends.'],
                ['apollonianShell', 'Apollonian shell', 'Four tangent circles divide the sphere into caps and curved triangular gaps. Lower Replacements to zero, then raise it slowly. Each new circle touches the three rims around its gap.'],
                ['soddyFoam', 'Soddy spheres', 'Smaller spheres fill the spaces between larger ones. Increase Replacements, then tilt the plane that selects which centers to keep.'],
                ['soddyLimit', 'A Soddy packing in slate', 'Gold covers the cut face of the slate. Inside each hollow, the grain follows the curve of a missing sphere. Move Section height to open a different set of cavities.'],
                ['packingLantern', 'A porcelain lantern', 'Light spills through bands of tiny circles between twelve large openings. Change Mirror order from 2 to 3 to narrow the porcelain bands and watch the shadows on the marble.'],
            ]},
            {id: 'riemann', title: 'Riemann surfaces', entries: [
                ['squareRoot', 'The square root', 'Follow the gold grid around the branch point at zero. One turn exchanges the two values of √z. A second turn brings you back.'],
                ['cubeRoot', 'The cube root', 'The gold spokes mark equal steps in the argument of w, where w³ = z. Follow a circle around zero three times to return to the same sheet.'],
                ['logarithm', 'The logarithm of a ratio', 'Follow the gold grid around the zero and the pole of (z − a)/(z + a). A counterclockwise turn around one raises the sheet. The same turn around the other lowers it.'],
                ['logarithmDetail', 'One turn of the logarithm', 'Look down the spiral at the zero. The two families of gold lines mark constant log modulus and constant argument. Change Intervals per turn to adjust their spacing.'],
                ['ellipticRoot', 'A two-sheeted elliptic curve', 'The three gold beads mark the cube roots of unity. A loop around any one of them exchanges the two values of w in w² = z³ − 1.'],
                ['threefoldWide', 'Inside a three-sheeted elliptic curve', 'The gold bead marks a branch point of w³ = z² − 1. A single turn around it takes you to the next sheet. Reduce Radius in z to see both branch points.'],
            ]},
            {id: 'black-holes', title: 'Black holes', entries: [
                ['blackholeWindow', 'Afternoon light', 'The window bends around the shadow. Across the plaster floor, a ribbon of sunlight gathers into a bright crease.'],
                ['blackholeRoom', 'A single lamp', 'Light from the pendant bends around the black hole and gathers in a warm pool on the matte floor.'],
                ['blackholeSpectrum', 'Red and green', 'Two black holes bend the light from two pendants. Change Lamp offset to move the red and green caustics through each other. Their overlap glows yellow.'],
                ['blackholeEclipse', 'Eclipse', 'Three globes share the same pattern. Light from the one behind the black hole stretches its amber and turquoise diamonds into a ring.'],
                ['blackholeBar', 'Negroni for Two', 'Two black holes bend the rims of the tumblers into bright arcs. Lower Second mass to zero to straighten the glass on the left.'],
                ['graphInfall', 'Event Horizon', 'A flat lattice of glowing wires stretches past the camera. Look through the gaps to see the far side of the same lattice curl around the black hole’s shadow.'],
                ['blackholeCrystal', 'Singularity paperweight', 'The grain of the walnut curves over a black shadow suspended in glass. Lower Mass to zero to see the desk through clear crystal.'],
                ['blackholeEmbers', 'Captured accretion disk', 'A single tilted disk glows inside the glass. Its far edge appears both above and below the shadow.'],
                ['blackholeTrio', 'Three paperweights', 'From left to right, the map appears through ordinary glass, a Majumdar–Papapetrou hole and a Schwarzschild hole. The two holes have equal mass. The Schwarzschild shadow is wider.'],
            ]},
        ],
    },
    {
        id: 'showcase', label: 'Showcase', cover: 'fountainPen',
        title: 'Selected still lifes', summary: 'Explore glass, metal, wood and ceramics in everyday objects.',
        entries: [
            ['fountainPen', 'Fountain pen', 'A gold nib and a glass inkwell on veined marble.'],
            ['brassLoupe', 'Brass loupe', 'Follow a grid line from the map through the curved lens.'],
            ['steelBearing', 'Steel bearing', 'Polished balls reflect the fine grooves of the steel races.'],
            ['celadonStack', 'Celadon bowls', 'Walnut chopsticks rest across crackled celadon and speckled stoneware.'],
            ['cornerPocket', 'Corner pocket', 'An eight ball catches the reflection of the overhead lamp.'],
            ['winterBar', 'Winter bar', 'A lit bottle shelf shines through a Negroni at dusk.'],
            ['goBoard', 'Go board', 'Slate and shell stones on a wooden board beside a bowl of captured stones.'],
            ['teaSet', 'Tea set', 'A side-handled pot and two celadon cups on a slatted tray.'],
            ['spinningTops', 'Spinning tops', 'Two painted maple tops rest on their shoulders and steel tips.'],
            ['morandiBottles', 'Morandi bottles', 'Glazed vessels share a narrow wooden shelf.'],
            ['eggBowl', 'Egg bowl', 'Brown, cream and blue eggs in speckled stoneware.'],
            ['marbles', 'Cat’s-eye marbles', 'Twisted ribbons of color inside clear glass.'],
            ['cherries', 'Cherries', 'Dark cherries spill from a white bowl onto marble.'],
            ['casinoDice', 'Casino dice', 'Two red dice and stacks of chips on green baize.'],
            ['quartzCluster', 'Quartz cluster', 'Six-sided crystals grow from dark rock.'],
            ['labFlasks', 'Lab flasks', 'Colored solutions in two flasks and a rack of test tubes.'],
            ['newtonsCradle', 'Newton’s cradle', 'One ball swings clear of a row of chrome reflections.'],
            ['pendantBulbs', 'Pendant bulbs', 'Two carbon filaments glow above the bar.'],
            ['endgame', 'Chess endgame', 'A walnut queen stands over a fallen maple king.'],
            ['negroniForTwo', 'Negroni for two', 'Cut glass and melting ice on a walnut bar.'],
            ['espresso', 'Espresso', 'Porcelain, polished steel and a layer of crema.'],
            ['opalLamp', 'Opal lamp', 'Warm light through a scattering shade.'],
            ['sakeSet', 'Sake set', 'A flask and two small cups on a carved walnut tray.'],
            ['coloredPencils', 'Colored pencils', 'The sharpened tips reveal grain beneath the paint.'],
            ['copperSaucepan', 'Copper saucepan', 'A hammered copper pan and a clear glass jug on slate.'],
            ['marbleMortar', 'Marble mortar', 'The pestle leans against the polished lip of the mortar.'],
            ['saltAndPepper', 'Salt and pepper', 'A walnut mill and an open marble salt cellar.'],
            ['edisonBulb', 'Edison bulb', 'A carbon filament inside a glass globe on walnut.'],
        ],
    },
];

// Keep studies and earlier versions searchable by subject.
const archiveNotes = [
    ['polytope4d', 'A hypercube and its dual', 'Red vertices belong to the hypercube and blue ones to the 16-cell. Move S³ Spin to turn both through the stereographic projection.'],
    ['booleanStudy', 'Union, intersection and difference', 'The same box and cylinder form all three pieces. Move Bore offset until the hole opens through the side. Watch the matching flat face appear on the center piece.'],
    ['lacquerGloss', 'Gloss strength', 'Keep roughness fixed and vary gloss with .with(). Raise Center gloss to brighten the reflected window without blurring its edges.'],
    ['plainEnamel', 'Make an enamel', 'Give material() a diffuse color, gloss and roughness. Change the blue RGB triple to [0.7, 0.04, 0.02] for a red bowl with the same polish.'],
    ['localTransforms', 'Stack porcelain tiles', 'Scale, translate and rotate each tile in a loop. Swap the last two operations to change the pivot.'],
    ['grainDetail', 'Walnut pores', 'On the right board, textured: true darkens and roughens the pores. Set Bump depth to zero to keep both effects while removing the surface relief.'],
    ['windowStillLife', 'Bowl and chopsticks', 'Arrange a bowl and chopsticks on a table by a window.'],
    ['softShadow', 'Shadow softness', 'Divide power by the square of Light radius to keep total output fixed. Increase the radius and compare the edge of the shadow near the foot of the ring with its far end.'],
    ['softboxShape', 'Build a softbox', 'The white rectangle is the light. Its reflection appears on the copper below. In quadLight(), u sets the horizontal half-width and v sets the vertical half-height here. Set Panel half-width to 0.4 for a square.'],
    ['splitLighting', 'Warm and cool', 'Give each panel its own color and power. Set Warm panel to zero to see where the blue light falls on the white objects. Bring the warm light back to fill the shadows.'],
    ['customRecipe', 'Write a preset', 'Open waves.glsl under View source. Use recipe() to give the color function defaults for ink and bend, then set the polish. The left tile uses enamel() and the right overrides both pattern options.'],
    ['frostedCrystal', 'Frosted crystal', 'Use the same contour test to choose between two roughness values. The tint stays uniform. Turn Frost down to zero to match the sphere on the left.'],
    ['veinedGlass', 'Borrow a color', 'Pass stone.surface.diffuse to glass() as its tint. The marble color where light enters sets absorption for that trip through the glass. Change Vein width to follow the same pattern on both blocks.'],
    ['drilledBlock', 'Line a hole with brass', 'Both blocks use the same drill. On the right, the bore radius also selects a brass finish inside the hole and on a narrow lip. Change Bore radius and watch the lip keep its width.'],
    ['twoTone', 'Two finishes on one shape', 'One condition applies brass wherever q.x exceeds Boundary. Move the boundary across the knot and watch it cross several strands at once.'],
    ['customFinish', 'Build a material', 'Give material() a blue diffuse color and a warm specular color. Raise Gloss to see more of the warm reflection.'],
    ['checkerSurface', 'Checkerboard', 'Divide q.xz by Cell size to count squares in the horizontal plane. checker() selects alternate squares. Look straight down to see how the pattern maps onto the saddle.'],
    ['rippleBump', 'Patterned relief', 'Set Frequency to zero to see a straight reflection. Raise it to tilt the surface normals in alternating directions. The reflected light bends while the plate stays flat.'],
    ['polishBands', 'Bands of polish', 'The white strip is a reflection. It has a crisp edge on polished bands and spreads out on rough ones. Set Frequency to zero to make the whole plate rough.'],
    ['customColor', 'A procedural color', 'Open waves.glsl under View source. The function picks blue ink or ivory at each point on the tile. Bend moves the stripe edges. proceduralColor() supplies the result to the diffuse property of gloss().'],
    ['reflectedGrain', 'Grain in reflection', 'A uniform gray surface carries the roughness of walnut. Look along the edge of the reflected light to find the grain.'],
    ['gildedWalnut', 'Gilded walnut', 'The grain decides where to switch from wood to gold. Raise Gold coverage and watch the inlay spread from the darkest fibers into lighter ones.'],
    ['openBook', 'A trefoil open book', 'Thirty-six pages meet along a gold trefoil. Set Pages to one and increase Page extent to follow a single sheet.'],
    ['sixPoints', 'Blowing up six points', 'Six gold points, fifteen blue lines through pairs and six red conics through sets of five give 27 lines on the cubic. Hide a family to see which lines disappear.'],
    ['doubleSix', 'A double six', 'Silver beads mark all 30 crossings. Choose a gold line to isolate its five crossings and see the one line it misses in red.'],
    ['tritangent', 'A tritangent plane', 'The glass disk meets the Clebsch cubic along three straight gold lines. At each silver bead, the disk is tangent to the porcelain.'],
    ['eckardt', 'An Eckardt point', 'Here the three gold lines in the tangent plane meet at a single point. The porcelain is smooth at the silver bead.'],
    ['clebschHessian', 'Clebsch and its Hessian', 'Follow the amber Clebsch cubic and its sapphire blue Hessian quartic. The cubic is porcelain on the left and tinted glass on the right. The quartic makes the opposite switch.'],
    ['kummerTrope', 'A circle of contact', 'The glass plane touches the blue porcelain along a gold circle. Six ivory pearls mark the nodes on that circle. The plane section is a conic counted twice.'],
    ['cassini', 'Cassini ovals', 'A point on this surface has a fixed product of distances to two foci. Lower Level through 1 to see the neck split into two lobes.'],
    ['alabasterLight', 'Alabaster lamps', 'The same veins tint the surface on the left and control absorption inside the shade on the right. Look for the fine branches between the dark bands. Lower Right tint depth to strengthen absorption.'],
    ['gradedLens', 'Index gradient', 'Both lenses match the air at the rim. The index rises toward the center. Set Index gradient to zero to straighten the lines on the right.'],
    ['honeyAgate', 'Honey agate', 'The bands color both the surface and the light entering the stone. Lower Transmission to see the surface pattern alone.'],
    ['jadeBangles', 'Veined jade', 'Both bangles use the same green marble pattern. Only the right one lets light scatter inside. Compare the edges of the veins.'],
    ['celadonLight', 'Translucent celadon', 'The cracks belong to the glaze. Light scatters in the clay beneath it. Compare the thin rim on the left with the thick one on the right.'],
    ['moltenKnot', 'Molten knot', 'Light builds up along the path inside tinted glass. Lower Interior glow to leave only the light from the studio.'],
    ['bulbSampling', 'Aiming at the bulb', 'Watch the grain in the pool of light on the desk. In Scene, turn on Aim at bulb to switch from a glowing SDF to a traced sphere. Compare at the same sample count with Aim at Lights enabled in Render.'],
];

const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

function previewPath(name){
    const files = [`docs/gallery/${name}.jpg`, `docs/gallery/${name}.png`];
    // Local test renders are ignored by Git and never part of the published site.
    if(process.env.NODE_ENV !== 'production') files.push(`render-tests/thumbnails/${name}.png`);
    return files.find(f => existsSync(path.join(root, f)));
}

function preview(name){
    const file = previewPath(name);
    return file ? `<img src="/${file}" loading="lazy" alt="">` : '';
}

const number = n => String(n).padStart(2, '0');

function source(name, file){
    const text = readFileSync(path.join(root, 'scenes', name, 'src', file), 'utf8');
    return `<pre><code>${escape(text.trim())}</code></pre>`;
}

function sceneListing(name){
    const main = source(name, sceneSource(name));
    // The prism lesson also teaches a renderer setting.
    const helpers = sceneFiles(name).slice(name === 'prismSpectrum' ? 1 : 2);
    return main + helpers.map(file => {
        const text = readFileSync(path.join(root, 'scenes', file), 'utf8');
        return `<details><summary>scenes/${escape(file)}</summary><pre><code>${escape(text)}</code></pre></details>`;
    }).join('');
}

// Old chapter links land on the first photograph of each merged sequence.
const chapterAnchors = new Map([
    ['cuspidalEdge', 'singularities'],
    ['dodecahedralHoneycomb', 'honeycombs'],
    ['sevenMirrors', 'seven-mirrors'],
    ['schottkySpiralDetail', 'kleinian'],
]);

function card([name, title, note, kind], index, extra){
    const anchor = chapterAnchors.get(name);
    return `<li data-name="${name}"${anchor ? ` id="${anchor}"` : ''}${kind === 'wide' ? ' class="wide"' : ''}>
        <a href="/scenes/${name}/">
            ${preview(name)}
            <small>${kind === 'reference' ? 'Reference · ' : ''}${index === null ? 'Optional' : number(index+1)} &nbsp; / &nbsp; ${name}</small>
            <h3>${escape(title)} <span aria-hidden="true">↗</span></h3>
        </a>
        <p>${escape(note)}</p>
        ${extra}
    </li>`;
}

function courseHtml(names){
    const links = chapters.map((chapter, i) =>
        `<a href="#chapter-${chapter.id}"><small>${number(i+1)}</small> ${chapter.title}</a>`);
    let index = 0;
    const content = chapters.map((chapter, i) => {
        const items = chapter.lessons.map(({name, title, summary, idea, experiment, showSettings, optional}) => {
            const n = optional ? null : index++;
            const label = optional ? 'Optional lesson' : `Lesson ${number(n+1)}`;
            if(!names.includes(name)) return '';
            return card([name, title, summary], n, `
                <button class="read" aria-haspopup="dialog" aria-label="Read ${label.toLowerCase()} and source">Lesson &amp; source</button>
                <template>
                    <div>
                        <small>${label} · ${chapter.title}</small>
                        <h2 id="lesson-title">${escape(title)}</h2>
                        <a href="/scenes/${name}/" aria-label="Run ${name}">${preview(name)}</a>
                        <p>${escape(idea)}</p>
                        <h3>Try it</h3>
                        <p>${escape(experiment)}</p>
                        <a class="run" href="/scenes/${name}/">Open scene ↗</a>
                        <code>npm run dev ${name}</code>
                    </div>
                    <div class="files">
                        <small>scenes/${name}/src/</small>
                        <details${showSettings ? '' : ' open'}><summary>scene.js</summary>${source(name, 'scene.js')}</details>
                        <details${showSettings ? ' open' : ''}><summary>settings.js</summary>${source(name, 'settings.js')}</details>
                    </div>
                </template>`);
        });
        return `<article id="chapter-${chapter.id}">
            <h2><small>${number(i+1)}</small> ${chapter.title}</h2>
            <ul class="row-${items.length}">${items.join('\n')}</ul>
        </article>`;
    });
    return `<div class="intro">
        <p>${index} JavaScript lessons and an optional study of fog. Click a picture to run a scene. Choose <strong>Lesson &amp; source</strong> for the code and an experiment to try.</p>
        <details class="setup">
            <summary>Before you begin · Controls and local setup</summary>
            <p><strong>In the browser</strong> you can read the code and change live controls. Drag to orbit, Shift-drag to pan and scroll to move closer or farther away. Double-click a surface to focus and orbit around it. Press <strong>P</strong> to pause or resume and <strong>X</strong> to save a PNG.</p>
            <p><strong>To edit the code</strong>, download <a href="https://github.com/stevejtrettel/PathTracer">PathTracer</a> and install Node.js 24. Run <code>npm ci</code> once in the project folder. Then make your own copy of the first lesson and open it locally.</p>
            <pre><code>cp -R scenes/firstSphere scenes/myScene
npm run dev myScene</code></pre>
            <p>In <code>scenes/myScene/src/</code>, edit <code>scene.js</code> for the objects, materials and lighting. Use <code>settings.js</code> for the camera and saved controls. To start from another lesson, copy its folder instead.</p>
        </details>
        <div class="chapters">${links.join('\n')}</div>
    </div>${content.join('\n')}`;
}

// An off-axis view of barthCloseup extends the frame to the left of the five nodes.
export const frontImage = 'docs/gallery/barthCloseupWide.jpg';

function galleryHeader(page, archiveCount, link){
    const search = '<input type="search" aria-label="Search all scenes" placeholder="Search all scenes">';
    const archive = {id: 'archive', label: 'Archive · ' + archiveCount};
    if(page){
        return `<header>
            <h1><a href="/">PathTracer</a></h1>
            ${link(archive)}
            ${search}
        </header>`;
    }

    const contents = [...categories, archive].map(link);
    return `<header class="front">
        <div class="opening">
            <div class="preface">
                <h1><a href="/"><em>a naive</em> Pathtracer</a></h1>
                <p>A unidirectional path tracer written in GLSL between 2020 and 2025,
                    primarily for mathematical art. The scenes use no external assets — no textures,
                    no meshes, no sky maps. Every object is defined by a signed distance
                    function and every material is procedural. Part of the art for me was
                    that I could start with a blank text file and simulate an entire world.</p>
            </div>
            <a class="feature" href="/scenes/barthCloseup/">
                <img src="/${frontImage}" alt="Walnut spheres at the nodes of a lapis surface"
                     width="2500" height="1000" fetchpriority="high">
                <span>Barth sextic <b aria-hidden="true">↗</b></span>
            </a>
        </div>
        <div class="directory" id="scenes">
            <nav aria-label="Table of contents">${contents.join('\n')}</nav>
            ${search}
        </div>
    </header>`;
}

function homeHtml(){
    const covers = categories.map(({id, label, cover, summary}) =>
        `<a class="cover" href="/${id}/">
            ${preview(cover)}
            <h2>${label} <span aria-hidden="true">→</span></h2>
            <p>${escape(summary)}</p>
        </a>`);
    return `<div class="covers" aria-label="Collections">${covers.join('\n')}</div>`;
}

function categoryHtml({id, entries, groups, series}, names, archive, offset = 0){
    if(series){
        return series.map(part => {
            const cards = categoryHtml({id, entries: part.entries}, names, archive, offset);
            offset += part.entries.length;
            return `<section><h3>${escape(part.title)}</h3>${cards}</section>`;
        }).join('');
    }
    if(groups){
        const sections = groups.map(({id, title, intro, entries, series}) =>
            `<article id="${id}"><h2>${escape(title)}</h2>${intro ? `<p>${escape(intro)}</p>` : ''}
                ${categoryHtml({id, entries, series}, names, archive)}</article>`);
        if(groups.length <= 2) return sections.join('');
        if(id === 'shapes'){
            const links = groups.map(({id, title}) => `<a href="#${id}">${escape(title)}</a>`);
            return `<div class="chapters">${links.join('')}</div>${sections.join('')}`;
        }
        const links = groups.map(({id, title, entries}) =>
            `<a href="#${id}">${preview(entries[0][0])}${escape(title)} <small>${entries.length}</small></a>`);
        return `<div class="group-links">${links.join('')}</div>${sections.join('')}`;
    }
    if(id === 'getting-started') return courseHtml(names);
    if(id === 'archive'){
        return `<ul class="thumbnails">${archive.map(name =>
            `<li data-name="${name}"><a href="/scenes/${name}/">${preview(name)}${name}</a></li>`
        ).join('\n')}</ul>`;
    }
    const items = entries.filter(([name]) => names.includes(name)).map((entry, i) => {
        const [name] = entry;
        return card(entry, offset + i, id === 'showcase' ? '' :
            `<details><summary>View source</summary>${sceneListing(name)}</details>`);
    });
    return `<ul>${items.join('\n')}</ul>`;
}

// Each route gets just its own markup and a shared search index. The scene
// files and settings are only read on pages that actually display them.
function galleryPage(url = '/'){
    const names = listScenes();
    const keywords = new Map();
    for(const chapter of chapters){
        for(const {name, title, summary} of chapter.lessons){
            keywords.set(name, title + ' ' + summary);
        }
    }
    const featured = new Set(keywords.keys());
    for(const [name, title, note] of archiveNotes) keywords.set(name, title + ' ' + note);
    for(const {groups, entries = groups?.flatMap(group => group.entries) ?? []} of categories){
        for(const [name, title, note, kind] of entries){
            // A mathematical portrait can also appear in Showcase under another title.
            keywords.set(name, [keywords.get(name), title, note, kind === 'reference' && 'reference'].filter(Boolean).join(' '));
            featured.add(name);
        }
    }
    const archive = archiveScenes(names, featured);
    const index = names.map(name => [name, previewPath(name), keywords.get(name) ?? '']);
    const pathName = url.split('?')[0].replace(/\/index\.html$/, '/').replace(/^\/|\/$/g, '');
    const page = pathName === 'archive'
        ? {id: 'archive', label: 'Archive', title: 'Scene archive'}
        : categories.find(c => c.id === pathName);
    const link = ({id, label}) =>
        `<a href="/${id}/"${page?.id === id ? ' aria-current="page"' : ''}>${label}</a>`;
    const nav = `<nav aria-label="Collections"><a href="/">← Home</a>${categories.map(link).join('')}</nav>`;
    const body = page ? `<section id="page-${page.id}" aria-label="${page.label}">
        <h2>${page.title}</h2>${categoryHtml(page, names, archive)}
    </section>` : homeHtml();
    return {
        title: page?.label ?? 'Scene gallery',
        header: galleryHeader(page, archive.length, link),
        html: `${page ? nav : ''}
            <div id="collection">${body}</div>
            <script type="application/json" id="scene-index">${JSON.stringify(index).replaceAll('<', '\\u003c')}</script>`,
    };
}

export const galleryRoutes = ['', ...categories.map(c => c.id), 'archive'];

// Keep bookmarks to the retired collection working on project subpaths.
export function galleryHtml(template, url){
    if(/^\/light-and-optics(?:\/index\.html|\/)?(?:\?|$)/.test(url)){
        return `<!doctype html><meta charset="utf-8"><title>Optics</title>
            <a href="../materials/#optics">Optics in Materials</a>
            <script>
                const target = location.hash === '#studio-lights' ? 'getting-started/#chapter-lighting'
                    : location.hash === '#transmission' ? 'shapes/#primitives' : 'materials/#optics';
                location.replace('../' + target);
            </script>`;
    }
    const page = galleryPage(url);
    return template.replace('<!-- PAGE TITLE -->', page.title)
        .replace('<!-- HEADER -->', () => page.header)
        .replace('<!-- GALLERY -->', () => page.html);
}
