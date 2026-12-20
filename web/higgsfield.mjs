// MIT © 2026 Higgsfield AI. See HIGGSFIELD-LICENSE.txt.
// Extracted from higgsfield-video-engineer, engine/src/geom.mjs.
// Geometry helpers: procedural primitives, transforms, merging, three.js BufferGeometry adapter.
// A mesh is { positions: Float32Array, normals?: Float32Array, uvs?: Float32Array, indices: Uint32Array, slots?: Uint32Array }
// (slots = per-face material slot; normals of length 0 or all-zero => flat shading from geometric normals).

const F = (a) => new Float32Array(a);

function build(pos, nrm, uv, idx, slots) {
  return { positions: F(pos), normals: F(nrm), uvs: F(uv), indices: new Uint32Array(idx), slots: slots ? new Uint32Array(slots) : undefined };
}

export function torus(R = 1, r = 0.25, { segments = 128, sides = 48 } = {}) {
  const pos = [], nrm = [], uv = [], idx = [];
  for (let i = 0; i <= segments; i++) {
    const u = (i / segments) * Math.PI * 2;
    for (let j = 0; j <= sides; j++) {
      const v = (j / sides) * Math.PI * 2;
      const n = [Math.cos(u) * Math.cos(v), Math.sin(v), Math.sin(u) * Math.cos(v)];
      pos.push(Math.cos(u) * R + n[0] * r, n[1] * r, Math.sin(u) * R + n[2] * r); nrm.push(...n);
      uv.push(i / segments, j / sides);
    }
  }
  const row = sides + 1;
  for (let i = 0; i < segments; i++) for (let j = 0; j < sides; j++) {
    const a = i * row + j, b = a + row;
    idx.push(a, b, a + 1, a + 1, b, b + 1);
  }
  return build(pos, nrm, uv, idx);
}

export function quatFromEuler(deg) {
  const [x, y, z] = deg.map((d) => (d * Math.PI) / 360);
  const cx = Math.cos(x), sx = Math.sin(x), cy = Math.cos(y), sy = Math.sin(y), cz = Math.cos(z), sz = Math.sin(z);
  // q = qz * qy * qx  (X applied first)
  return [sx * cy * cz - cx * sy * sz, cx * sy * cz + sx * cy * sz, cx * cy * sz - sx * sy * cz, cx * cy * cz + sx * sy * sz];
}
export function qrot(q, v) {
  const [x, y, z, w] = q;
  const tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]);
  return [v[0] + w * tx + (y * tz - z * ty), v[1] + w * ty + (z * tx - x * tz), v[2] + w * tz + (x * ty - y * tx)];
}
export function toQuat(r) {
  if (!r) return [0, 0, 0, 1];
  if (r.length === 4) { const l = Math.hypot(...r); return r.map((x) => x / l); }
  return quatFromEuler(r);
}

/** bake a TRS transform into a copy of the mesh */
export function transform(mesh, { position = [0, 0, 0], rotation, scale = 1 } = {}) {
  const q = toQuat(rotation), s = Array.isArray(scale) ? scale : [scale, scale, scale];
  const P = new Float32Array(mesh.positions.length), N = new Float32Array(mesh.normals?.length || 0);
  for (let i = 0; i < P.length; i += 3) {
    const v = qrot(q, [mesh.positions[i] * s[0], mesh.positions[i + 1] * s[1], mesh.positions[i + 2] * s[2]]);
    P[i] = v[0] + position[0]; P[i + 1] = v[1] + position[1]; P[i + 2] = v[2] + position[2];
    if (N.length) {
      const n = qrot(q, [mesh.normals[i] / s[0], mesh.normals[i + 1] / s[1], mesh.normals[i + 2] / s[2]]);
      const l = Math.hypot(...n) || 1;
      N[i] = n[0] / l; N[i + 1] = n[1] / l; N[i + 2] = n[2] / l;
    }
  }
  return { ...mesh, positions: P, normals: N };
}
