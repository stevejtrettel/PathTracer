import {complexSheets} from '../../shared/covers/complexSheets.js';
import {portrait} from '../../shared/covers/threefold.js';

// Each loop around either branch point of w³ = z² − 1 cycles all three sheets.
export default complexSheets({...portrait, extent: 7.5});
