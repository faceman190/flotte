// Griffe der linken Hand für die Ich-Sicht rechnen (docs/ichsicht.md). Baut auf scripts/grifftest.js auf: Abstandsfeld der Waffe, echte Haut.
//   await IGR.lade(); await IGR.rechne('ka68', ['vorn','mag','hebel']); await IGR.senden()
// Lage und Drehung der Hand stehen von Hand gestellt in src/data/ichwaffen.ts; hier rückt die Handfläche nur wenige mm an die Waffe, dann
// schließt sich jeder Finger, bis seine Haut anliegt.
window.IGR = (() => {
  const I = { aus: {}, info: {} }; let T3;
  I.lade = async () => { if (!window.GT) { (0, eval)(await (await fetch('/scripts/grifftest.js')).text()); await GTbereit; } T3 = M.T3; return 1; };
  // je Lage: Spielraum der Handfläche in mm und rad, Finger, die greifen (die übrigen folgen dem Nachbarn)
  I.wie = { vorn: { weg: [10, 5, 6], dreh: 0.12 }, mag: { weg: [6, 5, 8], dreh: 0.12 }, mag_kurz: { weg: [6, 5, 6], dreh: 0.12 }, mag_trommel: { weg: [8, 8, 8], dreh: 0.15 }, hebel: { fest: true, folgt: { 0: [0.15, 0.25, 0.35, 0.45], 1: [0, 0.55, 1.05, 0.55], 2: [0, 0.70, 1.20, 0.6], 3: [0, 0.85, 1.30, 0.65], 4: [0, 0.95, 1.35, 0.7] } } };      // Haken: Zeigefinger vor dem Hebel, die anderen eingerollt
  I.loese = (id, lage) => {
    const w = IW[window.__HWD[id].modell], L = w.lagen[lage], wl = M.MA.mannyAnim().weapon, G = wl.griffL, basis = G.haltung(null), F = GT.holeFeld(id + '#ich'), o = I.wie[lage] || I.wie.vorn;
    const H0 = IS.handMatrix(L, new T3.Matrix4()); if (L.an === 'hebel') H0.premultiply(new T3.Matrix4().makeTranslation(...w.hebel.ort));
    const ml = GT.modell('l', basis), fl = o.fest ? { H: H0, x: [0, 0, 0, 0, 0, 0], e: 0 } : GT.flaeche(ml, H0, F, { weg: o.weg, dreh: o.dreh, dicht: 5, schritt: [3, 3, 3, 0.04, 0.04, 0.04] }), r = [], H = fl.H;
    r[2] = GT.finger(ml, 2, basis, H, F, 'greif'); r[1] = GT.finger(ml, 1, basis, H, F, 'greif', r[2].f); r[3] = GT.finger(ml, 3, basis, H, F, 'greif', r[2].f); r[4] = GT.finger(ml, 4, basis, H, F, 'greif', r[3].f); r[0] = GT.finger(ml, 0, basis, H, F, 'greif');
    for (const k in o.folgt || {}) { const f = o.folgt[k]; r[k].a = f.length === 2 ? r[f[0]].a.map((v, j) => (j === 1 ? v + f[1] : v)) : f; }
    const Hz = H.clone(); if (L.an === 'hebel') Hz.premultiply(new T3.Matrix4().makeTranslation(...w.hebel.ort.map(v => -v)));
    const p = new T3.Vector3(), q = new T3.Quaternion(), s = new T3.Vector3(); Hz.decompose(p, q, s);
    return { d: [...p.toArray(), ...q.toArray(), ...r.flatMap(x => x.a)].map(x => +x.toFixed(4)), info: { weg: fl.x.map(x => +x.toFixed(2)), tief: r.map(x => +(-x.t).toFixed(1)), spalt: r.map(x => x.sp.map(y => +y.toFixed(1)).join('/')) } };
  };
  /** haut: 0 bloß, 1 Handschuh (muss gerade getragen werden) */
  I.rechne = (id, lagen, haut) => { const m = window.__HWD[id].modell, Z = (IG[m] ||= {}); for (const n of lagen) { const x = I.loese(id, n); (Z[n] ||= [])[haut] = x.d; I.info[n + haut] = x.info; } IS.ichNeu(); return I.info; };
  /** Tabelle als Text für src/data/ichgriffe.ts */
  I.text = () => JSON.stringify(IG);
  return I;
})();
