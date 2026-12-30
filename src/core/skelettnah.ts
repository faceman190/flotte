import * as THREE from 'three';

// Genaue Figuren in der Tiefe (seit 30.12.2026, docs/ichsicht.md). Die Minen liegen bei y = TIEF, weit unter der Welt. three.js gibt der Grafikkarte
// die Knochen in Weltkoordinaten; mit 32 Bit bleiben dort nur 4 bis 8 mm Genauigkeit, und Hände und Ärmel dicht vor dem Auge wurden zackig.
// Figuren in der Tiefe rechnen deshalb von TIEF aus statt vom Nullpunkt: Knochen und Netz bekommen denselben Versatz, am Ort ändert sich nichts.
export const TIEF = -60000;
const tief = (m: THREE.Matrix4) => m.elements[13] < TIEF / 2, _m = new THREE.Matrix4(), _w = new THREE.Matrix4();
const S = THREE.Skeleton.prototype as any, N = THREE.SkinnedMesh.prototype as any, update = S.update, welt = N.updateMatrixWorld, punkt = N.applyBoneTransform;
S.update = function (this: THREE.Skeleton) {
  const b = this.bones, a = this.boneMatrices as unknown as number[]; let k = 0; while (k < b.length && !b[k]) k++;
  if (!b[k] || !tief(b[k].matrixWorld)) return update.call(this);
  for (let i = 0; i < b.length; i++) { if (b[i]) { _m.multiplyMatrices(b[i].matrixWorld, this.boneInverses[i]); _m.elements[13] -= TIEF; } else _m.copy(this.boneInverses[i]); _m.toArray(a, i * 16); }
  if (this.boneTexture) this.boneTexture.needsUpdate = true;
};
N.updateMatrixWorld = function (this: THREE.SkinnedMesh, force?: boolean) {
  welt.call(this, force);
  if (this.bindMode === THREE.AttachedBindMode && tief(this.matrixWorld)) { _w.copy(this.matrixWorld); _w.elements[13] -= TIEF; this.bindMatrixInverse.copy(_w).invert(); }
};
N.applyBoneTransform = function (this: THREE.SkinnedMesh, i: number, v: THREE.Vector3) {      // Strahlen und Hüllkugeln rechnen auf der CPU mit den echten Lagen
  if (this.bindMode !== THREE.AttachedBindMode || !tief(this.matrixWorld)) return punkt.call(this, i, v);
  _w.copy(this.bindMatrixInverse); this.bindMatrixInverse.copy(this.matrixWorld).invert(); punkt.call(this, i, v); this.bindMatrixInverse.copy(_w); return v;
};
