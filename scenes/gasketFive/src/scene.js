import {glsl} from '../../../js/scenegen/index.js';
import {gasketStudy} from '../../shared/packings/gasket.js';

// At zero shift the inversion sphere meets each cube face at π/5.
export default gasketStudy({r2: glsl`6.0 - 2.0*sqrt(5.0)`});
