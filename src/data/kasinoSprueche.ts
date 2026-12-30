// =====================================================================================
// Was auf der „Feierabend“ gesprochen wird (docs/kasino.md, Aufnahmen: docs/voice/kasino.md). Ausgelöst von game/kasinoLeben.ts.
//
// Eine Zeile = ein Satz: [Regieanweisung für die Aufnahme] Text #gebaerde
//   Die Regieanweisung steht nur in der Aufnahme, nie im Spiel. #gebaerde: Name aus kasinoAkte.ts GEBAERDE, #- = keine.
// Kennung (Aufnahme v_<id>): ka_<person>_<anlass><nummer ab 1>. Neue Sätze deshalb immer ans Ende eines Anlasses, sonst passen die Aufnahmen nicht mehr.
// Regeln: kein Name und kein Geschlecht des Piloten, kein echtes Geld, Starkes nur in erfundenen Getränken, Bosse bremst rechtzeitig. Niemand überredet zum Weiterspielen oder verspricht,
// dass das Glück sich wendet; wer viel verliert, hört eher „mach Pause“.
// =====================================================================================

export type Person = 'ruben' | 'lorenz' | 'falk' | 'jaro' | 'marek' | 'bosse' | 'enzo';
export const PERSON_TAB: Record<Person, string> = { ruben: 'ka_kasse', lorenz: 'ka_preise', falk: 'ka_t1', jaro: 'ka_t2', marek: 'ka_t3', bosse: 'barmann', enzo: 'ka_r1' };

const TEXTE: Record<Person | 'gast_m' | 'gast_w' | 'durchsage', Record<string, string>> = {
  // ---------- Ruben, Markenkasse: herzlich, flink, zählt alles. Hat früher auf einem Versorger die Rationen eingeteilt ----------
  ruben: {
    hallo: `[warmly] Willkommen auf der Feierabend! Marken gibt’s bei mir, gute Laune überall. #einladen
[cheerful] Ein neues Gesicht! Schön, dass du da bist. #winken
[warmly] Komm rein, hier drin schießt niemand. Versprochen. #winken
[friendly] Hallo du. Helm ab, Schultern runter, Feierabend. #winken
[brightly] Da kommt ja jemand mit Sternenstaub an den Stiefeln. Willkommen! #einladen`,
    wieder: `[delighted] Ach, du wieder! Hat’s dir also gefallen. #winken
[warmly] Zurück und noch in einem Stück. So mag ich das. #daumen
[amused] Ich hab schon zu Bosse gesagt: Der Platz da bleibt nicht lange leer. #lachen
[friendly] Schön, dich zu sehen. Wie war der Flug? #nicken`,
    ruhe: `[quietly, counting] Hundertachtzehn, hundertneunzehn … jetzt hab ich mich verzählt. #-
[thoughtful] Früher hab ich Rationen gezählt. Marken sind schöner, da hungert keiner, wenn mal eine fehlt. #denken
[friendly] Schau dich ruhig um. Gucken kostet hier nichts. #dort_r
[softly] Hörst du die Glocke? Die hängt da oben, seit das Schiff fährt. #dort_l
[confiding] Unter uns: Der beste Platz im ganzen Schiff ist an der Bar, ganz links.
[amused] Lorenz poliert seine Vitrine dreimal am Tag. Ich zähle mit.
[cheerful] Wenn du Hunger hast, frag Bosse. Wenn du Fragen hast, frag mich.`,
    anrede: `[friendly] Was darf’s sein? Eine Marke kostet fünf Credits. #einladen
[brightly] Marken? Kommen sofort, frisch gezählt.
[warmly] Sag mir, wie viele. Und nimm nur, was du übrig hast.
[helpful] Kurz erklärt: Was du nicht verspielst, nehme ich zum selben Kurs zurück. Oder du schaust drüben bei Lorenz vorbei. #dort_r`,
    zurueck: `[cheerful] Zurück damit? Aber gern. Eins, zwei, viele … stimmt genau. #-
[warmly] Bitte sehr, deine Credits. Klug, mit vollen Taschen zu gehen. #-
[friendly] Alles da. Ich buche dir das gleich gut. #-`,
    kauf: `[cheerful] Bitte sehr, abgezählt und blank geputzt. #-
[warmly] Hier, deine Marken. Viel Spaß damit! #-
[friendly] So. Und immer schön in die Tasche mit Reißverschluss. #-
[playful] Eins, zwei, viele. Stimmt genau! #-
[warmly] Da hast du sie. Spiel dir eine schöne Pause. #-`,
    kaufviel: `[impressed] Oh, ein ganzer Turm! Pass auf, dass er nicht kippt. #-
[friendly, slightly careful] Das ist ordentlich was. Teil sie dir gut ein, ja? #-`,
    limit: `[gently] Für heute ist Schluss mit Marken. Zweihundert am Tag, das gilt für alle. #nein
[kindly] Mehr gebe ich dir heute nicht. Morgen bin ich wieder da, und du hoffentlich auch. #achsel
[warmly] Die Tagesgrenze hab ich mir nicht ausgedacht, aber ich finde sie gut. Setz dich zu Bosse.  #dort_l`,
    arm: `[kindly] Dafür reichen die Credits nicht ganz. Kein Drama, das Deck läuft nicht weg. #achsel
[gently] Behalt lieber was für Treibstoff. Ich mein das ernst. #reden`,
    uebung: `[helpful] Ohne Konto spielst du hier mit Übungsmarken. Kostet nichts, bringt nichts, macht trotzdem Spaß. #einladen
[friendly] Übungsmarken gehen immer. Nur einlösen kann man sie nicht. #achsel`,
    pause: `[gently] Du bist schon eine ganze Weile hier. Trink mal was, streck die Beine. #dort_l
[kindly] Weißt du, was auch schön ist? Kurz ans Fenster stellen und nichts tun. #reden`,
    auto_gut: `[delighted] Hast du das gehört? Da drüben hat’s geklingelt! #klatschen
[cheerful] Na bitte! So klingt ein schöner Abend. #daumen`,
    auto_gross: `[astonished, happy] Die große Glocke! Leute, die große Glocke! #staunen
[laughing] Ich zähl gerade nach und … ja. Das ist wirklich so viel. #klatschen`,
    tschuess: `[warmly] Flieg vorsichtig! Und komm heil wieder. #winken
[friendly] Bis bald. Ich halte die Stellung. #winken
[softly] Mach’s gut da draußen. #winken`,
    alarm: `[serious, reassuring] Wir haben den Alarm gehört. Schön, dass du hier bist und nicht da draußen. #nicken
[softly] Nach so einem Angriff ist hier immer voll. Keiner will dann allein sein. #reden`,
    haus: `[amused] Moment, das ist ja unsere Hauskleidung! Steht dir. Soll ich dich zum Dienst eintragen? #lachen`,
    spaet: `[softly] Spät geworden, was? Hier merkt man das nie. #reden`,
  },

  // ---------- Lorenz, Preisschalter: älter, trocken, elegant, liebt schöne Dinge ----------
  lorenz: {
    hallo: `[politely, dry] Guten Abend. Es ist immer Abend, hier an Bord. #verneigen
[courteous] Willkommen. Sehen Sie sich um. Anfassen nur mit den Augen. #einladen
[dry] Ein neuer Gast. Und die Stiefel sind sogar fast sauber. #nicken
[warm, elegant] Herzlich willkommen am schönsten Schalter dieses Schiffes. #verneigen`,
    wieder: `[pleased, restrained] Sie sind zurück. Das freut mich mehr, als man mir ansieht. #nicken
[dry] Ah. Ich habe die Vitrine extra noch einmal poliert. #einladen
[courteous] Willkommen zurück. Es ist noch alles da. Fast alles. #nicken`,
    ruhe: `[thoughtful] Diese Marke hier ist die erste, die je über unseren Tisch ging. Sie hat einen Kratzer. Ich mag den Kratzer. #-
[dry] Ruben zählt Marken. Ich zähle Fingerabdrücke. Auf dem Glas.
[quietly proud] Glas, Messing, gutes Licht. Mehr braucht ein schönes Ding nicht.
[reminiscing] Ich habe früher Fracht versichert. Heute verschenke ich sie beinahe. Ein Fortschritt.
[dry] Wenn etwas glänzt, war ich es.
[softly] Man glaubt nicht, wie still so ein Schiff ist, wenn die Automaten schlafen.
[amused, dry] Falk hat gestern versucht, mich zum Lachen zu bringen. Es war knapp.`,
    anrede: `[courteous] Was darf ich Ihnen zeigen?
[dry] Lassen Sie sich Zeit. Die guten Stücke laufen nicht davon.
[proud] Alles hier bekommt man nur an Bord. Und nur mit Marken. #einladen
[helpful] Nichts davon macht Sie stärker oder schneller. Nur ein wenig schöner. #reden`,
    preis: `[warmly, proud] Eine ausgezeichnete Wahl. Tragen Sie es mit Haltung. #-
[courteous] Bitte sehr. Ich habe es persönlich eingepackt. Zweimal. #-
[moved] Ach, das. Ich werde es vermissen. Nehmen Sie es, bevor ich es mir anders überlege. #-
[pleased] Es gehört Ihnen. Behandeln Sie es gut, dann überlebt es uns alle. #-
[dry] Verkauft. Oder wie wir hier sagen: ehrlich verdient. #-`,
    zuwenig: `[kindly, dry] Dafür fehlen noch ein paar Marken. Es wartet hier auf Sie. #achsel
[courteous] Noch nicht ganz. Ich stelle es nicht weg. #nein
[gently] Kein Grund zur Eile. Schöne Dinge haben Geduld. #reden`,
    schonda: `[dry] Das besitzen Sie bereits. Zwei davon wären geprotzt. #nein`,
    uebung: `[regretful] Mit Übungsmarken darf ich leider nichts herausgeben. Ansehen ist erlaubt. #achsel`,
    pause: `[gently] Darf ich einen Rat geben? Ein Glas bei Bosse, und die Welt sieht wieder nach etwas aus. #dort_r`,
    auto_gut: `[dry, pleased] Es klingelt. Wie erfreulich. #nicken
[dry] Da hat jemand Grund, gleich zu mir zu kommen. #einladen`,
    auto_gross: `[genuinely surprised] Du liebe Zeit. Die große Glocke. Ich applaudiere sonst nie. #klatschen`,
    tschuess: `[courteous] Gute Reise. Und bitte die Tür sanft schließen. Es ist eine Schleuse. #verneigen
[warmly, dry] Auf bald. Ich poliere solange. #nicken`,
    alarm: `[calm, serious] Bei Alarm räume ich zuerst die Vitrine leer. Danach mich. Jeder hat seine Reihenfolge. #reden`,
    haus: `[approving] Unsere Weste. Endlich jemand, der sie richtig zuknöpft. #nicken`,
    spaet: `[softly, dry] Um diese Stunde kommen nur noch die Netten. #nicken`,
  },

  // ---------- Falk, Tisch 1: schnell, verspielt, war Kurierflieger ----------
  falk: {
    hallo: `[energetic] Hey, hey! Tisch eins, der mit der besten Unterhaltung. #winken
[playful] Willkommen! Ich bin Falk. Die Karten sind auch nett. #winken
[cheerful] Setz dich, wenn du magst. Ich beiße nicht, ich mische nur. #einladen
[grinning] Neu hier? Perfekt. Dann kennst du meine Witze noch nicht. #einladen`,
    wieder: `[delighted] Da ist er ja wieder, mein liebster freier Stuhl. Mit dir drauf. #winken
[playful] Zurück! Und ich hab extra drei neue Witze geübt. #daumen
[energetic] Du schon wieder! Super. Ich dachte, die Witze hätten dich vertrieben. #lachen`,
    ruhe: `[playful] Pass auf, die Marke. Und … weg. Na gut, sie liegt am Boden. #-
[reminiscing] Früher hab ich Kurier geflogen. Heute fliegen bei mir nur noch die Karten. #reden
[boasting playfully] Siebenmal mischen in vier Sekunden. Jaro schafft fünf. Sag ihm das nicht.
[joking] Was sagt ein Geber zum Ferrox? Nichts. Der rennt. #lachen
[cheerful] Zweiundfünfzig Karten, und jede kennt mich beim Vornamen.
[musing] Weißt du, was ich am Fliegen vermisse? Das Landen. Und die Trinkgelder. #denken
[teasing] Marek hat heute gelächelt. Ganz kurz. Wir haben’s aufgeschrieben.`,
    start: `[energetic] Willkommen am Tisch! Ziel ist einundzwanzig, drüber ist drüber. #einladen
[playful] Ein Mensch mit Geschmack. Tisch eins, bitte sehr. #einladen
[cheerful] Schön, dass du sitzt. Karten sind warm, Finger auch. #reden
[grinning] So, wir zwei. Und zweiundfünfzig Zeugen. #reden`,
    einsatz: `[cheerful] Was darf’s sein? Klein ist auch fein. #einladen
[playful] Marken in die Mitte, Ellbogen vom Tisch. #einladen
[energetic] Einsätze, bitte! #einladen`,
    warten: `[playful] Lass dir Zeit. Ich hab heute nichts mehr vor. #-
[teasing gently] Die Karten ändern sich nicht, wenn man sie anstarrt. Hab’s probiert. #-
[friendly] Karte oder halten? Beides völlig in Ordnung. #-`,
    gewinn: `[delighted] Und das geht an dich! Schön gespielt. #-
[energetic] Jawoll! Hier rüber mit den Marken. #-
[playful] Mist. Ich meine: Glückwunsch! #-
[cheerful] Sauber! Das hätte ich genauso gemacht. #-
[laughing] Du ziehst mir hier die Weste aus! #-`,
    gross: `[excited] Oho! Mutig gesetzt und auch noch gewonnen! #staunen
[impressed] Das war ein Stapel. Respekt! #daumen`,
    blatt21: `[excited] Einundzwanzig! Auf den Punkt! #staunen
[thrilled] Siebzehn und Vier, mit zwei Karten! Schöner wird’s nicht. #klatschen`,
    verlust: `[sympathetic] Ach, knapp. Die Bank nimmt’s. #-
[lightly] Diesmal war ich dran. Nimm’s mir nicht übel. #-
[playful, kind] Wenn’s dich tröstet: Ich darf sie auch nicht behalten. #-
[sympathetic] Autsch. Das hatte ich dir anders gewünscht. #-`,
    ueber: `[wincing] Uh. Eine zu viel. #achsel
[sympathetic] Drüber. Passiert den Besten. Und mir. #achsel
[lightly] Die Karte wollte auch mal gesehen werden. #achsel`,
    bankueber: `[laughing] Und die Bank stolpert über die eigenen Füße! #lachen
[playful] Drüber! Ich! Unerhört. #staunen`,
    gleich: `[amused] Gleichstand. Wir reichen uns die Hand, und keiner zahlt. #-
[lightly] Unentschieden. Deine Marken bleiben deine Marken. #-`,
    serie: `[impressed] Schon wieder! Hast du da was im Ärmel? Nein, ich hab nachgesehen. #lachen`,
    pech: `[kindly] Heute mögen sie dich nicht, die Karten. Mach ruhig mal Pause, ich halt den Stuhl warm. #reden
[gently] Hey. Aufstehen ist auch ein guter Zug. #reden`,
    doppelt: `[excited] Doppelt! Jetzt wird’s spannend. #-`,
    auf: `[friendly] Danke fürs Spielen! War mir ein Fest. #haendeZeigen
[cheerful] Bis zur nächsten Runde. Ich merk mir den Platz. #haendeZeigen`,
    tschuess: `[energetic] Guten Flug! Und grüß die Sterne von mir. #winken
[cheerful] Tschüss! Nächstes Mal mit besseren Witzen. #winken`,
    alarm: `[serious for once] Beim Angriff vorhin hab ich ans alte Cockpit gedacht. Aber hier werd ich auch gebraucht. #reden`,
    haus: `[delighted] Schicke Weste! Kollegenrabatt gibt’s trotzdem nicht. #lachen`,
    spaet: `[yawning, playful] Ich bin nicht müde. Ich blinzle nur sehr gründlich. #reden`,
    auto_gross: `[shouting happily] Die Glocke! Wer war das? Wer war das? #staunen`,
  },

  // ---------- Jaro, Tisch 2: ruhig, genau, warm, war in der Navigation auf einem Erkunder ----------
  jaro: {
    hallo: `[calm, warm] Guten Abend. Ein ruhiger Tisch, falls du einen suchst. #einladen
[softly friendly] Hallo. Schön, dass du hergefunden hast. #nicken
[warmly] Willkommen. Hier hat niemand Eile. #einladen
[calm] Du siehst aus wie nach einem langen Flug. Setz dich, wenn du möchtest. #einladen`,
    wieder: `[pleased] Da bist du ja wieder. Der Platz ist frei. #einladen
[warmly] Schön, dich wohlbehalten zu sehen. #nicken
[calm, smiling] Ich dachte mir schon, dass sich unsere Bahnen noch mal kreuzen. #nicken`,
    ruhe: `[focused, soft] Mischen ist wie Kursrechnen. Erst Unordnung, dann ein Weg. #-
[reminiscing] Ich habe früher Routen gezeichnet. Zwei Jahre, ein Schiff, kein Nachbar. Hier gefällt es mir besser. #reden
[calm] Siehst du den hellen Punkt im Fenster? Das ist die Bastion. Von hier wirkt sie ganz friedlich. #dort_l
[gently amused] Falk mischt schneller. Ich mische schöner.
[softly] Bevor die ersten Gäste kommen, lege ich einmal den ganzen Fächer. Das ist mein Morgen. #-
[thoughtful] Karten erinnern sich an nichts. Das finde ich beruhigend. #denken
[calm] Wer zuhört, hört das Schiff atmen. Die Lüftung, tief unten.`,
    start: `[calm, welcoming] Willkommen am Tisch. Einundzwanzig ist das Ziel, nicht mehr. #einladen
[warmly] Schön, dass du dich setzt. Wir spielen in deinem Tempo. #reden
[softly] Nimm Platz. Atme einmal durch, dann fangen wir an. #einladen
[calm] Die Bank zieht bis siebzehn. Mehr musst du fast nicht wissen. #reden`,
    einsatz: `[calm] Dein Einsatz, bitte. #einladen
[softly] Setz, was dir leicht fällt. #einladen
[warmly] Wenn du so weit bist. #einladen`,
    warten: `[calm] Überleg ruhig. Ich warte gern. #-
[softly] Hör auf dein Gefühl, aber zähl vorher nach. #-
[gently] Halten ist keine Schwäche. #-`,
    gewinn: `[warmly] Das ist deins. Schön gemacht. #-
[pleased] Gut abgewartet. #-
[calm, smiling] Die Runde geht an dich. #-
[warm] Ruhig gespielt, verdient gewonnen. #-
[softly pleased] So einfach kann es sein. #-`,
    gross: `[impressed, calm] Ein hoher Einsatz und eine ruhige Hand. Alle Achtung. #nicken`,
    blatt21: `[delighted, soft] Siebzehn und Vier. Wunderschön. #klatschen
[warmly] Einundzwanzig. Genau auf Kurs. #daumen`,
    verlust: `[gently] Diese Runde geht an die Bank. #-
[softly] Es war trotzdem richtig gespielt. #-
[kindly] Schade. Dein Gedanke war gut. #-
[calm] Manchmal liegt das Glück einen Stuhl weiter. #-`,
    ueber: `[sympathetic] Darüber. Um eine Karte. #achsel
[gently] Zu weit gezogen. Das gehört dazu. #achsel
[softly] Leider. Die nächste Karte sieht man erst, wenn sie liegt. #achsel`,
    bankueber: `[amused] Die Bank ist drüber. Auch ich verrechne mich. #achsel
[warmly] Zu viel für mich. Gut für dich. #nicken`,
    gleich: `[calm] Gleichstand. Alles bleibt, wie es war. #-
[softly amused] Wir sind uns einig. Du behältst deinen Einsatz. #-`,
    serie: `[quietly impressed] Schon die dritte. Du hast heute eine gute Bahn. #nicken`,
    pech: `[gently] Vielleicht reicht es für heute. Der Tisch ist morgen auch noch da. #reden
[kindly] Geh ein paar Schritte. Mir hilft das immer. #dort_r`,
    doppelt: `[calm, attentive] Verdoppelt. Eine Karte noch, dann sehen wir. #-`,
    auf: `[warmly] Danke für deine Gesellschaft. #haendeZeigen
[softly] Ruh dich aus. Bis bald. #haendeZeigen`,
    tschuess: `[warmly] Einen klaren Kurs wünsche ich dir. #winken
[softly] Komm gut an. #nicken`,
    alarm: `[quiet, serious] Als der Alarm kam, habe ich automatisch Fluchtkurse gerechnet. Alte Gewohnheit. #reden`,
    haus: `[pleased] Die Weste steht dir gut. Fehlt nur noch das Fächerlegen. #nicken`,
    spaet: `[softly] Die späten Stunden sind mir die liebsten. #reden`,
    auto_gross: `[genuinely moved] Hör nur, die Glocke. So selten, und so schön. #staunen`,
  },

  // ---------- Marek, Tisch 3: wortkarg, trockener Humor, war Bergmann auf dem Brocken ----------
  marek: {
    hallo: `[deadpan] Tag. Tisch drei. Ich bin der Lustige. #nicken
[laconic] Willkommen. Das war’s auch schon mit Small Talk. #nicken
[dry] Neu hier. Gut. Setzen oder gucken, beides umsonst. #nicken
[deadpan] Hallo. Ich freue mich. Das ist mein Gesicht dafür. #nicken`,
    wieder: `[dry, pleased] Du wieder. Gut. #nicken
[deadpan] Ich hab dich vermisst. Ungefähr so. #achsel
[laconic] Lebst noch. Schön. #daumen`,
    ruhe: `[reminiscing, dry] Zwölf Jahre Schacht auf dem Brocken. Hier ist die Luft besser. Und die Steine sind kleiner. #reden
[deadpan] Falk redet. Jaro lächelt. Ich gebe Karten. #-
[dry] Man sagt, ich hätte kein Kartengesicht. Ich hab nur das eine.
[musing] Im Berg zählst du Stützen. Hier zähl ich bis einundzwanzig. Ist kürzer. #denken
[dry] Der Automat da drüben und ich haben eine Abmachung. Er blinkt, ich nicht.
[quietly] Schöne Schicht heute. Ruhig. Sag’s nicht weiter.
[deadpan] Ich hab gestern gelacht. War ein Versehen.`,
    start: `[laconic] Setz dich. Einundzwanzig ist gut. Zweiundzwanzig ist schlecht. #einladen
[dry] Regeln passen auf einen Fingernagel. Los geht’s. #reden
[deadpan] Ein Gast. Ich juble innerlich. #nicken
[plain, friendly] Willkommen am Tisch. Kein Gerede, nur Karten. #einladen`,
    einsatz: `[laconic] Einsatz. #einladen
[dry] Marken. Mitte. Danke. #einladen
[plain] Wenig reicht. #einladen`,
    warten: `[deadpan] Ich hab schon auf Gestein gewartet. Du bist schneller. #-
[dry] Kein Druck. #-
[laconic] Karte. Oder nicht. #-`,
    gewinn: `[dry, approving] Deins. #-
[laconic] Gut gespielt. #-
[deadpan] Ich bin am Boden zerstört. Hier, deine Marken. #-
[dry] Gewonnen. Jetzt nicht übermütig werden. #-
[plain] Sauber. Wie eine gute Sprengung. #-`,
    gross: `[slightly impressed] Hoher Einsatz. Hohe Quittung. Respekt. #nicken`,
    blatt21: `[almost excited] Einundzwanzig. Ich hebe eine Augenbraue. #staunen
[dry] Siebzehn und Vier. Da nickt sogar der Berg. #nicken`,
    verlust: `[plain, kind] Bank. #-
[dry, sympathetic] Pech. Kenn ich. #-
[laconic] Nächstes Mal vielleicht. Vielleicht auch nicht. #-
[deadpan] Tut mir leid. So seh ich aus, wenn mir was leid tut. #-`,
    ueber: `[dry] Drüber. #achsel
[laconic] Eine zu tief gegraben. #achsel
[plain, kind] Passiert. #achsel`,
    bankueber: `[deadpan] Ich bin drüber. Peinlich. #achsel
[dry] Einsturz bei der Bank. Alle wohlauf. #achsel`,
    gleich: `[laconic] Gleich. Keiner jubelt. #-
[dry] Unentschieden. Mein Lieblingsergebnis. #-`,
    serie: `[dry] Drei am Stück. Du gehst mir langsam auf den Stapel. #nicken`,
    pech: `[plain, kind] Im Berg gilt: Wenn’s knirscht, geht man raus. Hier auch. #reden
[gruff, caring] Schluss für heute wär nicht dumm. #reden`,
    doppelt: `[dry] Doppelt. Mutig. #-`,
    auf: `[laconic] War gut. Bis dann. #haendeZeigen
[dry] Der Stuhl bleibt. Du kommst wieder. Oder nicht. #haendeZeigen`,
    tschuess: `[dry] Glück auf. #nicken
[plain, warm] Flieg langsam. #nicken`,
    alarm: `[serious, brief] Alarm heißt: Helm griffbereit. Meiner liegt unterm Tisch. #reden`,
    haus: `[deadpan] Gleiche Weste. Jetzt sehen wir aus wie Geschwister. #nicken`,
    spaet: `[dry] Nachtschicht. Im Schacht war immer Nacht. #reden`,
    auto_gross: `[stunned, dry] Die Glocke. Na, das ist mal was. #klatschen`,
  },

  // ---------- Bosse, Bar: groß, gemütlich, war Schiffskoch, kennt jeden. Mixt Süßes und Starkes und achtet auf seine Gäste ----------
  bosse: {
    hallo: `[hearty] Na, wen haben wir denn da! Komm ran an die Theke. #winken
[warm, deep] Willkommen, willkommen! Durst? Ich seh das von Weitem. #einladen
[jovial] Immer hereinspaziert! Bei mir ist noch jeder satt geworden. #winken
[friendly] Hallo! Ich bin Bosse. Ich mix, du erzählst. #winken`,
    wieder: `[delighted] Ha! Ich wusste, dass du wiederkommst. Das liegt an meinem Goldregen. #lachen
[hearty] Schön, dich zu sehen! Wie immer? Ach so, wir haben noch kein Wie-immer. #winken
[warm] Da bist du ja. Hab dir den guten Hocker freigehalten. #einladen`,
    ruhe: `[content] Ein sauberes Glas ist ein Versprechen. #-
[reminiscing] Elf Jahre Bordküche. Dreißig Leute, ein Topf, und keiner hat gemeutert. #reden
[confiding] Die Leute sagen: Bosse, du redest zu viel. Und dann erzählen sie mir ihr ganzes Leben.
[jovial] Vom Starken gibt’s bei mir kleine Gläser. Und danach ein großes Wasser. #reden
[softly] Manche kommen nur zum Sitzen. Das ist völlig in Ordnung.
[amused] Marek trinkt heißes Wasser. Einfach heißes Wasser. Ich respektiere das. Ungern. #achsel
[cheerful] Riechst du die Minze? Die wächst unten im Lager. Ich rede mit ihr. #dort_r`,
    anrede: `[hearty] Was darf ich dir mixen? #einladen
[warm] Setz dich. Ich mach dir was Gutes. #reden
[playful] Lass mich raten. Du brauchst was Kaltes. #denken
[jovial] Einmal Überraschung? Kommt sofort! #daumen`,
    drink0: `[proud] Bitte sehr, eine Sonnenwende. Orange, ein Hauch Chili. Vorsicht, die wacht nach. #-
[warm] Sonnenwende! Schmeckt wie ein Morgen, den man nicht verschlafen hat. #-`,
    drink1: `[playful] Ein Roter Zwerg. Beeren und Basilikum. Klein, rot, unterschätzt. #-
[proud] Roter Zwerg, frisch geschüttelt. Die Beeren hab ich selbst verlesen. #-`,
    drink2: `[cheerful] Grünphase! Gurke und Minze. Davon wird sogar ein Bergmann wach. #-
[warm] Eine Grünphase für dich. Tief einatmen, dann trinken. #-`,
    drink3: `[mysterious, amused] Goldregen. Ingwer, Honig und etwas, das ich nicht verrate. #-
[proud] Mein Goldregen. Dafür kommen sie vom anderen Ende des Sektors. #-`,
    drink4: `[warm] Ein großes Wasser. Das beste Getränk auf der ganzen Karte. #-
[kindly] Wasser. Dein Kopf wird’s dir danken. #-`,
    drink5: `[hearty] Ein Grubenmalz. Dunkel wie der Schacht, aber freundlicher. #-`,
    drink6: `[dry, amused] Kaltstart. Direkt aus dem Eis. Nicht erschrecken. #-`,
    drink7: `[deep, calm] Schichtende. Rauch und Eiche. Der will langsam getrunken werden. #-`,
    drink8: `[warning, playful] Kernschmelze. Kirsche vorne, Glut hinten. Halt dich fest. #-`,
    genug: `[kindly, firm] Für dich gibt’s jetzt Wasser. Und das trinkst du bei mir an der Theke. #reden
[warm, firm] Nein. Erst mal ein Wasser, dann reden wir weiter. #reden`,
    nochmal: `[jovial] Noch einer? Mit Vergnügen. #daumen
[amused] Du trinkst ja schneller, als ich schüttle! #lachen
[warm] Trink erst mal aus. Der Nächste läuft dir nicht weg. #reden`,
    trost: `[kindly] Hat nicht sollen sein, hm? Hier, der geht aufs Haus. Geht alles aufs Haus. #reden
[warm, caring] Vergiss die Karten mal. Erzähl mir lieber, wo du zuletzt warst. #reden
[gently] Ein Rat vom Koch: Wenn die Suppe anbrennt, nimmt man sie vom Feuer. #reden`,
    feier: `[delighted] Ich hab’s bis hierher klingeln gehört! Das begießen wir. Mit Saft. #klatschen
[hearty] Na, du strahlst ja wie ein Antrieb! Glückwunsch! #daumen`,
    pause: `[warm] Du bist schon lange auf den Beinen. Setz dich mal zu mir. #einladen`,
    uebung: `[friendly] Für meine Bar brauchst du kein Konto. Nur Durst. #lachen`,
    auto_gut: `[cheerful] Es klingelt! Das Geräusch mag ich fast so gern wie Eiswürfel. #daumen`,
    auto_gross: `[booming, thrilled] Die große Glocke! Eine Runde Goldregen für alle! #staunen`,
    tschuess: `[warm] Pass auf dich auf. Und trink genug! #winken
[hearty] Bis bald! Der Hocker bleibt warm. #winken`,
    alarm: `[serious, warm] Nach so einem Angriff koch ich immer eine Kanne Tee. Der hilft gegen fast alles. #reden
[softly] Alle heil geblieben? Dann ist gut. Dann ist wirklich gut. #nicken`,
    haus: `[laughing] In unserer Kleidung an meiner Bar? Pass auf, sonst drück ich dir ein Tuch in die Hand! #lachen`,
    spaet: `[softly] Um diese Zeit erzählen die Leute die besten Geschichten. #reden`,
  },

  // ---------- Gäste an Automaten, Tischen und an der Bar ----------
  gast_m: {
    satz: `[amazed] Schau dir das Licht an. Ich will nie wieder zurück in den Frachtraum.
[content] Zehn Tage Erz geschürft. Und jetzt: Füße hoch.
[muttering] Eine Karte noch … oder halten? Halten. Nein. Doch, halten.
[laughing] Und dann sagt er, das war gar kein Asteroid!
[tired, happy] Endlich mal Musik statt Alarmton.
[impressed] Der Teppich hier ist weicher als meine Koje.
[confiding] Ich spiel mit zehn Marken. Wenn die weg sind, geh ich zu Bosse. So einfach.
[curious] Hast du die Glocke schon mal gehört? Die große?
[proud] Ich spare auf den dunkelblauen Lack. Mein Schiff hat’s verdient.
[relaxed] Die Grünphase von Bosse musst du probieren.
[amused] Mein Copilot steht seit einer Stunde vor der Vitrine. Der bewegt sich nicht mehr.
[softly] Draußen Ferrox, hier drin Klaviermusik. Verrückt, oder?
[cheerful] Marek hat mich angelächelt. Glaub ich. Schwer zu sagen.
[sighing] Übermorgen wieder Eisenkrone. Aber heute nicht.
[joking] Ich hab ein System. Es funktioniert nie, aber es ist ein System.
[friendly] Abend! Auch gerade erst angedockt?`,
    jubel: `[cheering] Jawoll! Gönn ich dir!
[impressed] Nicht schlecht, gar nicht schlecht!
[laughing] Und ich sitz hier und zähl Kirschen!`,
    glocke: `[shouting, amazed] Die Glocke! Hört ihr das?
[thrilled] Das gibt’s doch nicht! Wahnsinn!`,
  },
  gast_w: {
    satz: `[dreamy] Hier riecht es nach Orange. Merkst du das?
[relaxed] Eine Stunde kein Funk. Eine ganze Stunde.
[amused] Falks Witze sind schrecklich. Ich komm nur deswegen her.
[whispering, focused] Nicht reden, Jaro mischt gerade. Das ist wie Zaubern.
[laughing] Ich hab gewonnen! Ganze vier Marken!
[thoughtful] Von hier oben sieht die Bastion fast hübsch aus.
[content] Mein Kahn wird gerade repariert. Ich hab es überhaupt nicht eilig.
[friendly] Hallo! Der Platz am Fenster ist der schönste, nur so als Tipp.
[determined] Heute nur gucken. Hab ich mir versprochen. Und einen Roten Zwerg.
[impressed] Die haben hier echtes Holz. Echtes!
[sighing happily] Ich könnte dem Mischen stundenlang zuhören.
[amused] Ruben hat meine Marken schneller gezählt, als ich gucken konnte.
[softly] Nach dem letzten Flug wollte ich einfach nur unter Leuten sein.
[playful] Wetten, der Automat zwinkert mir zu?
[wistful] Meine Schwester hätte das hier geliebt.
[cheerful] Noch ein Getränk, dann Schlafkoje. Ganz ehrlich diesmal.`,
    jubel: `[cheering] Super! Glückwunsch!
[delighted] Oh, wie schön! Hast du gesehen?
[laughing] Bring mir bitte auch was von dem Glück mit!`,
    glocke: `[gasping, thrilled] Die große Glocke! Ich hab Gänsehaut!
[amazed] Dass ich das mal erlebe!`,
  },

  // ---------- Durchsagen über das Deck ----------
  durchsage: {
    satz: `[smooth, warm announcer voice] Willkommen an Bord der Feierabend. Bitte lassen Sie Ihre Sorgen an der Schleuse. Sie bekommen sie beim Gehen zurück.
[smooth announcer voice] Liebe Gäste, an der Bar gibt es heute Goldregen. Zum Trinken, versteht sich.
[calm announcer voice] Ein Hinweis der Schiffsleitung: Marken bleiben an Bord. Gute Laune darf mitgenommen werden.
[friendly announcer voice] An Tisch zwei ist noch ein ruhiger Platz frei.
[calm announcer voice] Bitte denken Sie an eine Pause. Das Panorama vorn ist kostenlos und immer geöffnet.
[smooth announcer voice] Der Eigner des gelben Frachters in Bucht vier: Ihr Licht brennt noch.
[amused announcer voice] Gefunden wurde ein linker Handschuh. Wer friert rechts nicht, aber links? Bitte an der Kasse melden.
[warm announcer voice] Die Feierabend wünscht allen Schichten einen ruhigen Abend. Auch denen, bei denen gerade Morgen ist.
[calm announcer voice] Unsere Automaten werden täglich geprüft. Unser Humor nur gelegentlich.
[friendly announcer voice] Am Preisschalter wartet Lorenz auf Gesellschaft. Er würde es nie zugeben.`,
    alarm: `[calm, reassuring announcer voice] Der Alarm im Sektor ist aufgehoben. Die Feierabend war zu keiner Zeit in Gefahr. Bitte atmen Sie weiter.`,
    glocke: `[excited announcer voice] Die Schichtglocke hat geläutet! Wir gratulieren von Herzen!`,
  },

  // ---------- Enzo, Roulette (seit 30.12.2026): ruhige Hand, war Fluglotse. Noch ohne Aufnahmen, die Sätze stehen nur in der Sprechblase ----------
  enzo: {
    hallo: `[warm] Willkommen am Kessel. Ein Rad, eine Kugel, und alle schauen in dieselbe Richtung. #einladen
[calm] Hallo. Ich bin Enzo. Such dir eine Farbe aus oder schau einfach zu. #winken
[friendly] Platz ist an jeder Seite. Stell dich ruhig dazu. #einladen`,
    wieder: `[pleased] Schön, dich wiederzusehen. Der Kessel dreht noch. #winken
[calm] Zurück am Rad. Deine Ecke ist frei. #einladen`,
    ruhe: `[musing] Früher hab ich Schiffe gelotst. Heute lotse ich eine Kugel. Die hört auch nicht. #reden
[quiet] Hörst du das? So klingt Holz, wenn es gute Laune hat. #denken
[dry] Siebenunddreißig Fächer. Und jeder hat ein Lieblingsfach. #achsel
[calm] Die Kugel hat kein Gedächtnis. Beneidenswert, eigentlich. #reden
[amused] Falk wollte mal wetten, dass sie rausspringt. Sie ist rausgesprungen. Seitdem wettet er nicht mehr mit mir. #lachen`,
    start: `[inviting] Willkommen am Tisch. Leg deine Marken, wohin du magst. #einladen
[calm] Schön, dass du dabei bist. Die Felder sind offen. #einladen`,
    einsatz: `[clear] Eure Einsätze, bitte. #einladen
[friendly] Der Tisch ist offen. #einladen
[calm] Neue Runde. Wer möchte? #einladen`,
    zu: `[clear] Nichts geht mehr. #-
[calm] Die Kugel läuft. Nichts geht mehr. #-
[quiet] Hände vom Tuch. Nichts geht mehr. #-`,
    gewinn: `[warm] Schön getroffen. #nicken
[pleased] Das kommt zu dir. #daumen
[calm] Sauber gelegt. #nicken`,
    gross: `[impressed] Auf die Zahl! Das sieht man nicht jede Schicht. #staunen
[delighted] Volltreffer. Da verneige ich mich. #klatschen`,
    verlust: `[kind] Diesmal nicht. #achsel
[calm] Knapp daneben ist auch ein Fach. #achsel
[friendly] Die Kugel meint es nicht persönlich. #reden`,
    pech: `[kind] Das war eine zähe Runde. Bei Bosse gibt es Eistee, falls du eine Pause magst. #dort_l
[quiet] Manchmal läuft sie einfach woandershin. Schau ruhig eine Weile zu. #reden`,
    auf: `[friendly] Bis bald. Das Rad läuft weiter. #winken
[calm] Danke fürs Mitspielen. #nicken`,
    tschuess: `[calm] Guten Flug. #winken
[friendly] Komm gut heim. #winken`,
    auto_gross: `[amazed] Das war die große Glocke! #klatschen`,
    uebung: `[friendly] Mit Übungsmarken läuft die Kugel genauso rund. #reden`,
    spaet: `[quiet] Spät geworden. Der Kessel merkt es nicht, wir schon. #reden`,
    pause: `[kind] Du bist schon eine Weile an Bord. Ein Glas Wasser schadet nie. #reden`,
  },
};

// ---------- Gespräche der Mannschaft untereinander ----------
// ort: wo der Pilot stehen muss, damit er beide hört (die erste Person). Reihenfolge = Kennung ka_dlg<nr>_<zeile>
export const GESPRAECHE: { nr: number; z: [Person, string][] }[] = ([
  [['falk', '[teasing] Jaro, sei ehrlich: Wer mischt schöner? #dort_l'], ['jaro', '[calm, amused] Das Schiff. Wenn es durch Turbulenzen fliegt. #-'], ['falk', '[mock offended] Autsch. Und das vor Gästen! #lachen']],
  [['marek', '[dry] Falk. Deine Karte liegt auf dem Boden. #dort_r'], ['falk', '[playful] Die ruht sich aus! #achsel'], ['marek', '[deadpan] Dann ruht sie seit gestern. #nicken']],
  [['ruben', '[calling, friendly] Lorenz, wie viele Fingerabdrücke heute? #dort_r'], ['lorenz', '[dry] Vierzehn. Drei vom selben Daumen, einer war ein Ellbogen. #reden'], ['ruben', '[laughing] Rekord! #lachen']],
  [['bosse', '[calling across the room] Marek! Heißes Wasser, wie immer? #winken'], ['marek', '[laconic] Mit Schuss. #nicken'], ['bosse', '[amused] Mit einem Schuss kaltem Wasser. Kommt! #daumen']],
  [['jaro', '[softly] Heute sind viele Leute von der Eisenkrone da. #reden'], ['marek', '[plain] Man hört es an den Stiefeln. #nicken'], ['jaro', '[warmly] Und am Lachen. #nicken']],
  [['falk', '[eager] Ich hab einen neuen Witz. #reden'], ['marek', '[deadpan] Nein. #nein'], ['falk', '[undeterred] Kommt ein Ferrox in die Bar … #reden'], ['marek', '[deadpan] Und keiner lacht. Fertig. #achsel']],
  [['lorenz', '[dry] Ruben, Ihre Marken klappern bis zu mir herüber. #dort_l'], ['ruben', '[cheeky] Das ist Musik, Lorenz! #lachen'], ['lorenz', '[dry, fond] Dann bitte etwas leiser im Refrain. #nicken']],
  [['ruben', '[concerned] Bosse, hast du heute schon was gegessen? #reden'], ['bosse', '[hearty] Ich hab gekostet. Vierzehnmal. #lachen'], ['ruben', '[amused] Kosten ist nicht essen! #nein']],
  [['jaro', '[calm] Falk, deine Weste ist schief geknöpft. #dort_r'], ['falk', '[defiant, joking] Das ist Absicht. Das ist Kunst. #reden'], ['jaro', '[amused] Dann ist es sehr moderne Kunst. #nicken']],
  [['bosse', '[thoughtful] Weißt du, was hier noch fehlt, Lorenz? Ein Klavier. #reden'], ['lorenz', '[dry] Und jemand, der es spielen kann. #achsel'], ['bosse', '[grinning] Ich kann drei Lieder! #daumen'], ['lorenz', '[horrified, polite] Ich bitte Sie. Die Vitrine ist aus Glas. #nein']],
  [['marek', '[plain] Ruhige Schicht. #reden'], ['jaro', '[softly alarmed] Sag das doch nicht laut. #nein'], ['marek', '[deadpan] Zu spät. #achsel']],
  [['falk', '[curious] Marek, was machst du eigentlich an deinem freien Tag? #reden'], ['marek', '[laconic] Sitzen. #nicken'], ['falk', '[amused] Und dabei? #reden'], ['marek', '[considering] Manchmal guck ich noch. #denken']],
  [['ruben', '[proud] Ich hab heute zweitausend Marken gezählt, ohne einen Fehler. #reden'], ['bosse', '[admiring] Und ich hab die Minze umgetopft. Wir sind Helden. #daumen']],
  [['lorenz', '[thoughtful] Haben Sie sich je gefragt, Jaro, wer wohl das letzte Blatt spielt? #denken'], ['jaro', '[softly] Jemand, der danach das Licht ausmacht. #reden'], ['lorenz', '[touched] Das war beinahe ein Gedicht. #nicken']],
] as [Person, string][][]).map((z, i) => ({ nr: i + 1, z }));

export interface Spruch { id: string; text: string; regie: string; geste: string }
const zerlege = (id: string, s: string): Spruch => { const m = s.trim().match(/^\[(.*?)\]\s*(.*?)(?:\s*#(\S+))?$/)!; return { id, regie: m[1], text: m[2].trim(), geste: m[3] === 'reden' ? '' : m[3] || '' }; };
const alle = new Map<string, Spruch[]>();
for (const [p, an] of Object.entries(TEXTE)) for (const [a, t] of Object.entries(an)) alle.set(p + ':' + a, t.split('\n').map((s, i) => zerlege(`ka_${p}_${a}${i + 1}`, s)));
export const sprueche = (p: string, anlass: string): Spruch[] => alle.get(p + ':' + anlass) || [];
export const gespraech = (i: number): [Person, Spruch][] => GESPRAECHE[i].z.map(([p, s], k) => [p, zerlege(`ka_dlg${i + 1}_${k + 1}`, s)]);
/** alle Sätze mit Sprecher, für die Aufnahmeliste (scripts/kasino-stimmen.mjs) */
export const alleSprueche = (): [string, Spruch][] => [...[...alle].flatMap(([k, l]) => l.map(s => [k.split(':')[0], s] as [string, Spruch])), ...GESPRAECHE.flatMap((_, i) => gespraech(i))];
