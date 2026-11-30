# Wisent: neue Einrichtung vorn auf der Brücke (wird von wis_kit.py in build() nach wis_bruecke.py ausgeführt).
# Wunsch des Nutzers (30.11.2026): die begehbare Brücke an die Ich-Sicht angleichen. Gebaut wird mit denselben Funktionen wie die Ich-Sicht
# (../cockpit/cp_wisent.py: Flugpulte, Sitze, Steuerhörner, Schubgriffe, Mittelkonsole, Deckenpaneel, Seitenkonsolen, Boden, Wände), in deren
# eigenem Namensraum. wis_bruecke.py lässt dafür das alte Hauptpult, Mittelpult, die Deckenkonsole und die Pilotensitze weg (NEUES_COCKPIT).
# Koordinaten: cp_wisent baut in Bau-Koordinaten (X rechts, Y vorn, Z oben, Mitte des Spielmodells). Der unterste Rahmen bildet sie auf diesen
# Baukasten ab (X vorn, Y Backbord): x = Y + 1,3276, y = −X, z = Z + 10,1725.
# Materialien „CP …“ (Angaben in m['cp']) exportiert wis_export.py mit der Kennung „ ~cp“; in der Ich-Sicht blendet das Spiel sie aus und zeigt
# WisentCockpit.glb (gebackenes Licht). Das Sichtgerät (Schirm Holo) und die eigene Decke (himmel) gibt es nur in der Ich-Sicht.
_cpw = os.path.join(HERE_W, '..', 'cockpit', 'cp_wisent.py')
CPW = {'__name__': 'cp_wisent', '__file__': _cpw}
exec(compile(open(_cpw, encoding='utf-8').read(), _cpw, 'exec'), CPW)
CPW['STAPEL'][0] = Matrix(((0, 1, 0, 1.3276), (-1, 0, 0, 0), (0, 0, 1, 10.1725), (0, 0, 0, 1)))
def _cockpit_einbauen():
    c = CPW; mat = c['mat']
    c['stil_materialien'](akzent=(0.32, 0.016, 0.01), kalt=(0.85, 0.93, 1.0), warm=(1.0, 0.72, 0.45))
    mat('Formteil weiss', (0.55, 0.56, 0.57), 0.0, 0.36); mat('Formteil grau', (0.11, 0.115, 0.12), 0.35, 0.42)
    mat('Formteil boden', (0.03, 0.032, 0.036), 0.55, 0.42); mat('Fuge', (0.02, 0.021, 0.024), 0.2, 0.7)
    for n in ('Systeme', 'Lage', 'Antrieb', 'Band', 'Energie', 'Funk', 'Funk2', 'Karte', 'Schiff', 'Fracht', 'Ziel'):
        mat('Schirm ' + n, (0.0, 0.0, 0.0), 0.0, 0.2, (0.45, 0.75, 1.0), 2.0)
    coll = bpy.data.collections.new('Cockpit Wisent'); bpy.context.scene.collection.children.link(coll)
    with c['Platz'](c['O']):
        for px, s in ((-c['PX'], 1), (c['PX'], -1)):
            c['flugpult'](px, s, px < 0); c['sitz_wisent'](px, s); c['seitenkonsole'](px, s)
            c['steuerhorn'](px, 0); c['schubgriff']((px + s * 0.37, 0.28, -0.585), s, 0)
        c['mittelkonsole'](); c['deckenpaneel'](); c['decke_vorn'](); c['boden'](); c['waende']()
    obs = c['SAM'].fertig(coll, 'cpw')
    return sum(len(o.data.polygons) for o in obs)
ANCH['cockpit_flaechen'] = _cockpit_einbauen()
