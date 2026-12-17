// The lesson order is intentional. Everything else remains browsable in the
// archive, including scenes selected for Showcase. No changes to scene paths.
import {existsSync, readFileSync} from 'node:fs';
import path from 'node:path';
import {root, listScenes, sceneSource} from './scenes.mjs';
import {chapters} from './getting-started.mjs';

const categories = [
    {
        id: 'getting-started', label: 'Getting Started', cover: 'twoFinishes',
        title: 'From a sphere to a still life',
        summary: 'Build a still life in ' + chapters.flatMap(c => c.lessons).length + ' JavaScript lessons.',
    },
    {
        id: 'shapes', label: 'Shapes', cover: 'elementaryShapes',
        title: 'Shape workshop', summary: 'Explore primitives, combine solids and turn a flat profile into a wooden bowl.',
        groups: [
            {id: 'primitives', title: 'Primitives and polyhedra', entries: [
                ['elementaryShapes', 'Elementary shapes', 'Each color pairs two shapes. Compare the cube and frame, cone and double cone, ball and ellipsoid, cylinder and capsule. A prism stands behind the torus.'],
                ['polyhedronStudy', 'Polyhedra and a hypercube', 'Rotation turns the six polyhedra on the table. Use 4D spin to turn the hypercube before stereographic projection. Follow the red beads at its 16 vertices.'],
            ]},
            {id: 'construction', title: 'Constructive solid geometry', entries: [
                ['booleanStudy', 'Union, intersection and difference', 'The same box and cylinder form all three pieces. Move Bore offset until the hole opens through the side. Watch the matching flat face appear on the center piece.'],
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
            {id: 'repetition', title: 'Repetition', entries: [
                ['mirrorDomains', 'Reflection', 'Move the ball in the gold quadrant. Taking the absolute values of x and z reflects each sample across the white lines into that quadrant.'],
                ['gridDomains', 'Translation', 'All 15 cells use the sphere in the gold square. Each sample is measured from the nearest cell center. Increase Cell width to spread the balls apart.'],
                ['radialDomains', 'Rotation', 'Each sample rotates into the gold wedge before the sphere distance is measured. Change Sectors from 8 to 12 and watch the wedge shrink from 45° to 30°.'],
                ['lanternStages', 'A pierced brass lantern', 'One petal spins into a flower. Three flowers stack into a column, and eight columns wrap around the tube. Subtract the whole pattern to pierce the brass. Change Petals and follow the same flower from the first cut to the glowing lantern.', 'wide'],
            ]},
            {id: 'modifiers', title: 'Surface modifiers', entries: [
                ['workedCopper', 'Worked copper', 'Smooth, hammered and fluted copper. Watch the highlights as you reduce Cut depth to zero. The insides stay smooth.'],
                ['engravedMedals', 'Engraving', 'The left medal shows y = x² and both coordinate axes. The right traces y² = x³ − x + b. Raise Constant b toward 0.385 and watch the oval meet the open branch.'],
                ['sandstoneWear', 'Sandstone erosion', 'The largest pits break through the middle jar. Change Pit size to open or close the holes. On the right, lower Layer strength to turn horizontal bands into even wear.'],
                ['porcelainFracture', 'Porcelain fractures', 'The same seams run shallow, deep and all the way through. Increase Gap width and watch the edges of the bottom two discs.'],
                ['kintsugi', 'Kintsugi', 'Intact, broken and repaired. The same fracture pattern cuts the middle bowl and places gold in the gaps on the right. Change Fracture seed and follow one seam from the rim down into the bowl.', 'wide'],
            ]},
        ],
    },
    {
        id: 'materials', label: 'Materials', cover: 'materialPortrait',
        title: 'Materials', summary: 'Compare finishes, explore their properties and combine materials.',
        groups: [
            {id: 'basic', title: 'Basic materials',
                intro: 'Compare the built-in finishes, from matte pigment to materials that emit light.',
                entries: [
                    ['mattePigments', 'Matte pigments', 'Two painted walls cast colored light onto white plaster. Change either pigment and watch the nearest edge of the sphere.'],
                    ['metalCatalogue', 'Eight metals', 'Gold, copper, brass and bronze in front. Silver, aluminum, iron and chrome behind. One roughness control sets the polish of every band.'],
                    ['glassFinishes', 'Glass finishes', 'Clear, tinted and frosted glass share a refractive index. Change the tint depth to compare the two colored blocks.'],
                    ['scatteringStudy', 'Subsurface scattering', 'The mean free path increases from left to right. Look for the flutes through the amber wax as light travels farther between scattering events.'],
                    ['emissionStudy', 'Light and glow', 'The left ring emits at its surface. The right ring and the glass knot emit throughout their interiors. Turn Knot glow down to zero to see the tinted glass.'],
                ],
            },
            {id: 'procedural', title: 'Procedural materials',
                intro: 'Explore patterns in wood, stone and ceramics. Follow the grain through a cut or change the scale of a vein.',
                entries: [
                    ['turnedTimbers', 'Four timbers', 'Walnut and maple sit in front of oak and burl. Follow the grain from the rim into each bowl.'],
                    ['buildingStones', 'Building stones', 'Marble, concrete, granite and slate share the same cut. Enlarge the pattern to see the aggregate and mineral layers.'],
                    ['ceramicPair', 'Ceramic glazes', 'Fine cracks trace the celadon glaze on the left. Iron spots break up the pale stoneware on the right.'],
                    ['gemPair', 'Agate and lapis', 'Gold bezels frame two polished cabochons. Vary the band count in the agate and the size of the pyrite flecks in the lapis.'],
                    ['grainCut', 'Through the grain', 'Two scoops reveal the growth rings inside a walnut blank. Enlarge the cuts to expose a different cross section.'],
                    ['marbleScale', 'Scale of the veins', 'The same marble appears at three scales. Match the center sphere to either neighbor, then change the vein width across all three.'],
                    ['materialPortrait', 'Twelve trefoils', 'Walnut, maple, oak and burl sit behind marble, concrete, granite and slate. The front row shows agate, lapis, celadon and stoneware. Vary Pattern scale across all twelve.'],
                ],
            },
            {id: 'properties', title: 'Material properties',
                intro: 'Change one property at a time. Compare the brightness and sharpness of a reflection, then see how light travels through glass.',
                entries: [
                    ['lacquerGloss', 'Gloss strength', 'Change the strength of the center reflection. Roughness controls how sharply all three pebbles reflect the window.'],
                    ['roughness', 'Roughness', 'Move Center roughness to match either neighbor. Watch the reflected window spread across the copper.'],
                    ['slateRelief', 'Bump depth', 'Both tiles share their color and roughness. Bump depth bends the reflection on the right without changing the outline.'],
                    ['refractiveIndex', 'Refractive index', 'The outer spheres have indices of 1.08 and 1.8. Vary the center index and follow the gold stripe as its image flips.'],
                    ['absorptionSteps', 'Absorption and thickness', 'The four blocks are 0.2, 0.5, 1 and 2 units thick. One tint colors all four. Increase Tint depth to let more light through.'],
                ],
            },
            {id: 'composition', title: 'Combining materials',
                intro: 'Start with a familiar finish. Change how it catches light, let light through it or replace it in selected places.',
                entries: [
                    ['marbleFinishes', 'One marble, three finishes', 'The same vein crosses all three sculptures. Compare the sharp reflection on the left with the frosted center. Lower Right transmission to see the warm light fade from inside the last piece.'],
                    ['coloredPencils', 'Colored pencils', 'Sharpening exposes the maple beneath the lacquer and the pigment at the center. Increase Core radius to see more color at each tip.'],
                    ['porcelainTeacup', 'Gold-rimmed porcelain', 'All three cups have the same crackled glaze. Light passes through the last two. On the right, a band of gold wraps over the lip. Try changing Gold rim width.'],
                ],
            },
        ],
    },
    {
        id: 'math', label: 'Math', cover: 'barthCloseup',
        title: 'Mathematical objects', summary: 'Trace the 27 lines on a cubic, turn the pages of a trefoil and explore hyperbolic space.',
        groups: [
            {id: 'algebraic-surfaces', title: 'Algebraic surfaces',
                intro: 'Thirteen portraits, from degree three to degree twelve. Follow the inlays to find straight lines, self-intersections and the curves left by a cut.',
                entries: [
                    ['clebschLines', 'Clebsch cubic', 'All 27 lines on this cubic are real. Set Inlay width to zero, then bring the gold back and follow a straight line across the curved porcelain.'],
                    ['clebschPortrait', 'Clebsch and its Hessian', 'The ivory sheet is the Clebsch cubic. Its Hessian quartic passes through the folds in blue glass. Turn the sculpture to see the glass cones meet at their tips.'],
                    ['cayleyNodes', 'Cayley cubic', 'Four gold beads mark the vertices of a tetrahedron. Reduce Gold radius to see where the lapis sheets meet.'],
                    ['romanJade', 'Steiner’s Roman surface', 'Three gold lines meet at the triple point. Follow each line past the pinches in the jade all the way to the glass.'],
                    ['kummerNodes', 'Kummer quartic', 'Sixteen pearls sit at the nodes of the blue quartic. Turn the surface to find the hidden pearls, then shrink them away.'],
                    ['porcelainQuartic', 'Goursat quartic', 'Eight rounded lobes share one porcelain glaze. Increase Piercing to open a window on each of the six sides.'],
                    ['cyclide', 'Dupin cyclide', 'Two families of circles cross at right angles. Reduce Focal distance to zero and follow the same grid around a torus.'],
                    ['togliattiWood', 'Togliatti quintic · Dervish', 'Small pewter spheres mark the 31 nodes of the Dervish form. Shrink Node radius to see where the tips of the solid walnut carving meet.'],
                    ['barthCloseup', 'Barth sextic', 'Walnut spheres mark the 50 finite nodes of the sextic. Five frame the opening in the lapis. Set Node radius to zero to see where the tips meet.'],
                    ['labsSeptic', 'Labs septic', 'Gold follows seven mirror planes and the cut rims of the celadon. Increase Surface scale to see the flared openings spread into broad petals.'],
                    ['octicCrystal', 'Endrass octic', 'Turquoise, mint and violet meet around the central opening. Lower Glaze saturation to see the folds in a single color.'],
                    ['barthDecic', 'Barth decic', 'Gold caps the red tips where they reach a sphere. Reduce Window radius to follow the cut toward the center.'],
                    ['sartiDodecic', 'Inside the Sarti dodecic', 'Look between the folds of marble to find another layer beyond. Reduce Outer radius to cut away the most distant sheets.'],
                ],
            },
            {id: 'singularities', title: 'Singularities and topology change', entries: [
                ['swallowtail', 'Swallowtail', 'The gold band follows a plane section. Turn on Section only and move Section z through zero to watch the curve change.'],
            ]},
            {id: 'curvature', title: 'Curvature', entries: [
                ['principalGallery', 'Three readings of a cyclide', 'The outer rings show how the two principal directions align with a pole. Tilt the pole and compare them with the shape index in the middle.'],
            ]},
            {id: 'minimal-surfaces', title: 'Minimal surfaces', intro: 'The last five photographs use Fourier approximations of triply periodic minimal surfaces, which repeat in three independent directions.', entries: [
                ['catenoidAndHelicoid', 'Catenoid and helicoid', 'A patch of the catenoid can bend into a helicoid without stretching. Change the rise per radian and compare the waist of the catenoid with the pitch of the helicoid.'],
                ['scherkPair', 'Scherk’s two minimal surfaces', 'The first surface repeats in two directions and the second in one. Shorten the period to fit more repetitions inside each ball.'],
                ['scherkSecond', 'Scherk’s singly periodic surface', 'The oval cut frames two openings. Follow the gold border to see how the four ends of the surface meet the cut.'],
                ['costa', 'Costa’s minimal surface', 'Follow the gold grid through the handle. The middle end flattens toward a plane while the upper and lower ends flare like catenoids. Adjust Middle disk radius to see the planar end extend beyond the other two.'],
                ['enneper', 'Enneper’s surface', 'The two colours distinguish the sides of a single sheet. Increase the cut radius to bring the folds closer to their first self-intersection.'],
                ['schwarzP', 'Inside Schwarz P', 'Six passages meet at each junction. Look through the nearest opening to find the same junction one period away.'],
                ['schwarzPCutaway', 'A diagonal section of Schwarz P', 'The marble block spans three periods. Move the cutting plane to see where neighbouring passages join.'],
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
            {id: 'symmetry', title: 'Symmetry and the fourth dimension', entries: [
                ['polytope4d', 'A hypercube and its dual', 'Red vertices belong to the hypercube and blue ones to the 16-cell. Move S³ Spin to turn both through the stereographic projection.'],
            ]},
            {id: 'hyperbolic', title: 'Hyperbolic geometry', entries: [
                ['poincare', 'An ideal octahedron', 'Jade horoballs decorate the six ideal vertices. Move the octahedron through the ball and watch the gold tubes appear thinner near the boundary.'],
                ['rightAngledDodecahedron', 'A right-angled dodecahedron', 'Adjacent faces meet at right angles in the Poincaré ball. Reduce the spherical cut to zero to restore the full dodecahedron.'],
            ]},
            {id: 'hyperbolic-tilings', title: 'Tilings of the hyperbolic plane', entries: [
                ['walnutTiling', 'Pentagons in the Poincaré disk', 'Four pentagons meet at each vertex. The brass inlay follows hyperbolic geodesics across the carved walnut.'],
                ['castGlass', 'A hyperbolic checkerboard', 'Six squares meet at a vertex, so the two glass colours alternate all the way around it. Try five squares and look for neighbours of the same colour.'],
                ['weaveDomain', 'A fundamental triangle for the weave', 'The glass holds a reflection triangle and its mirror image. Turn off Reflect across curved side to isolate the piece of wire that generates the weave.'],
            ]},
            {id: 'honeycombs', title: 'Hyperbolic 3 Space', entries: [
                ['dodecahedralHoneycomb', 'Dodecahedral honeycomb {5,3,4}', 'Look through a pentagonal face from inside the Poincaré ball. Four dodecahedra meet along each edge.'],
                ['cubicVertex', 'Cubic honeycomb {4,3,5}', 'Follow a copper edge between two porcelain vertices. Five cubes share that edge.'],
                ['dualHoneycombs', 'Dual honeycombs {5,3,4} and {4,3,5}', 'The gold edges join the centres of neighbouring porcelain dodecahedra. Each passes through the centre of a shared pentagonal face. Thin the cubic edges to see the crossings.'],
                ['polarDisks', 'Polar disks of the {4,4,5} honeycomb', 'Five hyperbolic squares meet at each silver junction. Increase Sphere radius toward 1 to see rows of smaller disks appear around the cusps.'],
                ['twinCities', 'Twin Cities', 'The {5,4,5} reflection group gives two families of planes. Look for squares in one family and pentagons in the other.'],
                ['vaultCeramic', 'Honeycomb vault', 'Seen from above, the ivory vaults of the {4,4,5} honeycomb frame disks of smaller and smaller tiles.'],
                ['pavilionBronze', 'Hexagonal pavilion', 'Follow the bronze rails around a roof to pick out the hexagons in the {3,6,4} honeycomb.'],
                ['roseWindowPorcelain', 'Rose windows', 'Look straight down through the central opening to find a ring of smaller windows. Change the number of petals and follow the pattern into the next ring.'],
            ]},
            {id: 'packings', title: 'Circle and sphere packings', entries: [
                ['fordSpheres', 'Ford spheres', 'Each reduced fraction p/q between 0 and 1 has a sphere with radius proportional to 1/q². Raise the maximum denominator to fill the gaps between neighbours.'],
                ['gaussianHoroballs', 'Ford horoballs over the Gaussian rationals', 'Here p and q are Gaussian integers. The horoball at each reduced fraction p/q has radius 1/(2|q|²). Copper marks |q|² = 4. Lower the maximum denominator norm to 4 to isolate the two largest visible sizes.'],
                ['pappusLace', 'Along the Pappus chain', 'Each large gold sphere touches the sapphire and the enclosing rim. Turn off Fill the gaps to isolate the chain, then bring back the smaller spheres to see the pattern repeat.'],
                ['soddyFoam', 'Soddy spheres', 'Smaller spheres fill the spaces between larger ones. Increase Replacements, then tilt the plane that selects which centers to keep.'],
            ]},
            {id: 'seven-mirrors', title: 'From reflections to a limit set',
                intro: 'The first three photographs follow a group generated by seven intersecting spherical mirrors. The next three show what happens when eight mirrors meet at points of tangency.',
                entries: [
                    ['sevenMirrors', 'Seven spherical mirrors', 'Gold marks the circles where the glass spheres intersect. Adjacent outer mirrors meet at right angles. Each meets the central mirror at 36°.'],
                    ['sevenChamber', 'The fundamental domain', 'Start with the central ball and remove the interiors of the six outer balls. The six gold circles on the central mirror become the rims of the windows.'],
                    ['sevenLimit', 'The limit set', 'Repeated reflections produce finer copies of the openings. Lower Thickness to reveal smaller cavities. Turn on Spherical cut to explore a finite portion of the unbounded limit set.'],
                    ['tangentChamber', 'A fundamental domain for tangent mirrors', 'Six equal spheres surround a smaller one inside an enclosing sphere. Move Section through the concrete to see where the spherical walls touch.'],
                    ['glassOrbitDark', 'Iterated inversions in glass', 'Set Generations to zero to see the eight original mirrors. Raise it to add the reflected spheres. The glass deepens to blue where many shells overlap in the view.'],
                    ['tangentLimit', 'The limit set of the tangent mirrors', 'Follow the chains of spheres toward a point of tangency. Turn off Refine large spheres to see which chains shrink most slowly.'],
                ]},
            {id: 'kleinian', title: 'Kleinian groups',
                intro: 'Follow the spirals of a Schottky group toward their fixed points, then see how repeated inversions in spheres produce a wild knot.',
                entries: [
                    ['schottkySpiralDetail', 'Spirals of a cyclic Schottky group', 'Each step turns and shrinks the spheres toward one fixed point. The inverse sends them toward the other. Increase Word length to follow both spirals inward.'],
                    ['schottkyRankTwo', 'A rank-two Schottky group', 'One generator rotates and shrinks the spheres. The other pairs two disks. Set Disk pairings to zero, then raise it to see smaller spirals appear between the larger spheres.'],
                    ['kleinianDawn', 'Kleinian Dawn', 'Follow the teal curl into the smaller spirals along its edge. Gold marks points that pass close to the folding plane. Lower Iterations to see how the fine detail develops.'],
                    ['kleinianJadePrint', 'Kleinian Jade', 'A reconstruction of an early print. The same jade glass forms the pale curls and the deep green pockets. Raise Pigment density to see how the colour deepens where light travels farther through the glass.'],
                    ['tetrahedralInversions', 'Tetrahedral inversions', 'Four mirrors surround a smaller one at the centre of a tetrahedron. Follow the copper branches through the triangular openings.'],
                    ['octahedralInversions', 'Octahedral inversions', 'Six mirrors sit at the vertices of an octahedron. Switch off Central inversion to see which branches depend on the seventh mirror. Those branches are gold.'],
                    ['icosahedralInversions', 'Icosahedral inversions', 'Look down a fivefold axis of the icosahedron. The blue branches pass through the central mirror, and the gold ones use only the twelve outer mirrors.'],
                    ['inversions24', 'Inversions from the 24-cell', 'Stereographic projection turns caps around the vertices of the 24-cell into spherical mirrors. The camera looks out from the central gap. Lower Inversions to three for a faster preview.'],
                    ['trefoilInversions', 'A trefoil necklace', 'Twenty-seven spheres follow a trefoil knot. At the first inversion, each sphere holds two blue images of its neighbours and gold images of the other twenty-four spheres.'],
                    ['trefoilLimit', 'A trefoil with 243 inversion spheres', 'Eight smaller mirrors form a ring at each of the 27 joins. Set Mirrors per join to zero to recover the original necklace.'],
                    ['trefoilLimitDetail', 'Between two rings of inversion spheres', 'Look between the two rings to find a smaller copy of the trefoil. Gold marks images of the small mirrors in the rings.'],
                    ['trefoilPearlDetail', 'A wild trefoil, detail', 'At generation 4, smaller knots appear along each loop. Set Generation to zero and step forward to see each ball replaced by a chain of 26 tangent balls. The nested necklaces converge to a wild knot.'],
                ]},
            {id: 'riemann', title: 'Riemann surfaces', entries: [
                ['squareRoot', 'The square root', 'Follow the gold grid around the branch point at zero. One turn exchanges the two values of √z. A second turn brings you back.'],
                ['cubeRoot', 'The cube root', 'The gold spokes mark equal steps in the argument of w, where w³ = z. Follow a circle around zero three times to return to the same sheet.'],
                ['logarithm', 'The logarithm of a ratio', 'Follow the gold grid around the zero and the pole of (z − a)/(z + a). A counterclockwise turn around one raises the sheet. The same turn around the other lowers it.'],
                ['logarithmDetail', 'One turn of the logarithm', 'Look down the spiral at the zero. The two families of gold lines mark constant log modulus and constant argument. Change Intervals per turn to adjust their spacing.'],
                ['ellipticRoot', 'A two-sheeted elliptic curve', 'The three gold beads mark the cube roots of unity. A loop around any one of them exchanges the two values of w in w² = z³ − 1.'],
                ['threefoldWide', 'Inside a three-sheeted elliptic curve', 'The gold bead marks a branch point of w³ = z² − 1. A single turn around it takes you to the next sheet. Reduce Radius in z to see both branch points.'],
            ]},
            {id: 'dynamics', title: 'Complex dynamics', entries: [
                ['newtonBasins', 'Newton basins', 'Each color marks a root of z³ − 1 reached by Newton’s method. Hide one basin and inspect the boundary it shares with the others.'],
            ]},
        ],
    },
    {
        id: 'showcase', label: 'Showcase', cover: 'negroniForTwo',
        title: 'Selected works', summary: 'Explore finished still lifes and mathematical sculptures.',
        entries: [
            ['negroniForTwo', 'Negroni for two', 'Cut glass and melting ice on a walnut bar.'],
            ['opalLamp', 'Opal lamp', 'Warm light through a scattering shade.'],
            ['espresso', 'Espresso', 'Porcelain, polished steel and a layer of crema.'],
            ['principalGallery', 'Three readings of a cyclide', 'Tilt the pole to move the gold lines on the outer rings.'],
            ['porcelainQuartic', 'Porcelain quartic', 'Change the piercing to open six windows through the glaze.'],
        ],
    },
];

// Keep advanced studies searchable while they live in the archive.
const archiveNotes = [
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
    ['walnutLayers', 'One grain, three finishes', 'The same grain gives all three boards their color. In the middle it also varies the polish. On the right it adds fine ridges to the reflection.'],
    ['frostedCrystal', 'Frosted crystal', 'Borrow the stripes from agate to decide where to frost the glass. Turn Frost down to zero and the stripes disappear.'],
    ['gildedWalnut', 'Gilded walnut', 'The grain decides where to switch from wood to gold. Raise Gold coverage and watch the inlay spread from the darkest fibers into lighter ones.'],
    ['honeyAgate', 'Honey agate', 'The bands color both the surface and the light entering the stone. Lower Transmission to see the surface pattern alone.'],
    ['jadeBangles', 'Veined jade', 'Both bangles use the same green marble pattern. Only the right one lets light scatter inside. Compare the edges of the veins.'],
    ['celadonLight', 'Translucent celadon', 'The cracks belong to the glaze. Light scatters in the clay beneath it. Compare the thin rim on the left with the thick one on the right.'],
    ['moltenKnot', 'Molten knot', 'Light builds up along the path inside tinted glass. Lower Interior glow to leave only the light from the studio.'],
    ['reflectedGrain', 'Grain in reflection', 'A uniform gray surface carries the roughness of walnut. Look along the edge of the reflected light to find the grain.'],
    ['splitLighting', 'Warm and cool', 'Two panels light white forms from opposite sides. Dim each panel in turn to see where its color reaches.'],
    ['softShadow', 'Shadow softness', 'The lamp keeps its total output as it grows. Compare the shadow at the foot of the ring with the shadow farther away.'],
    ['softboxShape', 'Softbox reflections', 'The left panel stays square. Change the width of the right panel without changing its area. At 1.3 the panels match.'],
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
    const shared = name === 'logarithm' ? ['logarithm/src/logarithm.glsl', 'glassStudio.js']
        : name === 'logarithmDetail' ? ['logarithm/src/scene.js', 'logarithm/src/logarithm.glsl', 'glassStudio.js']
        : name === 'pappusLace' ? ['pappusChain/src/scene.js', 'pappusChain/src/pappus.glsl', 'glassStudio.js']
        : name === 'e7Book' ? ['e7Milnor/src/value.glsl', 'e7Milnor/src/distance.glsl', 'e7Milnor/src/pages.glsl', 'glassStudio.js']
        : ['openBook', 'openBookPage'].includes(name) ? ['openBook/src/book.js']
        : name === 'schottkyTide' ? ['schottkyTide/src/tide.glsl', 'glassStudio.js']
        : ['schottkyRankTwo', 'schottkyRankTwoDetail'].includes(name) ? ['schottkyRankTwo/src/orbit.js', 'schottkyRankTwo/src/group.glsl', 'glassStudio.js']
        : name === 'octahedralInversions' ? ['octahedralInversions/src/orbit.glsl']
        : ['tetrahedralInversions', 'icosahedralInversions', 'trefoilInversions', 'inversions24'].includes(name) ? ['spatialOrbit.js', 'spatialOrbit.glsl']
        : name === 'trefoilLimit' ? ['spatialOrbit.js', 'spatialOrbit.glsl']
        : name === 'trefoilLimitDetail' ? ['trefoilLimit/src/scene.js', 'spatialOrbit.js', 'spatialOrbit.glsl']
        : name === 'trefoilPearlDetail' ? ['trefoilPearls/src/scene.js', 'wildTrefoil/src/necklace.js', 'wildTrefoil/src/geometry.js', 'wildTrefoil/src/pearls.glsl', 'trefoilPearls/src/levels.glsl']
        : name === 'polarDisks' ? ['polarDisks/src/disks.glsl']
        : name === 'schottkySpiralDetail' || name === 'schottkySpirals' ? ['schottkySpirals/src/orbit.js', 'schottkySpirals/src/spiral.glsl', 'glassStudio.js']
        : ['squareRoot', 'cubeRoot', 'ellipticRoot'].includes(name) ? ['complexSheets.js', 'complexSheets.glsl', 'glassStudio.js']
        : name === 'threefoldWide' ? ['threefoldCover/src/scene.js', 'complexSheets.js', 'complexSheets.glsl', 'glassStudio.js']
        : ['hopfPorcelain', 'hopfTangle'].includes(name) ? ['ceramicFibers.js']
        : ['trefoilGlass', 'solomonGlass'].includes(name) ? ['linkGlass.js', 'linkGlass.glsl', 'glassStudio.js'] : [];
    if(shared.length){
        return main + shared.map(file =>
            `<details><summary>scenes/${file}</summary><pre><code>${escape(readFileSync(path.join(root, 'scenes', file), 'utf8'))}</code></pre></details>`
        ).join('');
    }
    if(name === 'milnorGlass') return main + source(name, 'glass.glsl');
    const files = name === 'sixPoints'
        ? [[name, 'blowup.glsl']]
        : ['clebschLines', 'doubleSix'].includes(name) ? [[name, 'lines.js']] : [];
    return main + files.map(([scene, file]) =>
        `<details><summary>${scene}/src/${file}</summary>${source(scene, file)}</details>`
    ).join('');
}

function card([name, title, note, layout], index, extra){
    return `<li data-name="${name}"${layout === 'wide' ? ' class="wide"' : ''}>
        <a href="/scenes/${name}/">
            ${preview(name)}
            <small>${number(index+1)} &nbsp; / &nbsp; ${name}</small>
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
        const items = chapter.lessons.map(({name, title, summary, idea, experiment, showSettings}) => {
            const n = index++;
            if(!names.includes(name)) return '';
            return card([name, title, summary], n, `
                <button class="read" aria-haspopup="dialog" aria-label="Read lesson ${n+1} and source">Lesson &amp; source</button>
                <template>
                    <div>
                        <small>Lesson ${number(n+1)} · ${chapter.title}</small>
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
        <p>${index} JavaScript lessons. Click a picture to run a scene. Choose <strong>Lesson &amp; source</strong> for the code and an experiment to try.</p>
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

function categoryHtml({id, entries, groups}, names, archive){
    if(groups){
        const sections = groups.map(({id, title, intro, entries}) =>
            `<article id="${id}"><h2>${escape(title)}</h2>${intro ? `<p>${escape(intro)}</p>` : ''}
                ${categoryHtml({id, entries}, names, archive)}</article>`);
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
        return card(entry, i, id === 'showcase' ? '' :
            `<details><summary>View source</summary>${sceneListing(name)}</details>`);
    });
    return `<ul>${items.join('\n')}</ul>`;
}

// Each route gets just its own markup and a shared search index. The scene
// files and settings are only read on pages that actually display them.
export function galleryPage(url = '/'){
    const names = listScenes();
    const keywords = new Map();
    for(const chapter of chapters){
        for(const {name, title, summary} of chapter.lessons){
            keywords.set(name, title + ' ' + summary);
        }
    }
    const taught = new Set(keywords.keys());
    for(const [name, title, note] of archiveNotes) keywords.set(name, title + ' ' + note);
    for(const {id, groups, entries = groups?.flatMap(group => group.entries) ?? []} of categories){
        for(const [name, title, note] of entries){
            // A mathematical portrait can also appear in Showcase under another title.
            keywords.set(name, [keywords.get(name), title, note].filter(Boolean).join(' '));
            if(id !== 'showcase') taught.add(name);
        }
    }
    const archive = names.filter(name => !taught.has(name));
    const index = names.map(name => [name, previewPath(name), keywords.get(name) ?? '']);
    const pathName = url.split('?')[0].replace(/\/index\.html$/, '/').replace(/^\/|\/$/g, '');
    const collection = pathName === 'examples' ? 'materials' : pathName === 'mathematics' ? 'math' : pathName;
    const page = pathName === 'archive'
        ? {id: 'archive', label: 'Archive', title: 'Scene archive'}
        : categories.find(c => c.id === collection);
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

// Include old collection URLs so existing bookmarks still work.
export const galleryRoutes = ['', ...categories.map(c => c.id), 'archive', 'examples', 'mathematics'];

export function galleryHtml(template, url){
    const page = galleryPage(url);
    return template.replace('<!-- PAGE TITLE -->', page.title)
        .replace('<!-- HEADER -->', () => page.header)
        .replace('<!-- GALLERY -->', () => page.html);
}
