// Each key is a gallery scene. Its earlier versions stay available by name
// and direct link, and return to the archive if the selection changes.
export const predecessors = {
    // Getting Started
    booleanForms: ['booleanStudy', 'csgCube'],
    hingedBook: ['localTransforms'],
    paintFinish: ['lacquerGloss'],
    vaseGlazes: ['plainEnamel', 'customFinish'],
    chooseEnvironment: ['studio', 'windowLight'],
    lensFocus: ['lenses'],
    fogBeam: ['fog'],

    // Shapes
    elementaryShapes: ['basicSolids', 'extendedPrimitives', 'primitives'],
    polyhedronStudy: ['platonicSolids', 'polyhedra'],
    twistedExtrusions: ['bendTwist'],
    planeProfiles: ['profiles'],
    gridDomains: ['transform'],
    workedCopper: ['modifierStudy', 'modifierWorkshop'],
    engravedMedals: ['engravingStudy'],
    sandstoneWear: ['stoneWear'],
    porcelainFracture: ['fractureStudy'],

    // Materials
    materialPortrait: ['finishWorkshop', 'materialPlates', 'materialTrefoils', 'materialWorkshop'],
    walnutLayers: ['grainDetail', 'woodSlab'],
    slateRelief: ['stoneSlab'],
    porcelainTeacup: ['porcelainStudy', 'satinPorcelain'],
    glazeRecipe: ['customRecipe'],
    colorGradient: ['customColor'],
    coordinateGrid: ['checkerSurface'],
    coloredPencils: ['twoTone'],
    prismSpectrum: ['prism'],
    indexCubes: ['blackholeCube'],

    // Math
    graphInfall: ['graphHorizon', 'blackholeGraph'],
    blackholeTrio: ['blackholePair'],
    barthCloseup: ['barthSextic'],
    clebschPortrait: ['clebsch'],
    octicCrystal: ['endrassOctic'],
    romanJade: ['steinerRP2'],
    togliattiWood: ['togliattiQuintic'],
    kummerNodes: ['kummerMarble', 'kummerPorcelain'],
    catenoidAndHelicoid: ['catenoidHelicoidStudy'],
    costa: ['costaDetail'],
    enneper: ['enneperMarble', 'enneperStar'],
    gyroidLabyrinths: ['gyroid', 'gyroidSphere', 'pastelGyroid'],
    schwarzP: ['periodicSurfaces'],
    scherkPair: ['scherk'],
    trefoilGlass: ['glassTrefoil', 'glassTrefoilDetail'],
    solomonGlass: ['solomonLink'],
    hopfPorcelain: ['hopfFibers'],
    openBookPage: ['trefoilPage'],
    e7Book: ['e7GlassBook'],
    threefoldWide: ['threefoldCover'],

    // Showcase
    winterBar: ['limoncello'],
    pendantBulbs: ['filamentBar'],
    negroniForTwo: ['negroniForOne'],
    celadonStack: ['stackedBowls'],
};

export function archiveScenes(names, featured){
    const hidden = new Set(featured);
    for(const name of names){
        if(!featured.has(name)) continue;
        for(const earlier of predecessors[name] ?? []) hidden.add(earlier);
    }
    return names.filter(name => !hidden.has(name));
}
