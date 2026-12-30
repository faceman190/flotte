// Griffe der linken Hand für die Ich-Sicht rechnen (docs/ichsicht.md). Baut auf scripts/grifftest.js auf: Abstandsfeld der Waffe, echte Haut.
//   await IGR.lade(); await IGR.rechne('ka68', ['vorn','mag','hebel']); await IGR.senden()
// Lage und Drehung der Hand stehen von Hand gestellt in src/data/ichwaffen.ts; hier rückt die Handfläche nur wenige mm an die Waffe, dann
// schließt sich jeder Finger, bis seine Haut anliegt.
window.IGR = (() => {
  const I = { aus: {}, info: {} }; let T3;
  I.lade = async () => { if (!window.GT) { (0, eval)(await (await fetch('/scripts/grifftest.js')).text()); await GTbereit; } T3 = M.T3; return 1; };
  // je Lage: Spielraum der Handfläche in mm und rad, Finger, die greifen (die übrigen folgen dem Nachbarn)
  I.wie = { griff: { weg: [7, 6, 6], dreh: 0.14, suche: { von: [-3, -5, -4, -0.12, -0.12, -0.12], bis: [8, 5, 8, 0.12, 0.12, 0.12], mal: 60, beste: 2 } }, vorn: { weg: [8, 8, 8], dreh: 0.2, suche: { von: [-6, -8, -3, -0.15, -0.15, -0.15], bis: [6, 4, 7, 0.15, 0.15, 0.15], mal: 60, beste: 2 } }, mag: { weg: [6, 5, 8], dreh: 0.12 }, mag_kurz: { weg: [6, 5, 6], dreh: 0.12 }, mag_trommel: { weg: [8, 8, 8], dreh: 0.15 }, hebel_: 0, hebel: { fest: true, folgt: { 0: [0.15, 0.25, 0.35, 0.45], 1: [0, 0.55, 1.05, 0.55], 2: [0, 0.70, 1.20, 0.6], 3: [0, 0.85, 1.30, 0.65], 4: [0, 0.95, 1.35, 0.7] } } };      // Haken: Zeigefinger vor dem Hebel, die anderen eingerollt
  // Lagen, die für eine Haut (0 bloß, 1 Handschuh) von ichwaffen.ts abweichen: von der gelungenen Lage der anderen Haut aus, mit engem Spielraum
  const G0 = { finger: [0.7451, -0.6669, -0.0079], flaeche: [-0.1907, -0.2244, 0.9557] }, eng = { weg: [5, 5, 6], dreh: 0.08, suche: { von: [-3, -3, -3, -0.05, -0.05, -0.05], bis: [3, 3, 5, 0.05, 0.05, 0.05], mal: 40, beste: 3 } };
  I.wie.hebel_r = I.wie.hebel; delete I.wie.hebel_;
  // Pistolengriffe der modernen Waffen sind auf 2 mm gleich geformt: von der abgenommenen Hand der KA-68 aus, nur fein angepasst
  I.wieNah = { weg: [4, 4, 4], dreh: 0.06, suche: { von: [-3, -3, -3, -0.03, -0.03, -0.03], bis: [3, 3, 3, 0.03, 0.03, 0.03], mal: 24, beste: 2 } };
  I.wieKa = { weg: [6, 5, 6], dreh: 0.08, suche: { von: [-4, -3, -4, -0.05, -0.05, -0.05], bis: [9, 3, 6, 0.05, 0.05, 0.05], mal: 40, beste: 2 } };
  I.eigen = { vorn0: { bei: [0.2395, 0.0135, 0.0696], ...G0, wie: eng }, 'vorn_ka68#k1': { bei: [0.1925, 0.0135, 0.0696], ...G0, wie: eng }, 'vorn_ka68#k0': { bei: [0.2095, 0.0215, 0.0690], ...G0, wie: eng } };
  I.loese = (id, lage, haut) => {
    const w = IW[window.__HWD[id].modell], L0 = w.lagen[lage], X = I.eigen[lage + haut], L = X ? { ...L0, ...X, daumen: { ...L0.daumen, ...X.daumen } } : L0, wl = M.MA.mannyAnim().weapon, G = L0.rechts ? wl.griffR : wl.griffL, basis = G.haltung(null), g1 = haut === 0 && w !== IW.KA68 && IG[window.__HWD[id].modell.replace(/L$/, '')]?.[lage]?.[1], o0 = X?.wie || L.wie || I.wie[lage] || I.wie.vorn, o = g1 && !o0.fest ? { ...o0, ...I.wieNah } : o0;      // bloße Hand: von der fertigen Hand mit Handschuh aus, nur wenige mm
    let F = L.nur ? I.feldNur(id, L.nur) : GT.holeFeld(id + '#ich'); if (L.mit === 'rechts') F = I.mitRechts(id, F, haut); const H0 = IS.handMatrix(L, new T3.Matrix4()); if (g1) H0.compose(new T3.Vector3(...g1.slice(0, 3)), new T3.Quaternion(...g1.slice(3, 7)).normalize(), new T3.Vector3(1, 1, 1)); if (L.an === 'hebel') H0.premultiply(new T3.Matrix4().makeTranslation(...w.hebel.ort));
    if (L.xs && !I.kein) { let b = null; I.kein = true; try { for (const x of L.xs) { const w2 = w.lagen[lage]; w.lagen[lage] = { ...w2, bei: [w2.bei[0] + x, w2.bei[1], w2.bei[2]], ...(w2.daumen ? { daumen: { ...w2.daumen, ziel: [w2.daumen.ziel[0] + x, w2.daumen.ziel[1], w2.daumen.ziel[2]] } } : {}) }; let r; try { r = I.loese(id, lage, haut); } finally { w.lagen[lage] = w2; } if (!b || r.info.e < b.info.e) { b = r; b.info.xs = x; } } } finally { I.kein = false; } return b; }
    if (lage.startsWith('griff')) { if (g1) return I.rechts(L, wl, F, H0, o); const k = IG.KA68?.griff?.[haut], ka = IW.KA68.lagen.griff; if (k && w !== IW.KA68 && L.bei === ka.bei) return I.rechts(L, wl, F, new T3.Matrix4().compose(new T3.Vector3(...k.slice(0, 3)).add(new T3.Vector3(...(L.ab || [0, 0, 0]))), new T3.Quaternion(...k.slice(3, 7)).normalize(), new T3.Vector3(1, 1, 1)), I.wieKa); return I.rechts(L, wl, F, H0, o); }
    if (L.daumen?.glatt) F = GT.glatt(F, L.daumen.glatt);
    const ml = GT.modell(L.rechts ? 'r' : 'l', basis), fl = o.fest ? { H: H0, x: [0, 0, 0, 0, 0, 0], e: 0 } : GT.flaeche(ml, H0, F, { weg: o.weg, dreh: o.dreh, dicht: 5, schritt: [3, 3, 3, 0.04, 0.04, 0.04], ...(L.daumen && o.suche ? { ...o.suche, finger: H => GT.guete(ml, basis, H, F, [1, 2, 3, 4], false) + GT.daumen(ml, basis, H, F, { ...L.daumen, grob: true, start: I.START }).e } : {}) }), r = [], H = fl.H;
    r[2] = GT.finger(ml, 2, basis, H, F, 'greif'); r[1] = GT.finger(ml, 1, basis, H, F, 'greif', r[2].f); r[3] = GT.finger(ml, 3, basis, H, F, 'greif', r[2].f); r[4] = GT.finger(ml, 4, basis, H, F, 'greif', r[3].f); r[0] = L.daumen ? GT.daumen(ml, basis, H, F, L.daumen) : GT.finger(ml, 0, basis, H, F, 'greif');
    for (const k in o.folgt || {}) { const f = o.folgt[k]; r[k].a = f.length === 2 ? r[f[0]].a.map((v, j) => (j === 1 ? v + f[1] : v)) : f; }
    const Hz = H.clone(); if (L.an === 'hebel') Hz.premultiply(new T3.Matrix4().makeTranslation(...w.hebel.ort.map(v => -v)));
    const p = new T3.Vector3(), q = new T3.Quaternion(), s = new T3.Vector3(); Hz.decompose(p, q, s);
    return { d: [...p.toArray(), ...q.toArray(), ...r.flatMap(x => x.a.slice(0, 4)), r[0].a[4] || 0].map(x => +x.toFixed(4)), info: { e: +fl.e.toFixed(0), weg: fl.x.map(x => +x.toFixed(2)), tief: r.map(x => +(-x.t).toFixed(1)), spalt: r.map(x => x.sp.map(y => +y.toFixed(1)).join('/')) } };
  };
  /** Abstandsfeld einzelner Teile des Modells (Magazin in der Hand, Patronen) */
  const nurF = new Map(); I.feldNur = (id, namen) => { const k = id + namen; if (nurF.has(k)) return nurF.get(k); const m = M.MA.mannyAnim().weapon.mount, weg = []; m.traverse(o => { if (!o.isMesh || !o.visible) return; for (let q = o; q && q !== m; q = q.parent) if (namen.includes(q.name)) return; weg.push(o); o.visible = false; }); try { const F = GT.feld(GT.dreiecke()); nurF.set(k, F); return F; } finally { weg.forEach(o => { o.visible = true; }); } };
  /** Waffe und rechte Hand zusammen (linke Hand an der Pistole); rechnet mit dem schon bestimmten Griff der rechten */
  I.mitRechts = (id, F, haut) => { const wl = M.MA.mannyAnim().weapon, d = IG[window.__HWD[id].modell].griff[haut], b = wl.griffR.haltung(null), m = GT.modell('r', b), H = new T3.Matrix4().compose(new T3.Vector3(...d.slice(0, 3)), new T3.Quaternion(...d.slice(3, 7)).normalize(), new T3.Vector3(1, 1, 1)); const f = GT.handFeld(m, H, [0, 1, 2, 3, 4].map(i => ({ a: i ? d.slice(7 + 4 * i, 11 + 4 * i) : [...d.slice(7, 11), d[31] || 0] })), b); return { ...F, at: (x, y, z) => Math.min(F.at(x, y, z), f.at(x, y, z)) }; };
  I.START = [[-0.3, 0.3, 0.4, 0.4, 0], [0.3, 0.3, 0.4, 0.4, 0], [-0.8, 0.2, 0.3, 0.3, 0.8], [0.8, 0.2, 0.3, 0.3, -0.8], [0.6, 0, 0, 0.1, 1.25]];
  // rechte Hand am Pistolengriff: Handfläche anlegen, drei Finger schließen, Daumen links herum, Zeigefinger am Abzug und daneben
  I.rechts = (L, wl, F, H0, o) => { const G = wl.griffR, basis = G.haltung(null), m = GT.modell('r', basis), D = { ...L.daumen, grob: true, start: I.START }, such = L.suche || o.suche,
      fl = GT.flaeche(m, H0, F, { weg: o.weg, dreh: o.dreh, dicht: 5, schritt: [3, 3, 3, 0.05, 0.05, 0.05], ...(such ? { ...such, finger: H => GT.guete(m, basis, H, F, [1, 2, 3, 4], true) + (o.daumen ?? 1) * GT.daumen(m, basis, H, F, D).e } : {}) }), H = fl.H, r = [];
    r[2] = GT.finger(m, 2, basis, H, F, 'greif'); r[3] = GT.finger(m, 3, basis, H, F, 'greif', r[2].f); r[4] = GT.finger(m, 4, basis, H, F, 'greif', r[3].f); r[0] = GT.daumen(m, basis, H, F, L.daumen); r[1] = GT.finger(m, 1, basis, H, F.zeige || F, 'kuppe'); const abz = GT._ziel, r2 = L.zeige ? GT.daumen(m, basis, H, F, { eng: [0.05, 0.3, 0.8], zug: 0.3, ...L.zeige, finger: 1, start: [[0, 0, 0, 0, 0], [0, 0.5, 0, 0, 0], [0, -0.3, 0, 0, 0]] }) : GT.finger(m, 1, basis, H, F, 'nah');
    const p = new T3.Vector3(), q = new T3.Quaternion(), s = new T3.Vector3(); H.decompose(p, q, s);
    return { d: [...p.toArray(), ...q.toArray(), ...r.flatMap(x => x.a.slice(0, 4)), ...r2.a.slice(0, 4), r[0].a[4]].map(x => +x.toFixed(4)), info: { e: +fl.e.toFixed(0), weg: fl.x.map(x => +x.toFixed(2)), abzug: abz && +abz.toFixed(1), daumen: +r[0].ziel.toFixed(1), tief: [...r, r2].map(x => +(-x.t).toFixed(1)), spalt: r.map(x => x.sp.map(y => +y.toFixed(1)).join('/')) } }; };
  /** haut: 0 bloß, 1 Handschuh (muss gerade getragen werden) */
  I.rechne = (id, lagen, haut) => { const m = window.__HWD[id].modell.replace(/L$/, ''), Z = (IG[m] ||= {}); for (const n of lagen) { const x = I.loese(id, n, haut); (Z[n] ||= [])[haut] = x.d; I.info[n + haut] = x.info; } IS.ichNeu(); return I.info; };
  /** Tabelle als Text für src/data/ichgriffe.ts */
  I.text = () => JSON.stringify(IG);
  return I;
})();
