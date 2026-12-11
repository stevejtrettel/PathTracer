// Trimmed copy of three.js's Matrix3 (https://github.com/mrdoob/three.js —
// MIT License, Copyright 2010-2023 three.js authors). Only the methods this
// project actually calls are kept; their implementations are verbatim.
// Storage is column-major in .elements; set() takes row-major arguments.

class Matrix3 {

	constructor() {

		this.elements = [

			1, 0, 0,
			0, 1, 0,
			0, 0, 1

		];

	}

	set( n11, n12, n13, n21, n22, n23, n31, n32, n33 ) {

		const te = this.elements;

		te[ 0 ] = n11; te[ 1 ] = n21; te[ 2 ] = n31;
		te[ 3 ] = n12; te[ 4 ] = n22; te[ 5 ] = n32;
		te[ 6 ] = n13; te[ 7 ] = n23; te[ 8 ] = n33;

		return this;

	}

	clone() {

		return new this.constructor().fromArray( this.elements );

	}

	fromArray( array, offset = 0 ) {

		for ( let i = 0; i < 9; i ++ ) {

			this.elements[ i ] = array[ i + offset ];

		}

		return this;

	}

	makeRotationAxis( axis, angle ) {

		const c = Math.cos( angle );
		const s = Math.sin( angle );
		const t = 1 - c;
		const x = axis.x, y = axis.y, z = axis.z;
		const tx = t * x, ty = t * y;

		return this.set(

			tx * x + c,     tx * y - s * z, tx * z + s * y,
			tx * y + s * z, ty * y + c,     ty * z - s * x,
			tx * z - s * y, ty * z + s * x, t * z * z + c

		);

	}

	// load a 9-element row-major array (the format settings.js saves)
	fromRowMajor( a ) {

		return this.set(
			a[ 0 ], a[ 1 ], a[ 2 ],
			a[ 3 ], a[ 4 ], a[ 5 ],
			a[ 6 ], a[ 7 ], a[ 8 ]
		);

	}

	multiply( m ) {

		return this.multiplyMatrices( this, m );

	}

	premultiply( m ) {

		return this.multiplyMatrices( m, this );

	}

	multiplyMatrices( a, b ) {

		const ae = a.elements;
		const be = b.elements;
		const te = this.elements;

		const a11 = ae[ 0 ], a12 = ae[ 3 ], a13 = ae[ 6 ];
		const a21 = ae[ 1 ], a22 = ae[ 4 ], a23 = ae[ 7 ];
		const a31 = ae[ 2 ], a32 = ae[ 5 ], a33 = ae[ 8 ];

		const b11 = be[ 0 ], b12 = be[ 3 ], b13 = be[ 6 ];
		const b21 = be[ 1 ], b22 = be[ 4 ], b23 = be[ 7 ];
		const b31 = be[ 2 ], b32 = be[ 5 ], b33 = be[ 8 ];

		te[ 0 ] = a11 * b11 + a12 * b21 + a13 * b31;
		te[ 3 ] = a11 * b12 + a12 * b22 + a13 * b32;
		te[ 6 ] = a11 * b13 + a12 * b23 + a13 * b33;

		te[ 1 ] = a21 * b11 + a22 * b21 + a23 * b31;
		te[ 4 ] = a21 * b12 + a22 * b22 + a23 * b32;
		te[ 7 ] = a21 * b13 + a22 * b23 + a23 * b33;

		te[ 2 ] = a31 * b11 + a32 * b21 + a33 * b31;
		te[ 5 ] = a31 * b12 + a32 * b22 + a33 * b32;
		te[ 8 ] = a31 * b13 + a32 * b23 + a33 * b33;

		return this;

	}

	transpose() {

		let tmp;
		const m = this.elements;

		tmp = m[ 1 ]; m[ 1 ] = m[ 3 ]; m[ 3 ] = tmp;
		tmp = m[ 2 ]; m[ 2 ] = m[ 6 ]; m[ 6 ] = tmp;
		tmp = m[ 5 ]; m[ 5 ] = m[ 7 ]; m[ 7 ] = tmp;

		return this;

	}

	// (not from three.js) Snap to the nearest rotation by Gram-Schmidt on the
	// columns. Camera poses drift off orthonormal as small rotations pile up
	// (and got saved that way); the shader's sphereTrace assumes unit ray
	// directions, and a 0.04% stretch stopped camera rays 0.045 short of glass
	// spheres 12 units away. A matrix that is already a rotation comes back
	// unchanged to float32 precision. Assumes a right-handed frame (det > 0).
	orthonormalize() {

		const te = this.elements;
		let ax = te[ 0 ], ay = te[ 1 ], az = te[ 2 ];
		let bx = te[ 3 ], by = te[ 4 ], bz = te[ 5 ];

		let la = Math.hypot( ax, ay, az );
		ax /= la; ay /= la; az /= la;

		const d = ax * bx + ay * by + az * bz;
		bx -= d * ax; by -= d * ay; bz -= d * az;
		let lb = Math.hypot( bx, by, bz );
		bx /= lb; by /= lb; bz /= lb;

		te[ 0 ] = ax; te[ 1 ] = ay; te[ 2 ] = az;
		te[ 3 ] = bx; te[ 4 ] = by; te[ 5 ] = bz;
		te[ 6 ] = ay * bz - az * by;
		te[ 7 ] = az * bx - ax * bz;
		te[ 8 ] = ax * by - ay * bx;

		return this;

	}

}

export { Matrix3 };
