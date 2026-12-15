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
        title: 'Mathematical objects', summary: 'Find the nodes of the Barth sextic.',
        groups: [
            {id: 'algebraic-surfaces', title: 'Algebraic surfaces', entries: [
                ['barthCloseup', 'Barth sextic', 'Walnut spheres mark the 50 finite nodes of the sextic. Five frame the opening in the lapis. Set Node radius to zero to see where the tips meet.'],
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
        <div class="directory">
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
            `<details><summary>View source</summary>${source(name, sceneSource(name))}</details>`);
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
            keywords.set(name, title + ' ' + note);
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
