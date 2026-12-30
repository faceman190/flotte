// Griffe der linken Hand für die Ich-Sicht rechnen (docs/ichsicht.md). Baut auf scripts/grifftest.js auf: Abstandsfeld der Waffe, echte Haut.
//   await IGR.lade(); await IGR.rechne('ka68', ['vorn','mag','hebel']); await IGR.senden()
// Lage und Drehung der Hand stehen von Hand gestellt in src/data/ichwaffen.ts; hier rückt die Handfläche nur wenige mm an die Waffe, dann
// schließt sich jeder Finger, bis seine Haut anliegt.
window.IGR = (() => {
  const I = { aus: {}, info: {} }; let T3;
  I.lade = async () => { if (!window.GT) { (0, eval)(await (await fetch('/scripts/grifftest.js')).text()); await GTbereit; } T3 = M.T3; return 1; };
  // je Lage: Spielraum der Handfläche in mm und rad, Finger, die greifen (die übrigen folgen dem Nachbarn)
  I.wie = { griff: { weg: [7, 6, 6], dreh: 0.14, suche: { von: [-3, -5, -4, -0.12, -0.12, -0.12], bis: [8, 5, 8, 0.12, 0.12, 0.12], mal: 60, beste: 2 } }, vorn: { weg: [8, 8, 8], dreh: 0.2, suche: { von: [-6, -8, -3, -0.15, -0.15, -0.15], bis: [6, 4, 7, 0.15, 0.15, 0.15], mal: 60, beste: 2 } }, mag: { weg: [6, 5, 8], dreh: 0.12 }, mag_kurz: { weg: [6, 5, 6], dreh: 0.12 }, mag_trommel: { weg: [8, 8, 8], dreh: 0.15 }, hebel: { fest: true, folgt: { 0: [0.15, 0.25, 0.35, 0.45], 1: [0, 0.55, 1.05, 0.55], 2: [0, 0.70, 1.20, 0.6], 3: [0, 0.85, 1.30, 0.65], 4: [0, 0.95, 1.35, 0.7] } } };      // Haken: Zeigefinger vor dem Hebel, die anderen eingerollt
  // Lagen, die für eine Haut (0 bloß, 1 Handschuh) von ichwaffen.ts abweichen: von der gelungenen Lage der anderen Haut aus, mit engem Spielraum
  I.eigen = { 'vorn_ka68#k0': { bei: [0.2178, 0.0203, 0.0694], finger: [0.5997, -0.7491, -0.2814], flaeche: [-0.1925, -0.4763, 0.8579], daumen: { ziel: [0.252, 0.045, 0.094], zug: 0.6 }, wie: { weg: [5, 5, 5], dreh: 0.12, suche: { von: [-3, -3, -2, -0.06, -0.06, -0.06], bis: [3, 3, 4, 0.06, 0.06, 0.06], mal: 40, beste: 3 } } } };
  I.loese = (id, lage, haut) => {
    const w = IW[window.__HWD[id].modell], L0 = w.lagen[lage], X = I.eigen[lage + haut], L = X ? { ...L0, ...X, daumen: { ...L0.daumen, ...X.daumen } } : L0, wl = M.MA.mannyAnim().weapon, G = wl.griffL, basis = G.haltung(null), o = X?.wie || I.wie[lage] || I.wie.vorn;
    let F = GT.holeFeld(id + '#ich'); const H0 = IS.handMatrix(L, new T3.Matrix4()); if (L.an === 'hebel') H0.premultiply(new T3.Matrix4().makeTranslation(...w.hebel.ort));
    if (L.rechts) return I.rechts(L, wl, F, H0, o);
    if (L.daumen?.glatt) F = GT.glatt(F, L.daumen.glatt);
    const ml = GT.modell('l', basis), fl = o.fest ? { H: H0, x: [0, 0, 0, 0, 0, 0], e: 0 } : GT.flaeche(ml, H0, F, { weg: o.weg, dreh: o.dreh, dicht: 5, schritt: [3, 3, 3, 0.04, 0.04, 0.04], ...(L.daumen && o.suche ? { ...o.suche, finger: H => GT.guete(ml, basis, H, F, [1, 2, 3, 4], false) + GT.daumen(ml, basis, H, F, { ...L.daumen, grob: true, start: I.START }).e } : {}) }), r = [], H = fl.H;
    r[2] = GT.finger(ml, 2, basis, H, F, 'greif'); r[1] = GT.finger(ml, 1, basis, H, F, 'greif', r[2].f); r[3] = GT.finger(ml, 3, basis, H, F, 'greif', r[2].f); r[4] = GT.finger(ml, 4, basis, H, F, 'greif', r[3].f); r[0] = L.daumen ? GT.daumen(ml, basis, H, F, L.daumen) : GT.finger(ml, 0, basis, H, F, 'greif');
    for (const k in o.folgt || {}) { const f = o.folgt[k]; r[k].a = f.length === 2 ? r[f[0]].a.map((v, j) => (j === 1 ? v + f[1] : v)) : f; }
    const Hz = H.clone(); if (L.an === 'hebel') Hz.premultiply(new T3.Matrix4().makeTranslation(...w.hebel.ort.map(v => -v)));
    const p = new T3.Vector3(), q = new T3.Quaternion(), s = new T3.Vector3(); Hz.decompose(p, q, s);
    return { d: [...p.toArray(), ...q.toArray(), ...r.flatMap(x => x.a.slice(0, 4)), r[0].a[4] || 0].map(x => +x.toFixed(4)), info: { weg: fl.x.map(x => +x.toFixed(2)), tief: r.map(x => +(-x.t).toFixed(1)), spalt: r.map(x => x.sp.map(y => +y.toFixed(1)).join('/')) } };
  };
  I.START = [[-0.3, 0.3, 0.4, 0.4, 0], [0.3, 0.3, 0.4, 0.4, 0], [-0.8, 0.2, 0.3, 0.3, 0.8], [0.8, 0.2, 0.3, 0.3, -0.8], [0.6, 0, 0, 0.1, 1.25]];
  // rechte Hand am Pistolengriff: Handfläche anlegen, drei Finger schließen, Daumen links herum, Zeigefinger am Abzug und daneben
  I.rechts = (L, wl, F, H0, o) => { const G = wl.griffR, basis = G.haltung(null), m = GT.modell('r', basis), D = { ...L.daumen, grob: true, start: I.START }, such = L.suche || o.suche,
      fl = GT.flaeche(m, H0, F, { weg: o.weg, dreh: o.dreh, dicht: 5, schritt: [3, 3, 3, 0.05, 0.05, 0.05], ...(such ? { ...such, finger: H => GT.guete(m, basis, H, F, [1, 2, 3, 4], true) + (o.daumen ?? 1) * GT.daumen(m, basis, H, F, D).e } : {}) }), H = fl.H, r = [];
    r[2] = GT.finger(m, 2, basis, H, F, 'greif'); r[3] = GT.finger(m, 3, basis, H, F, 'greif', r[2].f); r[4] = GT.finger(m, 4, basis, H, F, 'greif', r[3].f); r[0] = GT.daumen(m, basis, H, F, L.daumen); r[1] = GT.finger(m, 1, basis, H, F.zeige || F, 'kuppe'); const abz = GT._ziel, r2 = L.zeige ? GT.daumen(m, basis, H, F, { eng: [0.05, 0.3, 0.8], zug: 0.3, ...L.zeige, finger: 1, start: [[0, 0, 0, 0, 0], [0, 0.5, 0, 0, 0], [0, -0.3, 0, 0, 0]] }) : GT.finger(m, 1, basis, H, F, 'nah');
    const p = new T3.Vector3(), q = new T3.Quaternion(), s = new T3.Vector3(); H.decompose(p, q, s);
    return { d: [...p.toArray(), ...q.toArray(), ...r.flatMap(x => x.a.slice(0, 4)), ...r2.a.slice(0, 4), r[0].a[4]].map(x => +x.toFixed(4)), info: { weg: fl.x.map(x => +x.toFixed(2)), abzug: abz && +abz.toFixed(1), daumen: +r[0].ziel.toFixed(1), tief: [...r, r2].map(x => +(-x.t).toFixed(1)), spalt: r.map(x => x.sp.map(y => +y.toFixed(1)).join('/')) } }; };
  /** haut: 0 bloß, 1 Handschuh (muss gerade getragen werden) */
  I.rechne = (id, lagen, haut) => { const m = window.__HWD[id].modell, Z = (IG[m] ||= {}); for (const n of lagen) { const x = I.loese(id, n, haut); (Z[n] ||= [])[haut] = x.d; I.info[n + haut] = x.info; } IS.ichNeu(); return I.info; };
  /** Tabelle als Text für src/data/ichgriffe.ts */
  I.text = () => JSON.stringify(IG);
  return I;
})();
