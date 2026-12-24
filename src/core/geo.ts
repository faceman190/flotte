import * as THREE from 'three';

/** Geometrien zu einer zusammenfassen (alle brauchen Position, Normale, UV und Index). Die Teile werden freigegeben. */
export function mergeGeos(list: THREE.BufferGeometry[]) {
  // kleine Zusammenführung ohne Zusatzmodul (alle Teile haben dieselben Attribute: Position, Normale, UV, Index)
  let nv = 0, ni = 0;
  for (const g of list) { nv += g.attributes.position.count; ni += g.index!.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = new Uint32Array(ni);
  let ov = 0, oi = 0;
  for (const g of list) {
    pos.set(g.attributes.position.array as Float32Array, ov * 3); nor.set(g.attributes.normal.array as Float32Array, ov * 3); uv.set(g.attributes.uv.array as Float32Array, ov * 2);
    const ix = g.index!.array; for (let k = 0; k < ix.length; k++) idx[oi + k] = ix[k] + ov;
    ov += g.attributes.position.count; oi += ix.length; g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  out.setIndex(new THREE.BufferAttribute(idx, 1)); out.computeBoundingSphere();
  return out;
}
