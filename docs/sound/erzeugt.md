# Über die ElevenLabs-Verbindung erzeugte Geräusche

Arbeitsbereich-Flow: `k9fbN2C8foWJIZhkfH4X` (alle Geräusche liegen dort). Modell: `eleven_text_to_sound_v2`, 17 Credits je Fassung.
Zum Herunterladen einer Fassung: `creative_get_generations` mit Flow und Kennung der Fassung, dann die `full_res_url` laden
und als `<name>.mp3` nach `asset-src/sound/` legen.

## Gruppe 1 (eingebaut in Alpha 0.47)

| Name | Fassung 1 | Fassung 2 | gewählt |
|---|---|---|---|
| cruise_on | zwZG8EnnqwofHbhvSkJf | ravj0h1H4jqwVabbLJ0A | 1 |
| cruise_off | 3HogNshVMKnQsXPKRM3E | b2FiLGD8Gzt0CD0okt95 | 2 |
| rocket_fire | 25IyNKJMVSehBdO6Onor | T8jVer1KdyKthXf5dAwu | 2 |
| warn_hull | eg56oj695aD4TxVs9sPY | R0kWkAWO5Otk7Xh5ZMLc | 2 |
| warn_shield | 6A8FoLIDv36aNFp1bywO | uFzRvEmK3jsfJVG8XkNh | 1 |
| warn_heat | SCDe6UXx0uhnfdEPgZHs | OxfUEXs62Lo1MaA4M7Bj | 1 |

## Gruppe 2 (eingebaut in Alpha 0.48; gewählt: ferrox_attack 1, ferrox_death 1, torpedo_fire 1, entry 1, success 2, rank_up 2)

| Name | Fassung 1 | Fassung 2 | Einbau geplant |
|---|---|---|---|
| ferrox_attack | k07svusLHTCwug9urZjC | et5glBthtD88qtFZu1V0 | wenn ein Ferrox schießt (combat.ts) |
| ferrox_death | coJ5dmBwp1qheklVcj8L | BVjdIBVUgj01wdF9Qepx | beim Zerstören, zusätzlich zur Explosion |
| torpedo_fire | 3MIgR0cJttJ5OXWnRlhK | gQOzOPDr0PQkwekNDXcr | fireTorp in combat.ts |
| entry | OX6Tg7UgjoHoQ75z8JQf | 6i9tWNLtuSRWa4cm9l6J | startEntry in main.ts |
| success | zeJjZd2y2h0RVTQjdqZN | 51XKDmIcA5vOO0xySzKE | Auftrag/Mission erfüllt (dock.ts, missions.ts) |
| rank_up | cvdCCJAgN2jLX4fZDWxo | r7ruA3NM1veBsCBolAdH | Rang gestiegen (reputation.ts) |

## Gruppe 3: Waffenlinien und Kasino (30.12.2026, eingebaut)

Flow `aGY4g5IDj7pi28eeNI22` („Letzte Crew – Klänge Waffen und Kasino“), Modell `eleven_text_to_sound_v3`, 1 bis 8 Credits je Fassung. Je Klang entstanden zwei bis vier Fassungen;
ausgewählt wurde nach Wellenform und Spektrum, nicht nach Gehör. Kurze Vorgaben (0,5 s) gerieten oft leise und dumpf, mit 1,2 bis 2 s Länge kamen klare Anschläge: neue Klänge lieber länger erzeugen und schneiden.
Bearbeitung: mono, 44,1 kHz, Tiefen unter 28 Hz weg, vorn auf den Einsatz geschnitten, hinten ausgeblendet, Lautheit je Gruppe gleich (Schüsse −13 dB, gedämpft −16 bis −18, Mechanik −19, Kasino −20; lautester 50-ms-Abschnitt über 150 Hz).
Dateien `asset-src/sound-lazy/<name>.ogg`, eingetragen mit `node scripts/build-klaenge.mjs hw_ ka_ amb_kasino`.

| Datei | Kennung der Fassung | Ausschnitt | Prompt |
|---|---|---|---|
| `hw_s_kp29_0` | `QilnW69f6EWG419VSqNZ` | 0 bis 0,7 s | 9mm service pistol, exactly one shot, sharp snappy crack with tight punch, short tail, video game weapon sound |
| `hw_s_kp29_1` | `vZXzElftAuSu3784zdlQ` | 0 bis 0,7 s | 9mm service pistol, exactly one shot, sharp snappy crack with tight punch, short tail, video game weapon sound |
| `hw_s_kp29_2` | `3xTA4fAXEjMVqYrCLCfX` | 0 bis 0,7 s | One single 9mm service pistol gunshot, sharp dry crack with a tight punch, close-mic, short outdoor tail |
| `hw_s_km24_0` | `8PVHEWpU15V0oAm6Fd5Z` | 0 bis 0,6 s | Compact submachine gun, exactly one shot, snappy bright crack with light punch, short tail, video game weapon sound |
| `hw_s_km24_1` | `UlfDFcIhDrLkp7hqz94w` | 0 bis 0,6 s | Compact submachine gun, exactly one shot, snappy bright crack with light punch, short tail, video game weapon sound |
| `hw_s_km24_2` | `QaW4fhbqNdh3HJD1kQNw` | 0 bis 0,6 s | One single submachine gun shot, compact 9mm, snappy tight crack with light metallic bolt clack, close-mic, very short tail |
| `hw_s_ka68_0` | `eHOClil339fWom3ZSGRW` | 0 bis 0,9 s | Loud powerful assault rifle, exactly one shot, sharp cracking attack with deep bass punch, outdoor tail, video game weapon sound |
| `hw_s_ka68_1` | `sJNZZLfP23LWxQx7QWcR` | 0 bis 0,9 s | Loud powerful assault rifle, exactly one shot, sharp cracking attack with deep bass punch, outdoor tail, video game weapon sound |
| `hw_s_ka68_2` | `yhR0fDgwgFO2byetWVvr` | 0 bis 0,9 s | Loud powerful assault rifle, exactly one shot, sharp cracking attack with deep bass punch, outdoor tail, video game weapon sound |
| `hw_s_kf12_0` | `05aZdYQy1I7JPFa36Cgm` | 0 bis 0,36 s | One single 12 gauge shotgun blast, massive deep boom with wide gritty burst, close-mic, short tail, no pump action |
| `hw_s_kf12_1` | `8rm6zWRWkOQMX6JAVJJt` | 0 bis 0,36 s | One single 12 gauge shotgun blast, massive deep boom with wide gritty burst, close-mic, short tail, no pump action |
| `hw_s_ks86_0` | `BPJYDUAKVoyq7VUfrNbu` | 0 bis 1,6 s | One single heavy sniper rifle gunshot, .338 magnum, violent supersonic crack and deep boom, long rolling outdoor echo, no bolt action |
| `hw_s_ks86_1` | `pzdpdtM35Aa9GFVw8dbM` | 0 bis 1,6 s | One single heavy sniper rifle gunshot, .338 magnum, violent supersonic crack and deep boom, long rolling outdoor echo, no bolt action |
| `hw_s_ks86_2` | `v2Yu97iTjtSE50deDuE4` | 0 bis 1,6 s | One single heavy sniper rifle gunshot, .338 magnum, violent supersonic crack and deep boom, long rolling outdoor echo, no bolt action |
| `hw_s_kg86_0` | `VP1sGr78x7RjLTqFvnpv` | 0 bis 0,7 s | Heavy machine gun, exactly one shot, huge punchy thump with hard crack and metallic ring, short tail, video game weapon sound |
| `hw_s_kg86_1` | `Z8xWxWmLoTWMJSg5Zd1E` | 0 bis 0,7 s | Heavy machine gun, exactly one shot, huge punchy thump with hard crack and metallic ring, short tail, video game weapon sound |
| `hw_s_kg86_2` | `xLPin7bmkYc0wPCs20Rb` | 0 bis 0,7 s | Heavy machine gun, exactly one shot, huge punchy thump with hard crack and metallic ring, short tail, video game weapon sound |
| `hw_s_ke40_0` | `88vTyUJevCLZfY7whu76` | ganz | Electromagnetic railgun firing once, instant electric snap and hypersonic metallic crack, deep bass slam, sizzling electric tail |
| `hw_s_ke40_1` | `gqvsfv05iqo3g9lt23Yo` | ganz | Electromagnetic railgun firing once, instant electric snap and hypersonic metallic crack, deep bass slam, sizzling electric tail |
| `hw_s_ke40_2` | `nB1RmrqCTIvKOn71HaI4` | ganz | Electromagnetic railgun firing once, instant electric snap and hypersonic metallic crack, deep bass slam, sizzling electric tail |
| `hw_s_vl15_0` | `6ShCTUk3IsdRXcISBTh7` | ganz | Small energy pistol firing once, short clean laser zap with a crisp electric snap and light punch, no reverb |
| `hw_s_vl15_1` | `ttC0dmRNs37X3BtRj46G` | ganz | Small energy pistol firing once, short clean laser zap with a crisp electric snap and light punch, no reverb |
| `hw_s_vm35_0` | `IdKUXDlG0DnThMADHQH7` | ganz | Single tiny pulse from a sci-fi energy submachine gun, very short tight electric blip with a snappy click, dry |
| `hw_s_vm35_1` | `jdUCjI3s4f6FvLbIXUk4` | ganz | Single tiny pulse from a sci-fi energy submachine gun, very short tight electric blip with a snappy click, dry |
| `hw_s_va60_0` | `GMS64aZp2XrvbiNSoCTL` | ganz | Sci-fi energy rifle firing one shot, punchy plasma bolt with low thump and bright electric crack, dry, short decay |
| `hw_s_va60_1` | `V6jFC7bG5irTnaTbTVgF` | ganz | Sci-fi energy rifle firing one shot, punchy plasma bolt with low thump and bright electric crack, dry, short decay |
| `hw_s_va60_2` | `xDiUpOLzwSXZecylGqsA` | ganz | Sci-fi energy rifle firing one shot, punchy plasma bolt with low thump and bright electric crack, dry, short decay |
| `hw_s_vf90_0` | `ML1jMP3v9VOqJdEWyTvq` | ganz | Sci-fi energy shotgun blast, one shot, wide burst of crackling plasma with heavy bass punch and searing sizzle |
| `hw_s_vf90_1` | `uSRFRfr5bXTzIZbhCDUA` | ganz | Sci-fi energy shotgun blast, one shot, wide burst of crackling plasma with heavy bass punch and searing sizzle |
| `hw_s_vs300_0` | `DFfsFRhgxpnD2ubHI5Qt` | ganz | Sci-fi beam sniper rifle firing once, immediate piercing concentrated beam discharge, deep impact thump, long shimmering energy tail |
| `hw_s_vs300_1` | `ZhMth2tJr7APmWMGn2UM` | ganz | Sci-fi beam sniper rifle firing once, immediate piercing concentrated beam discharge, deep impact thump, long shimmering energy tail |
| `hw_s_vs300_2` | `xxvVUwq0WhJuPldPkgL8` | ganz | Sci-fi beam sniper rifle firing once, immediate piercing concentrated beam discharge, deep impact thump, long shimmering energy tail |
| `hw_s_vg120_0` | `1ZuiCWTgYYFDVzrCxx4A` | ganz | One single shot of a heavy sci-fi rotary energy cannon, thick electric thud with gritty plasma snap, dry, very short |
| `hw_s_vg120_1` | `5LQhXV29F9lIh9DhqBku` | ganz | One single shot of a heavy sci-fi rotary energy cannon, thick electric thud with gritty plasma snap, dry, very short |
| `hw_s_vg120_2` | `GR9qIjMyopBSSwReRg69` | ganz | One single shot of a heavy sci-fi rotary energy cannon, thick electric thud with gritty plasma snap, dry, very short |
| `hw_s_vb80_0` | `0myg0P2yfGhXV5sPAG6w` | ganz | Tesla arc cannon discharge, one violent lightning bolt snap, crackling high voltage electricity with a bass thunderclap |
| `hw_s_vb80_1` | `C28MJFOTpmDHHvPK3jiW` | ganz | Tesla arc cannon discharge, one violent lightning bolt snap, crackling high voltage electricity with a bass thunderclap |
| `hw_s_vb80_2` | `grBKircWSvfWjLOrex7I` | ganz | Tesla arc cannon discharge, one violent lightning bolt snap, crackling high voltage electricity with a bass thunderclap |
| `hw_s_hr58_0` | `F1cKq2WaSqGDbYqKslVv` | 0 bis 1,1 s | One single old heavy revolver gunshot, loud barking boom with sharp crack, black powder grit, western style, short echo |
| `hw_s_hr58_1` | `bnQvckpbKYLOFYrqftRv` | 0 bis 1,1 s | One single old heavy revolver gunshot, loud barking boom with sharp crack, black powder grit, western style, short echo |
| `hw_s_hr58_2` | `lIXaGm11BLGQwJha3bag` | 0 bis 1,1 s | One single old heavy revolver gunshot, loud barking boom with sharp crack, black powder grit, western style, short echo |
| `hw_s_hm32_0` | `cexhM3UYRaMyEB2K3HnZ` | 0 bis 0,6 s | Vintage 1930s submachine gun, exactly one shot, hollow chunky bang with clattering heavy bolt, short tail, video game weapon sound |
| `hw_s_hm32_1` | `msuT0CcfpjWN60rzAFgw` | 0 bis 0,6 s | Vintage 1930s submachine gun, exactly one shot, hollow chunky bang with clattering heavy bolt, short tail, video game weapon sound |
| `hw_s_hm32_2` | `QFD5l0s39dwP07gDQreR` | 0 bis 0,6 s | One single shot of a World War 2 open-bolt submachine gun, rough hollow pop with loud clanking steel bolt, close-mic, very short |
| `hw_s_hu38_0` | `LB86C8eGHYqRR8zJ8FAI` | 0 bis 0,9 s | One single old lever-action carbine gunshot, bright cracking bang with warm woody body, short valley echo, no lever sound |
| `hw_s_hu38_1` | `fSSjFe85Fkj6NM0ooX9f` | 0 bis 0,9 s | One single old lever-action carbine gunshot, bright cracking bang with warm woody body, short valley echo, no lever sound |
| `hw_s_hu38_2` | `o2AsV03t5Mp1dwI5a2a2` | 0 bis 0,9 s | One single old lever-action carbine gunshot, bright cracking bang with warm woody body, short valley echo, no lever sound |
| `hw_s_hf16_0` | `k8oBpN8dbZhltcvwsrq1` | 0 bis 1,2 s | Old double-barrel shotgun, exactly one shot, massive deep boom with wide blast, rolling tail, video game weapon sound |
| `hw_s_hf16_1` | `qGawJgdPpvxQb9iUWHxY` | 0 bis 1,2 s | Old double-barrel shotgun, exactly one shot, massive deep boom with wide blast, rolling tail, video game weapon sound |
| `hw_s_hl90_0` | `H7mViE5R5tGhrywbRzUp` | 0 bis 1,7 s | One single antique long buffalo rifle gunshot, huge deep cannon-like boom with long rolling echo across a valley |
| `hw_s_hl90_1` | `kd7Yt7j8VBSeZS72G2uf` | 0 bis 1,7 s | One single antique long buffalo rifle gunshot, huge deep cannon-like boom with long rolling echo across a valley |
| `hw_s_hl90_2` | `zCnlEVTNTaE0B7Booj7m` | 0 bis 1,7 s | One single antique long buffalo rifle gunshot, huge deep cannon-like boom with long rolling echo across a valley |
| `hw_s_hg75_0` | `eJCSq2k7tk7dV6gn2S5y` | 0 bis 0,6 s | Vintage pan-fed light machine gun, exactly one shot, rough booming bang with rattling steel, short tail, video game weapon sound |
| `hw_s_hg75_1` | `JejywonyzSI2pdWmG2sU` | 0 bis 0,6 s | One single shot of an old pan-magazine light machine gun, heavy chugging bang with clattering steel, close-mic, very short |
| `hw_s_hg75_2` | `ZL9SLSimoT1l4hDwew6T` | 0 bis 0,6 s | One single shot of an old pan-magazine light machine gun, heavy chugging bang with clattering steel, close-mic, very short |
| `hw_d_pistole_0` | `Jnsn7S83tuQ9aL2498Fj` | ganz | Silenced pistol fired one time, movie style, punchy muffled pfft with crisp metallic slide clack, close, dry, silence after |
| `hw_d_pistole_1` | `X6eE10gvmQN22aLAJA4Z` | ganz | Silenced pistol fired one time, movie style, punchy muffled pfft with crisp metallic slide clack, close, dry, silence after |
| `hw_d_gewehr_0` | `9AmxK44bVI3f75wpLemq` | ganz | Suppressed rifle, exactly one shot, tight muffled thud with a short air burst, dry, video game weapon sound |
| `hw_d_gewehr_1` | `WNyiWxJn8otPlhRhVSIp` | ganz | Suppressed rifle, exactly one shot, tight muffled thud with a short air burst, dry, video game weapon sound |
| `hw_d_schwer_0` | `DCLsBXquwDfRX23O6SDt` | ganz | Suppressed heavy sniper rifle, exactly one shot, deep muffled thump with long air whoosh, video game weapon sound |
| `hw_d_schwer_1` | `JckF5q4LPW4KHBfGjYqb` | ganz | Suppressed heavy sniper rifle, exactly one shot, deep muffled thump with long air whoosh, video game weapon sound |
| `hw_d_energie_0` | `FWgxtbg7EYEFl6cZbwEa` | ganz | Silenced energy weapon firing once, soft dampened electric pfft with low hum, dry, very short |
| `hw_d_energie_1` | `q6070gvthPshzCssttss` | ganz | Silenced energy weapon firing once, soft dampened electric pfft with low hum, dry, very short |
| `hw_pumpe_auf` | `0G4tMHdTe1U6iM7M8gtv` | 0,05 bis Ende s | Pump-action shotgun racked once, crisp metallic chk-chk, back and forward, close-mic, dry |
| `hw_pumpe_zu` | `O7P87Ci9bAGeqWB0V7Br` | 0,2 bis Ende s | Pump-action shotgun racked once, crisp metallic chk-chk, back and forward, close-mic, dry |
| `hw_repetieren_auf` | `UOJNoklex9UE9lxrGo6l` | 0,28 bis 0,62 s | Loud clear foley: sniper rifle bolt pulled back, then pushed forward and locked, two distinct metallic clacks, isolated |
| `hw_repetieren_zu` | `UOJNoklex9UE9lxrGo6l` | 0,76 bis 1,25 s | Loud clear foley: sniper rifle bolt pulled back, then pushed forward and locked, two distinct metallic clacks, isolated |
| `hw_hebel_auf` | `eQCt1lG1b5ujwDgk7DiI` | 0,05 bis 0,6 s | Loud clear foley: western lever-action rifle cocked, lever down then up, two quick metallic clacks, isolated |
| `hw_hebel_zu` | `eQCt1lG1b5ujwDgk7DiI` | 0,72 bis 1,2 s | Loud clear foley: western lever-action rifle cocked, lever down then up, two quick metallic clacks, isolated |
| `hw_schiene_laden` | `9F2IaRm4AhXo6Jq7EYtu` | ganz | Railgun capacitors recharging, rising electric whine that ends with a solid ready click, dry |
| `hw_strahl_laden` | `V5YnrxwtlhJx5LtYP1DA` | 0 bis 1 s | Sci-fi beam rifle cooling and recharging, soft vent hiss, then smooth rising energy hum with a small confirming click |
| `hw_bogen_laden` | `CeVkhtgMozkHJes6Fy2M` | ganz | Plasma ball building up between two electrodes, crackling buzzing electricity growing in intensity, short |
| `hw_pist_raus` | `qUujYWO99X2If9aJ06Kj` | 0,18 bis Ende s | Pistol magazine release click and magazine sliding out of the grip, close-mic, dry |
| `hw_pist_rein` | `Uz0aMRQQNbZUQPQGoRr7` | ganz | Pistol magazine pushed into the grip and slapped home, firm click, close-mic, dry |
| `hw_pist_schlitten` | `TVUjPJiw5LRgA23tftHh` | ganz | Pistol slide released and snapping forward once, sharp metallic clack, close-mic, dry |
| `hw_mag_raus` | `laPhleI9Ry2MK4mBotx8` | ganz | Assault rifle magazine unlatched and pulled out, metal click and polymer scrape, close-mic, dry |
| `hw_mag_rein` | `oXSBfx2wjFsUB9NikirA` | 0 bis 0,36 s | Loud clear foley: rifle magazine slammed into the magwell, one hard metallic click-clack, isolated, silence after |
| `hw_mag_spann` | `CisieHVuI3vVZA4oO72V` | ganz | Assault rifle charging handle pulled back and released, metallic slide and hard snap forward, close-mic, dry |
| `hw_trommel_rein` | `0yyY9ssrVHVMPS8A1CQB` | 0,18 bis Ende s | Heavy drum magazine full of cartridges rattling as it is seated into a gun, weighty metal clunk lock, close-mic, dry |
| `hw_mg_auf` | `lIwOo2Hs2ZpqLIMdDQCn` | ganz | Loud clear foley: heavy steel machine gun top cover latch released and lid swung open with a clank, isolated, silence after |
| `hw_mg_kasten` | `C0Qp1cfAFufBNawr349X` | ganz | Metal ammunition box detached from a machine gun, heavy latch clunk and hollow tin scrape, close-mic, dry |
| `hw_mg_gurt` | `GmTSiUZOSHirg0k7wkH6` | ganz | Linked ammunition belt being pulled and laid into a machine gun, jingling brass cartridges and metal links, close-mic, dry |
| `hw_mg_zu` | `UHKpbuFdLBZO72m3SdJa` | 0 bis 0,6 s | Loud clear foley: heavy steel machine gun top cover slammed shut, one solid metal clack, isolated, silence after |
| `hw_zelle_raus` | `jWwgQ1LTUe0bcijs2Dlg` | ganz | Sci-fi energy cell ejected from a weapon, latch click, short pressurized hiss and power-down whine, dry |
| `hw_zelle_rein` | `MjW792k8grGAZoCzlnp5` | ganz | Sci-fi energy cell slotted into a weapon, precise mechanical clunk with a magnetic lock, dry |
| `hw_zelle_an` | `Z7tU5CIM5GA5C13wrRgi` | ganz | Energy weapon powering up, quick smooth rising charge hum ending in a soft ready tone, dry |
| `hw_rev_auf` | `WGbHLIIh9YbCuVZ62E6Q` | ganz | Old top-break revolver unlatched and hinged open, metallic click and creak, close-mic, dry |
| `hw_rev_huelsen` | `AHGSded5S0OHiswdv99Q` | ganz | Handful of six empty brass casings dropping and tinkling on a metal floor, close-mic |
| `hw_rev_rein` | `5F5A4ZpFwa5KgCH4buOV` | ganz | Six cartridges sliding into a revolver cylinder together with a speedloader, soft brass clicks, close-mic, dry |
| `hw_rev_zu` | `MJhop9bHf0bLyEdX7sTU` | 0,2 bis Ende s | Revolver snapped shut with a firm steel click, then the cylinder spinning briefly, close-mic, dry |
| `hw_hahn` | `7P1KfEl0GYg3TpSiSXOM` | ganz | Old gun hammer cocked back once, crisp double steel click, close-mic, dry |
| `hw_patrone` | `qWVleu6n9pEdA8ZYZPEc` | 0,64 bis 1,1 s | Loud clear foley: one cartridge loaded into a lever-action rifle tube, metallic slide and spring click, isolated, silence after |
| `hw_flinte_auf` | `Pi7eg5YV4P05zWNMHUEj` | ganz | Double-barrel shotgun broken open, latch click and hinge clunk, close-mic, dry |
| `hw_flinte_huelsen` | `resrb2IEzz7jTEzwtKHk` | ganz | Two empty shotgun shells ejected with a pop, bouncing hollow on the floor, close-mic |
| `hw_flinte_rein` | `MaBQshoOoVl1ytt3OtNR` | 0,25 bis 0,62 s | Loud clear foley: two shells dropped into a break-action shotgun one after the other, two hollow metallic thunks, isolated |
| `hw_flinte_zu` | `CdiKtm4ThJkCl0RHrmrz` | ganz | Double-barrel shotgun snapped shut, one solid heavy steel and wood clack, close-mic, dry |
| `hw_block_auf` | `ZBxvt55q6Pls4k9QfyXi` | ganz | Antique falling-block rifle lever pulled down, breech block sliding open, heavy oiled steel, one brass casing pinging out, close-mic, dry |
| `hw_block_rein` | `p3hKQZq4KhOQ46MmRSqt` | ganz | One large brass rifle cartridge slid into a steel chamber, smooth scrape and soft seat, close-mic, dry |
| `hw_block_zu` | `4xgb0qALy6hsLwV9ALgG` | ganz | Loud clear foley: old rifle breech block closed by its lever, one deep heavy steel clunk, isolated, silence after |
| `hw_teller_raus` | `MVOBbOhzMNZuKkWsUqSk` | ganz | Round pan magazine lifted off the top of an old machine gun, latch click and tin plate scrape, close-mic, dry |
| `hw_teller_rein` | `HQWuC2x78DqNy10H5dGL` | ganz | Heavy round pan magazine dropped onto an old machine gun and rotated into its lock, rattling cartridges, steel ratchet and clunk, dry |
| `hw_blech_raus` | `hAcWMdDwNHnz7r2Dkmiu` | ganz | Old sheet-metal stick magazine pulled out of a vintage submachine gun, rough tinny scrape and click, close-mic, dry |
| `hw_blech_rein` | `9koc8hbfhx0gQSSklh4o` | ganz | Old sheet-metal stick magazine shoved into a vintage submachine gun, tinny knock and latch snap, close-mic, dry |
| `hw_holt_spann` | `PwFcd6j6syXW2AXQY3Yg` | ganz | Heavy open bolt of a vintage machine gun pulled back and caught, long steel scrape and loud clack, close-mic, dry |
| `ka_marke0` | `0Sq3hgreZhWUAz3JGkFx` | ganz | Loud clear foley: one casino poker chip dropped onto another chip, bright ceramic clack, isolated, silence after |
| `ka_marke1` | `BZlGSwEWfOrnAQSsvuaE` | ganz | Loud clear foley: one casino poker chip dropped onto another chip, bright ceramic clack, isolated, silence after |
| `ka_marke2` | `i3TDLQ1cXRfgt5zoUJpK` | ganz | Loud clear foley: one casino poker chip dropped onto another chip, bright ceramic clack, isolated, silence after |
| `ka_marken0` | `1JbOdbcfFPsCG6iru8VD` | ganz | Stack of clay poker chips pushed across a felt table and clattering together, close-mic, dry |
| `ka_marken1` | `GFTIX6ZKUDMn8OKDdSDs` | ganz | Stack of clay poker chips pushed across a felt table and clattering together, close-mic, dry |
| `ka_karte0` | `Sjpntm0TSSJACawxrbAT` | ganz | One single playing card dealt, sliding across a felt table, quick soft swish and flick, close-mic, dry |
| `ka_karte1` | `Vi9jTYtToRyx0PpdxZgW` | ganz | One single playing card dealt, sliding across a felt table, quick soft swish and flick, close-mic, dry |
| `ka_aufdecken0` | `4dV3tyntcpchiVcuqJNh` | ganz | Loud clear foley: a playing card snapped face up onto a table, one crisp paper flick and slap, isolated, silence after |
| `ka_aufdecken1` | `oo50dKoEgUPFUUXCyHgd` | ganz | Loud clear foley: a playing card snapped face up onto a table, one crisp paper flick and slap, isolated, silence after |
| `ka_klatsch0` | `liJiqH54Hhe7PnYv3eVw` | ganz | Loud clear foley: one single hand clap, crisp, close-mic, small room, isolated, silence after |
| `ka_klatsch1` | `rpdDSn0HxsW4iinKoVBJ` | ganz | Loud clear foley: one single hand clap, crisp, close-mic, small room, isolated, silence after |
| `ka_glas0` | `YhcboojavBQZIus3zqHu` | ganz | Heavy whisky glass set down on a wooden bar counter, one gentle solid clink, close-mic, dry |
| `ka_glas1` | `tiEPrXZ2jVQCMgPcyoZZ` | ganz | Heavy whisky glass set down on a wooden bar counter, one gentle solid clink, close-mic, dry |
| `ka_schluck0` | `wVhRcnf2wwaTygZuOWEs` | ganz | Loud clear foley: a person drinking, short sip and two swallowing gulps, close-mic, isolated, silence after |
| `ka_schluck1` | `ow8trvmX3AhuiQNZxmJl` | ganz | Person taking one sip of a drink from a glass and swallowing, subtle gulp, ice clinks lightly, close-mic, dry |
| `ka_kugel_klack0` | `QnNlT2nFoMHlMY8UHXeS` | 0 bis 0,12 s | Loud clear foley: small hard ball bouncing once on a wooden and metal roulette wheel, one bright click, isolated, silence after |
| `ka_kugel_klack1` | `hiG3BCeRchQETY4jDSMz` | 0,23 bis 0,4 s | Loud clear foley: small hard ball bouncing once on a wooden and metal roulette wheel, one bright click, isolated, silence after |
| `ka_kugel_klack2` | `xHi2hnlvS8i7pyieTRBd` | 0,16 bis 0,27 s | Loud clear foley: small hard ball bouncing once on a wooden and metal roulette wheel, one bright click, isolated, silence after |
| `ka_schuetteln0` | `YG28MT3Wl8d6xgWrMM36` | ganz | Metal cocktail shaker with ice shaken one single time, one short icy rattle, close-mic, dry |
| `ka_schuetteln1` | `sUzFQoTvjGsfg5qDQrYy` | ganz | Metal cocktail shaker with ice shaken one single time, one short icy rattle, close-mic, dry |
| `ka_kasse` | `qk3gkMyZe5beSnapnffG` | ganz | Casino cashier counting out poker chips, a quick riffle of clay chips and a stack set down, close-mic, dry |
| `ka_riffeln` | `UZansvkZQo6BYPTuWNkg` | ganz | Deck of playing cards riffle shuffled once, fast fluttering cards then bridge, close-mic, dry |
| `ka_faecher` | `JJ5m9WDWc2ykh2QLwb8K` | ganz | Deck of playing cards spread in a long ribbon fan across a felt table, one smooth papery sweep, close-mic, dry |
| `ka_kugel_fach` | `cCv8vLIWt9basWPaMFoC` | ganz | Roulette ball dropping into its numbered pocket and settling, short clatter then still, close-mic, dry |
| `ka_muenze_wurf` | `HR1Xxo01ZcbLt1B1jeOw` | ganz | Coin toss: one bright metallic ping as a thumb flips a coin, ringing out and fading, isolated, silence after |
| `ka_muenze_fall` | `O4IrQgobZR2rEk1yGBe0` | ganz | Loud clear foley: large metal coin dropped on a table, spinning and wobbling down to a stop, isolated, silence after |
| `ka_automat_start` | `mAR6iLKFEOrnO4M55gmZ` | ganz | Vintage slot machine lever pulled down, ratcheting mechanical clunk and reels starting to spin, close-mic |
| `ka_automat_stopp` | `wag457rVyvTmMMMh3UT6` | ganz | One slot machine reel stopping, single solid mechanical clunk, close-mic, dry |
| `ka_automat_gewinn` | `jjHKukb6UxzJcS6NpHOx` | ganz | Slot machine jackpot, ringing mechanical bell and a stream of metal coins pouring into a steel tray |
| `ka_gewinn` | `N6T1LKG4BTjRNgO6SU05` | ganz | Short elegant casino win chime, three warm rising bell notes, pleasant, clean |
| `ka_verloren` | `4WRu274zL6qk8juOZ6GB` | ganz | Short soft losing sound for a casino game, two low muted falling notes, subtle, clean |
| `ka_giessen` | `4jjvyoiGh2OBhCG7gKQV` | ganz | Drink poured into a glass over ice cubes, liquid gurgling with rising pitch, ice cracking softly, close-mic, dry |
| `ka_taste` | `4A3VeNgWzySsV3qcsCAs` | ganz | Loud clear foley: big plastic arcade push button pressed, one springy click, isolated, silence after |
| `ka_klopf` | `jRvxHQQHFbJwOvwyNOlD` | ganz | Knuckles knocking once on a felt covered wooden table, single dull knock, close-mic, dry |
| `ka_gong` | `JAmV9KmrVNAn0jt0fZuj` | ganz | Elegant public address chime before an announcement, two soft descending bell tones, slight hall reverb |
| `ka_jubel` | `UMTOk6lccML8jbI89AWT` | ganz | Small group of casino guests cheering and clapping briefly after a big win, indoor lounge, no words |
| `ka_kugel_lauf` | `AI2NqnyW0DEzb442jUgb` | ganz | Ivory ball spinning fast around a wooden roulette track, continuous smooth rolling whirr, steady loudness, no music, no voices |
| `ka_automat_lauf` | `25oO4xAx6VlZzqItyUT1` | 0,085 bis 1,955 s | Mechanical slot machine reels spinning, steady fast whirring and ticking, constant, no music |
| `amb_kasino` | `4Sq0w1S3bqLNrsbmCt2q` | ganz | Quiet elegant casino lounge ambience, low indistinct crowd murmur, distant chips and glasses clinking, soft room tone, no music, no clear words |

## Noch nicht erzeugt

Schleifen (brauchen die Schleifen-Option, also einen Geräusch-Knoten mit `loop: true`): amb_ship, amb_planet_wind, amb_planet_ice,
amb_planet_lava, torpedo_fly, mother_hum, rover_engine, rover_drill, drone_hum.
Einzeltöne: step_grate0 bis step_grate4, oath.

## Stimmen im Arbeitsbereich

Brummer = eigene Stimme „Brummer“ (`qrAVdiuWINwZUeJuzGA1`) · Hollweg = „Commander Blake“ (`Z2yQ1EdlDmcIgh9Pn4Lw`) ·
Achterberg = „Nora Vale - Mission Control“ (`iV1OKYxbmgRtpzJ2q8kx`) · Erzähler: noch nicht bestätigt
(im Arbeitsbereich liegen „Robert Ranger - Cool Storyteller“ und „Waldfried - Deep, Theatrical“).

## Schleifen (Knoten angelegt, noch NICHT erzeugt)

Eigener Flow: `0gDWtMztf77PvsfH9bZg`. Alle Knoten mit `loop: true`, `prompt_influence: 0.5`.
Vorabschätzung für alle neun mit je zwei Fassungen: 2680 Credits (mit je einer Fassung etwa die Hälfte).
Erzeugen: `creative_run_flow_nodes` mit dem Flow und den Knoten, `generations_count` 1 oder 2.

| Name | Knoten | Länge |
|---|---|---|
| amb_ship | dDsqs1y8epkwTAGn1r3T | 22 s |
| amb_planet_wind | NIgQDOpViyr4EGGX0fgJ | 22 s |
| amb_planet_ice | kr2wnMO0LtyeFRLtKr4p | 22 s |
| amb_planet_lava | Ba1GGb5y0KHdJBlJ7iq1 | 22 s |
| torpedo_fly | P71w0NsYgWEW0Ec4aOFS | 6 s |
| mother_hum | n1CC7xKlsw25RX4Lm1vV | 20 s |
| rover_engine | clNVjMc1Tdw5WfGjyRVZ | 8 s |
| rover_drill | IvSZXQmkS3ogrNY41cz3 | 6 s |
| drone_hum | I9D3fJfnOBe6sQ5btAD1 | 6 s |

### Schleifen erzeugt (je eine Fassung, zusammen 446 Credits)

amb_ship 3kEn6ntPBAtSYerZWHG2 (Sitzung 6kOceWbFpFL0F7I1HK87) · amb_planet_wind qK0MwuTxtcsgmEUcxSLe (wPY4howY7YmboA2IMluu) ·
amb_planet_ice ZxlCaEfKayhJG5gLhKix (6jKgD4XBcRXS71zo5iSi) · amb_planet_lava 5zwFp5RE4WjWt6qlzu1G (c6Rd3MNDkGJrmFPlg5y6) ·
torpedo_fly 3POg5r1TwtnzjSwamGdm (UDxWRJeASEaERAvwIQvd) · mother_hum ebrs84M2IrnZSLw1jsAT (aRJyeBamv9c1MCRGbVlW) ·
rover_engine RSeEAYVXo9PJ4crTnrbz (mlHZcpilFX6Sz4CzfF1y) · rover_drill gOCI7YaMNtenqaRWbKqJ (rnTpHFpLTyOO5nu9Kbv8) ·
drone_hum dJOnd9khwN5DCHaICDz8 (W1DOX28cysXVFzZEHBxk)

## Stand Alpha 0.50

Alle Geräusche aus docs/sound/prompts.md sind erzeugt und eingebaut. Zuletzt: step_grate0 bis step_grate3 (vier Varianten, Laderaum der Pfeil), oath (Vereidigung), Erfolgston auch bei Fraktionsmissionen. Verbrauch am 2026-11-11 insgesamt 1025 Credits.

## Stimmen Kapitel 1 (eingebaut in Alpha 0.57, 2026-11-11)

Flow `DjfXlXQs7BmZdyMK99Kd`, Modell `eleven_v4`, je Zeile eine Fassung. Kosten: 1 Credit je Zeichen des Prompts,
die Regie in eckigen Klammern zählt mit. Zusammen 3.394 Credits (Hollweg 1.032, Tamm 1.389, Krull 461, Roth 273, Brummer 239).
Texte und Regie: docs/voice/kapitel1.md. Dateien: asset-src/voice/kapitel1/<Kennung>.mp3.

Stimmen: Hollweg „Commander Blake“ · Brummer eigene Stimme · Tamm „Maria - Autorin - warm und freundlich“ (`7SPou3nQ7wlCIHhDegzd`) ·
Krull „Moreana - Dark, Charismatic, Seductive“ (`V8IDMv79XsMfnx3b9E2U`) · Roth „Lola - Female Action Character“ (`KzAyD2tTf9r77ytc2bYC`).

| Kennung | Fassung | Kennung | Fassung |
|---|---|---|---|
| k01_hollweg | 9VgVZvk161LJk9IteYry | k02_hollweg | bvuBohDVeG9yvW1ZRyt1 |
| k03_tamm | ZOCLJZN0RUKmPDpmZuVK | k04_tamm | 7zfyivHjTAtbsiGVZQxX |
| k05_tamm | wsEGn9CDH8PgNRZYPRWL | k06_tamm | whVCaKjHSfx51Rib28Vp |
| k07_tamm | kCmVKbRqT7EBa5kcqeDv | k08_tamm | i8hcOqnPKz2ywravL1Q8 |
| k09_tamm | OyXIuvLuaU4VC1zzimfF | k10_tamm | TUBnEYwFzxWsJhfcZ0CI |
| k11_tamm | JynPQ6NvfUEpY2ZGSVTB | k13_hollweg | agRqVuUpMqiIDCdglrHT |
| k14_tamm | tfVVzuBups5lGowtAuYY | k15_tamm | XvkNV4vAQHDBv9p5jhJw |
| k16_hollweg | cGxfLxweCRZ8jMs4oApn | k17_hollweg | xH1wd1vNCkzVj9VgdUIX |
| k18_hollweg | GsyMFkH7ltvO930jlTpR | k19_krull | QkJI0fBRCqREQhImaubj |
| k20_krull | c0VGxWh5IjYvSDQGp8pf | k21_roth | Qotx3WpvX5aRO14RvIGo |
| k22_roth | n3askIUEccJyDCBtSd7g | k23_hollweg | tY3e8fjItoVIWvlOEMqR |
| k24_brummer | VOtDs3WEPyrdvyB3iw4v | k25_brummer | 7EKkYHz3He1OVVS9Cd8Q |
| k26_hollweg | flVjzST38nQjJs2W39Pt | k27_krull | g2fTaULvqO7KGgcxjbnK |

Eine Zeile neu erzeugen: `creative_generate_speech` mit demselben Flow, Text aus der Sprechliste, Stimme wie oben, `generations_count` 1;
die neue Datei unter demselben Namen ablegen und `npm run assets`.


## Stimmen Kapitel 2 (eingebaut in Alpha 0.86, 2026-11-13)

Flow `obTuDaY5TEaVhIP0A2FU`, Modell `eleven_v4`, je Zeile eine Fassung, zusammen **3.124 Credits**. Texte und Regie: docs/voice/kapitel2.md, Dateien: asset-src/voice/kapitel2/<Kennung>.mp3.
Neue Stimmen: Kessler „Leonard Berger – Rough & Resonant“ (`Lpl4mdZ3QP3R1V6iShDZ`), Varga „Irene - reflective thinking“ (`ZswvODxwIaNVszyBPqBF`).
| Kennung | Fassung |
|---|---|
| c01_krull | dHTXKyXzYkfqVQJGyz3b |
| c02_krull | zfgo5ya2UV3nxN6Zh8HP |
| c03_kessler | ss3COIoJV085zO3XXM7H |
| c04_kessler | ykElWMxcqbuoUyv97vU4 |
| c05_kessler | heJLj7ruOVOPtzXzbQDt |
| c06_kessler | 59IyGRynC1ZQYdxyKpuX |
| c07_kessler | 00XpXQKG5lXizdha8UU7 |
| c08_kessler | OSy7pgRiyfySAbYqXXTk |
| c09_kessler | sXmnovBMTvxqzBnZwQnE |
| c10_krull | MG7xEatggdvhf9HpSVQg |
| c11_krull | kZkbWuVR8d1EijGIyf18 |
| c12_roth | dh4VEuR34678N4XR5wp7 |
| c13_krull | vT4Bp5vGPMCNl00DLpG3 |
| c14_roth | q7TTvfGOFI171OvbBKAU |
| c15_krull | rFZ07V4dkO3hJsb8p9WI |
| c16_krull | 5MwYj85dTMBWZJ6IbCuZ |
| c17_varga | pvkH8AswaPC39IUhue42 (neu am 2026-11-14 mit „Leander“, 190 Credits; die erste Fassung 8SlYHEjChajl9YsveO4u war die Frauenstimme „Irene“) |
| c18_roth | sFjOevG7MmcZCEwkh2Pk |
| c19_krull | lN3ZUqrOp6uUnKKiXuwV |
| c20_hollweg | W3KdbICsWT8Bw7Cb5CN7 |
| c21_krull | U3CS8sBuhPfSIselTQ3a |
| c22_kessler | 3FBumF6J1vez7GIOc1Mr |
| c23_hollweg | jW7SIuQZQ7lc1INigvCJ |
| c24_krull | yeqboPMkLcphqgzJergC |
| c25_hollweg | VvwQfw9OC9bIvth7fwe4 |
| c26_krull | tjGPaANXGIFMw3lLmwbc |
| c27_roth | jXUBF0br4YE1R2oASiIX |
| c28_brummer | NFYhJtwmemQXFowEeu3Y |
| c29_brummer | LP5wJ5qErgeSdNzUDtD0 |


## NPC-Rufe (eingebaut in Alpha 0.90, 2026-11-13)

Flow `VZhyu9OiozOx850XHeHN`, Modell `eleven_v4`, je Zeile eine Fassung, zusammen **1.609 Credits**
(Drohnen 222, Andockkontrolle 267, Personal Maks 560, Personal Corinna 560). Texte, Stimmen und Anlässe: docs/voice/npc.md,
Dateien: asset-src/voice/npc/<Kennung>.mp3 (29 Stück). Im Spiel: `bark()` in src/core/audio.ts, Auslöser in src/game/barks.ts.
Eine Zeile neu erzeugen: `creative_generate_speech` mit diesem Flow, Text und Stimme aus docs/voice/npc.md, `generations_count` 1.
Herunterladen: `creative_get_generations` → `full_res_url` unverändert laden (die Signatur nicht URL-kodieren, sonst 403).

## Stimmen Kapitel 3 (eingebaut in Alpha 0.99, 2026-11-13)

Flow `q7tyyVSucSE1DlH6rXWM`, Modell `eleven_v4`, je Zeile eine Fassung. Alle 41 Zeilen erzeugt, zusammen **5.446 Credits** (geschätzt waren 5.019).
Texte und Regie: docs/voice/kapitel3.md, Dateien: asset-src/voice/kapitel3/<Kennung>.mp3.
Neue Stimmen: Brandt „Axel - ruhig, erzählend, leicht rauh“ (`CD5xyRjkR74P5qby9tmm`), Schmelzwerk „Kalle – Raspy & Energetic“ (`LvlM6UD7pLIgPGDeuuxU`),
Maren Hollweg „Elinor - The Gruff Aunt“ (`gDQfVolj9RbmXgumLcOq`). Achterberg im Jahr 31 spricht mit ihrer Stimme „Nora Vale“, in der Regie jünger.

**Achtung, Preis:** Die Stimme „Elinor“ kostet 2,25 Credits je Zeichen statt 1 (d25: 333 statt 148, d30: 266 statt 118). Vor dem Einsatz einer
neuen Stimme eine Zeile mit `estimate_only` und genau dieser Stimme prüfen. Die Zeile **d32_maren** kam deshalb erst nach Rückfrage dazu (169 Credits).

| Kennung | Fassung |
|---|---|
| d01_brummer | qdkZKm1UMfjL2Gs2RHlS |
| d02_hollweg | 8mSTMOdqUd8u672kAR6X |
| d03_roth | mxJMiQZwFIG97sjtZxE4 |
| d04_roth | XqIL4ZEJatPJIAMJx0pH |
| d05_roth | 5m67DSnh56zgpbTOnxGo |
| d06_roth | LZJhR9XHJYs1NNouV1WX |
| d07_roth | BWexAshfZ4PPhGbt7fKK |
| d08_roth | sulLo9dZlA6jl8DO82XT |
| d09_brandt | QbhYExvKEw1bJCp1Twia |
| d10_brandt | 0z3wWw8L5TU32wNGulj8 |
| d11_brandt | kjIQUVjEWmfUX0SbgfAG |
| d12_brandt | ki5Wp9q5bJ5ynsEVDS5b |
| d13_achterberg | SXOdf5XPQ1onLHAZXwGV |
| d14_achterberg | 2mYTcVsnAsxMbWEbqfD6 |
| d15_achterberg | BNLrdR0uDHrna2I1q3IY |
| d16_achterberg | KYiuKMUQ6I65mFmw02Th |
| d17_achterberg | RBbA7rJ6YMmkXilbrpV0 |
| d18_werk | OzxZe7XvcWjBXVYVuNzP |
| d19_werk | iGvq71uiPGxSqdF4oKis |
| d20_roth | 9MUOkGU2kx77FjDqzIdj |
| d21_brummer | 9qcRaI7MkW3qgIbhYFuU |
| d22_brummer | XnMU0i3XzYKgYK5ENKs9 |
| d23_brummer | hsnxMzx0xOnhdB0QFTRU |
| d24_roth | 6wZKv12nXpeg4UjnjyCW |
| d25_maren | 2J523nFAUGe3W9dO3jYz |
| d26_brummer | pwChV0VH7trtyEzwk46A |
| d27_roth | K4BHXUOazQ8xPazvOKXy |
| d28_roth | Czb4Z5NhKIzdY3NqloxI |
| d29_hollweg | wTRreDSYxIJGR3Q7bnNq |
| d30_maren | gkUnus27jnGC9GWLeYB9 |
| d31_achterberg | kxz6Ea4ScQqlIswQZ2Hd |
| d32_maren | KpNU8225DtJD6V9AOBp5 |
| d33_achterberg | nQ88nAdjATYPXsSKLDEF |
| d34_achterberg | LfxBgbDCqD7hkQQeCRBM |
| d35_hollweg | 0di9sxunU64lQlUqw87a |
| d36_roth | sJ82YEniHSA5rSiGsfos |
| d37_roth | aoxofwGUmaQZksOYd0QO |
| d38_hollweg | zULkfQp0VpBx33LPlsf8 |
| d39_krull | z0RErnWx21ngSeMorxgu |
| d40_brummer | 0OVqCy4esEpft05thLrs |
| d41_brummer | AOHmORTNLwo0g8yZj3Jz |

## Stimmen Kapitel 4 (eingebaut in Alpha 1.08, 2026-11-14)

Flow `o5kmPSSAOZAHzoKW6amP`, Modell `eleven_v4`, je Zeile eine Fassung. Alle 43 Zeilen erzeugt, zusammen **5483 Credits** (wie berechnet).
Texte und Regie: docs/voice/kapitel4.md, Dateien: asset-src/voice/kapitel4/<Kennung>.mp3.
Neue Stimmen: Varga „Leander - Warm, Calm, Thoughtful“ (`EFMWG4bgYSD1vaE3P8OS`), Ferrit-Leser „Rocco Robot“ (`ee2pDOfqzj2pBerZvUCH`), beide 1 Credit je Zeichen.
Dazu neu aufgenommen: c17_varga aus Kapitel 2 (190 Credits, im Flow von Kapitel 2).

| Kennung | Fassung |
|---|---|
| e01_brummer | BvpQlVYWkRlowpg4XXRt |
| e02_hollweg | mJVLFVldLH0In1PRMK2m |
| e03_hollweg | Ma6tIqBnXxReOxNSOo1r |
| e04_hollweg | YPZHFDf5DNgmPSaV9Nlv |
| e05_achterberg | LXLMbXEu9r6QBtSup6sT |
| e06_achterberg | 7aqpQmzF8VdFGFZJ01XK |
| e07_hollweg | iOBfMPNP3KlgZ3TeYgLx |
| e08_achterberg | MQS8geoIyUMLdhoiQSXt |
| e09_krull | 81P5SYfB0fIVuNN2HSfF |
| e10_krull | U5I2SkVr8nk5lSvRLtLE |
| e11_krull | R7TNJzflAZHZ8vJ9RqIv |
| e12_krull | w3utuMAxG7PU42NWDNl8 |
| e13_krull | 0DunHHZGPCiVXFj4zeqI |
| e14_krull | RlZrK6oEuhmCg8I9WrEP |
| e15_krull | mo11UBItJxs5FuicF6R7 |
| e16_achterberg | t1P6yzeMtJqyigUWjtcu |
| e17_varga | QBOm8X0DMSjBc2X5NpWL |
| e18_varga | 0nS8YjL82WKSBbHRDOog |
| e19_varga | ZS6Nh7X9RDzrPaTeLHQp |
| e20_leser | 9F4zWKESd0TYGGL0LzBi |
| e21_leser | Htyl4RizjpWN7pKdB129 |
| e22_leser | r4gdjL1fBYYu3ZvOWMX2 |
| e23_leser | 0HXE8rIhm5NZWGVqy65u |
| e24_leser | WHHBNuGELxbGNt1FwnVh |
| e25_leser | Du3JWcidrO0tgQuNHaTG |
| e26_varga | UltSMqjF62NjQgI6hG08 |
| e27_varga | bJ1H0RGW0uy83raRjuG5 |
| e28_achterberg | 3Hy3n91PrDdXFxsUEhaN |
| e29_achterberg | tEGi8hYX2kAa0xkVrVXT |
| e30_hollweg | 7jgavdabOwBVPQIJgcao |
| e31_roth | TN1iyLZFMUMCjG22qi1w |
| e32_krull | ZemVS90YSlYwgskdvlKw |
| e33_brummer | 64lkgYmpoHZTiiz2r1Nw |
| e34_varga | 5CJxuJbbqx8bntquYdEf |
| e35_hollweg | xqWE31kFz6aNvb5QwEFG |
| e36_varga | GBNCPJDtg1UaFgft4fbg |
| e37_achterberg | 7HWd250B2Lu9jm1lsEyq |
| e38_krull | nDvWWtIL7YEAZyU0ccJb |
| e39_krull | 9cT997igeX1v1DG3vikE |
| e40_hollweg | YEHiqTOwawXLP5w7z15D |
| e41_roth | vPznlzzx1cePy1iLOwQt |
| e42_krull | rz7Fm7nAQ8u5KF8qqwUw |
| e43_brummer | C7XR77orwkJGq82FIOod |

## Stimmen Kasino „Feierabend“ (aufgenommen 2026-12-29)

Flow `lZWV5hBihjvxajcIhoed`, Modell `eleven_v4`, je Satz eine Fassung. Alle 392 Sätze erzeugt, zusammen **11.631 Credits** (0,5 je Zeichen samt Regie, wegen 50 % Rabatt).
Texte, Regie und Stimmen: docs/voice/kasino.md, Dateien: asset-src/voice/kasino/<Kennung>.mp3 (zusammen gut 23 Minuten, 29,4 MB).
Einen Satz neu aufnehmen: Datei löschen, `node scripts/kasino-stimmen.mjs _liste.json` nennt den Auftrag, `creative_generate_speech` mit diesem Flow und
`generations_count` 1, danach `node scripts/pack-feierabend.mjs stimmen`. Mehr als etwa 100 wartende Aufträge lehnt ElevenLabs ab (Fehler 429, ohne Kosten).

| Kennung | Fassung |
|---|---|
| ka_ruben_hallo1 | ynxgy029fxYqzfoSsYlK |
| ka_ruben_hallo2 | 6DB2PhZfNN5ncqZ305dq |
| ka_ruben_hallo3 | sKlsBeNKGDlqt8FE6jtu |
| ka_ruben_hallo4 | qC6iGFgugk2OAkxrFvGL |
| ka_ruben_hallo5 | VRfawyPrcnLHJofwE6tE |
| ka_ruben_wieder1 | pxtbSgSOKpPDMoUiAdKJ |
| ka_ruben_wieder2 | 5kvRzWo1pDUPLWaSzlad |
| ka_ruben_wieder3 | opy5ARxZuDS9yRPTF7Bm |
| ka_ruben_wieder4 | i5WTOnnI5wUhTPZoXRwF |
| ka_ruben_ruhe1 | 4wcsUEU2qGN0id4oF4me |
| ka_ruben_ruhe2 | 45umv1csVTsswwq5cIbh |
| ka_ruben_ruhe3 | guyw9JSZJaXJpIO6zSo8 |
| ka_ruben_ruhe4 | aUPjap7d51a7OzBpG0O1 |
| ka_ruben_ruhe5 | SuUsIvPQewflIO3fs5tH |
| ka_ruben_ruhe6 | I8ZALXBskBlBkBMCXPTE |
| ka_ruben_ruhe7 | 3dVN4VJjaaPG14CVrSHy |
| ka_ruben_anrede1 | sbdpQ2IOVouV2v9RXaJ0 |
| ka_ruben_anrede2 | pBsDZYEeeLY0zvccwUuQ |
| ka_ruben_anrede3 | kdx6NzO6JJgnIwfHox87 |
| ka_ruben_anrede4 | 01EFqKVYgjFGHFpfpG0t |
| ka_ruben_kauf1 | XJuYdRmn4RUVTyq85OTx |
| ka_ruben_kauf2 | 2luoa4Y57cuOQUwIvosB |
| ka_ruben_kauf3 | mKw90T93NpdEaEpBj2Sz |
| ka_ruben_kauf4 | HdZP5hRzrSN8nikMG7lf |
| ka_ruben_kauf5 | bYYwzbIvrknGFUhmYkR3 |
| ka_ruben_kaufviel1 | 1X9bwefupxoZmKbuLvXx |
| ka_ruben_kaufviel2 | x9hHj2w3Uhh84Z23l23w |
| ka_ruben_limit1 | 00fHcDzCsas7WxURlVgW |
| ka_ruben_limit2 | 0ULYuhI1mcB6HMPREPr0 |
| ka_ruben_limit3 | L29sHlmysdHDCz4Dzcuo |
| ka_ruben_arm1 | KCH9641N4jDiQTxaffb1 |
| ka_ruben_arm2 | ltjzzmWwhKPcIcYq7iC8 |
| ka_ruben_uebung1 | 5SsuapoWa87GessFskOe |
| ka_ruben_uebung2 | VA0gVrQtDmMfO6dug6CW |
| ka_ruben_pause1 | IiZC3QBy6uzu7TxbFpnL |
| ka_ruben_pause2 | AbV9GnRIYVnSNMDdfxAU |
| ka_ruben_auto_gut1 | 5IGBbBLnamzdrMn8Swnr |
| ka_ruben_auto_gut2 | i3GBKBwCQTsdGeDAUsin |
| ka_ruben_auto_gross1 | SOMVAQDEkZLvg5wzIgWW |
| ka_ruben_auto_gross2 | k91LxGASxjxyIWfB5b0a |
| ka_ruben_tschuess1 | mdFI9f3Za2Dz3dtM1jRj |
| ka_ruben_tschuess2 | 1RIVF8QAY5a8scNlsQbg |
| ka_ruben_tschuess3 | HIx9xu5QEWWqDgVcX4Ct |
| ka_ruben_alarm1 | FQWftTVPpV0nXiUD2DJ0 |
| ka_ruben_alarm2 | c7CG5YWhE8A3x07oLm9A |
| ka_ruben_haus1 | uoNlxraC0yZS0zG6vaWt |
| ka_ruben_spaet1 | nz9mnu1x0NRYVaW3sDYy |
| ka_lorenz_hallo1 | UrJj7gC51Du3sQ9YmgJx |
| ka_lorenz_hallo2 | yOS99v8NrrgUHTHpLASe |
| ka_lorenz_hallo3 | 6U4pTvtEZ5OxvyM1pQhT |
| ka_lorenz_hallo4 | dKfGoKSlPE8d51sa5Dei |
| ka_lorenz_wieder1 | RCf5cxDWXr68DsCRe4dr |
| ka_lorenz_wieder2 | TujKWbnS9mSCxUPzEQZn |
| ka_lorenz_wieder3 | Do3J1pzS0gNT1ssUeJZU |
| ka_lorenz_ruhe1 | WfE0MVFT8ObaAyuBxmGi |
| ka_lorenz_ruhe2 | ZVIFMCPdik1SSEvgyeN6 |
| ka_lorenz_ruhe3 | 9g9xLu3GneQoB9DQNaYI |
| ka_lorenz_ruhe4 | fwdnNyhpPbRLDLKWwtot |
| ka_lorenz_ruhe5 | AdrM0SNLPYwmdttT1u50 |
| ka_lorenz_ruhe6 | rQnq4JLb2n1TvuaeQ5K8 |
| ka_lorenz_ruhe7 | AtJYJNViQCgn78QsU9ge |
| ka_lorenz_anrede1 | ytOSkxFeYkkqquLHZVqG |
| ka_lorenz_anrede2 | t2L5a0lBko6adFuBRagN |
| ka_lorenz_anrede3 | K8Ay0Vo1JGsKA75dU9mf |
| ka_lorenz_anrede4 | R3ttsiIdv0GoafSypZ1Y |
| ka_lorenz_preis1 | N7EIVmk6kNTU4xlhBFnK |
| ka_lorenz_preis2 | 74LEfRcD1p6qLx9FKyP9 |
| ka_lorenz_preis3 | Wep2DNp6HwxEYI4IJZ61 |
| ka_lorenz_preis4 | LyAqm2N74NFRdTMTLJ2g |
| ka_lorenz_preis5 | v4EMuPwLIBQSc7tS06OO |
| ka_lorenz_zuwenig1 | CAosck12s8kZKVd1BbSz |
| ka_lorenz_zuwenig2 | ulsTZ2dFLS1cIAfqu869 |
| ka_lorenz_zuwenig3 | XeUnpcwicHJMPJSvFiIn |
| ka_lorenz_schonda1 | tM6QiuhmHagSLS9aEDMS |
| ka_lorenz_uebung1 | wIZDDH6GhvM4s97LkUeA |
| ka_lorenz_pause1 | bUKoLnZXE51BeUiRERav |
| ka_lorenz_auto_gut1 | oPPUnUXnwrmPEeismSyk |
| ka_lorenz_auto_gut2 | PtKqmz2dDbvoSogEntWA |
| ka_lorenz_auto_gross1 | EjocRx0mzsWvchlPQNcL |
| ka_lorenz_tschuess1 | lkkgZGpVyT4w2PPnldVU |
| ka_lorenz_tschuess2 | IGRKoc1FG8aeuWO51b1H |
| ka_lorenz_alarm1 | bXGdPnpWkV9ohxhlnsqZ |
| ka_lorenz_haus1 | mplisFcePbZNCm4XpMfD |
| ka_lorenz_spaet1 | LDBsKq6uJNomYFhGU80s |
| ka_falk_hallo1 | ZQFntCQSU9owYNbpuKw7 |
| ka_falk_hallo2 | oIgq40eYVc3xeZyMBBu4 |
| ka_falk_hallo3 | VJhucvEVYvEHJxBJNDG3 |
| ka_falk_hallo4 | pdCabOLCmcqOKJas2ZaE |
| ka_falk_wieder1 | Bo0gq1S0i5BKLABo21iF |
| ka_falk_wieder2 | SdAxOZsIj6YW27Gkr94r |
| ka_falk_wieder3 | SPzN6Rr18lDYgfOwKcaX |
| ka_falk_ruhe1 | pzJNcqqftU5IwzuUP45a |
| ka_falk_ruhe2 | oJR22qh0eOdcRhJzSGxV |
| ka_falk_ruhe3 | uqWZMeDbuW2P9emhntvw |
| ka_falk_ruhe4 | bvqoxVkapIMgeirLRUkD |
| ka_falk_ruhe5 | 2xpMo14P7jwzb1GayWPj |
| ka_falk_ruhe6 | pq3OUJdkhtWabJdTcisr |
| ka_falk_ruhe7 | 4ZYRKxGn4gOII0wxgTmB |
| ka_falk_start1 | 1qRZ63O8G0P8DaGEXYgH |
| ka_falk_start2 | 6V3Ff8XEmw7F7zfeHwH4 |
| ka_falk_start3 | ZwY6A6VNQpuVbWda2rJS |
| ka_falk_start4 | PxfIh6hIJ5qwYYBPYGMg |
| ka_falk_einsatz1 | NSxijiKzzYNlE8yu1eX8 |
| ka_falk_einsatz2 | nXoE5x2VVurjJvpWoJjG |
| ka_falk_einsatz3 | kevVnrIZRbZ0yT5Ke5VM |
| ka_falk_warten1 | D9KH9MdluBDI94Fr2kl4 |
| ka_falk_warten2 | 2nz0OqOSqlZp8oT9nEwN |
| ka_falk_warten3 | MFeH3SzZv2VMM2wr0tV4 |
| ka_falk_gewinn1 | y1R6V4vjvWm2kolSEy1s |
| ka_falk_gewinn2 | wjB3tjFEJ1IAbfcLrE0p |
| ka_falk_gewinn3 | PWdj4mUDzD4fTR59GcBd |
| ka_falk_gewinn4 | 87mMl06RktUU7iNjbGZl |
| ka_falk_gewinn5 | jei6OjWd2LzlrW1wAwYe |
| ka_falk_gross1 | lcJtLEWYNRXp6VoffXaN |
| ka_falk_gross2 | QFLQf49BQPqtKGtsTXQd |
| ka_falk_blatt211 | bXJKDVWL4jn81YuAfgfr |
| ka_falk_blatt212 | NNuDyt0tDhmMfXWBEzEI |
| ka_falk_verlust1 | 4owezw9pHM16hSWe9U3o |
| ka_falk_verlust2 | DKS79em0c4znjo87V6Vl |
| ka_falk_verlust3 | 46vtJsQXD7VUEX69pXI9 |
| ka_falk_verlust4 | CLfD4XVegjsG7Ea4ZifP |
| ka_falk_ueber1 | MMXi9oiHYYpaluJElLjm |
| ka_falk_ueber2 | jEAaDMBXM5iwyumU5m8G |
| ka_falk_ueber3 | PhajqFcwl10JLdfhz4Dp |
| ka_falk_bankueber1 | 2f7wrLPtIj16e6gm5t9V |
| ka_falk_bankueber2 | kLiveTLVNoeZEt2x9X62 |
| ka_falk_gleich1 | yqmF5KQ7jnEvivoVvUkv |
| ka_falk_gleich2 | 1SSnwRvJ4nVCq9seUOkz |
| ka_falk_serie1 | LeCgchnUoloqJ7mbFZ76 |
| ka_falk_pech1 | ma5ZLlfEvOZSUS8x79vZ |
| ka_falk_pech2 | y7TX5jLHp6JsSlYgZzaq |
| ka_falk_doppelt1 | fhoiqPnLHvpIEocPUg2c |
| ka_falk_auf1 | cgpBQVD3IjHCLY5RSC62 |
| ka_falk_auf2 | dgEGXjT5mo9RnCchweKe |
| ka_falk_tschuess1 | fPWnAmDJTZBXw4pwGOuv |
| ka_falk_tschuess2 | 7AYAfEgP2Af3X40jMSNs |
| ka_falk_alarm1 | 4IyBbJZ2PriNg5sOTJb3 |
| ka_falk_haus1 | 2hImSTK0mckdXCiMS3a9 |
| ka_falk_spaet1 | FqK87RJ1M9WszkM6sHiE |
| ka_falk_auto_gross1 | GkexYOY7tirsaCPbBfLU |
| ka_jaro_hallo1 | CPpq6LcB0tonphduKyzr |
| ka_jaro_hallo2 | UgrhE8op1pE8Fh2aZgvt |
| ka_jaro_hallo3 | lrk8C26CY7Fwa0gng3pd |
| ka_jaro_hallo4 | muAnJcfLY8kuNHCP0I8F |
| ka_jaro_wieder1 | 0Je5S4rfyKN9hluztIpp |
| ka_jaro_wieder2 | NrSVggrPz3HZNb4r7bjV |
| ka_jaro_wieder3 | tWzLDnX2TgEF5J0a53Ct |
| ka_jaro_ruhe1 | yyDBpCC1sSPz5gbqicBb |
| ka_jaro_ruhe2 | Fs4bNpyE81cN7b0HRWhH |
| ka_jaro_ruhe3 | xY9gBBUs3cUohWf2QNcU |
| ka_jaro_ruhe4 | qqx4MsfPQGexXMCyVD8T |
| ka_jaro_ruhe5 | vrfigCb8EOAXNyOPG3gv |
| ka_jaro_ruhe6 | h9338XjMnKb3evx7fd98 |
| ka_jaro_ruhe7 | iokNcdCn08NBXVp1ykLC |
| ka_jaro_start1 | 6iyrdE00o8bHdTJZaomT |
| ka_jaro_start2 | Nw0lIQ9OPs5BY6wLJbNs |
| ka_jaro_start3 | F1AoKVY0K40xnro3ahQm |
| ka_jaro_start4 | 48z2CTjuvd8JGkWWIYCf |
| ka_jaro_einsatz1 | IaEba0wUYG4CW9iLJuHm |
| ka_jaro_einsatz2 | kdcE7uFtZXz0ek7Sy6Ht |
| ka_jaro_einsatz3 | aB0VISoWG4npqgQ8iHEi |
| ka_jaro_warten1 | dso0nPMQG7apEx3RpHTN |
| ka_jaro_warten2 | ibhGhleH9AAhRypV5vQ3 |
| ka_jaro_warten3 | L59s8h5rnT6akMqjBPWh |
| ka_jaro_gewinn1 | HTbo9MJRW3sD9ZhGHTl5 |
| ka_jaro_gewinn2 | qdcrheQ5931snd7fekXk |
| ka_jaro_gewinn3 | WJI0ZzDGxGrRr01N3FYm |
| ka_jaro_gewinn4 | JcHsw9wuNDjU0CZkuPjn |
| ka_jaro_gewinn5 | jGY0JNTDmxXtuRRv2BsC |
| ka_jaro_gross1 | NOazq2yyLLTEM2pumA6f |
| ka_jaro_blatt211 | qaauNTNByLlGMB3X1a06 |
| ka_jaro_blatt212 | 4t7cnOigAlHfOAeu5rL3 |
| ka_jaro_verlust1 | wTDjc4KvtHMeWQdcfKXL |
| ka_jaro_verlust2 | d7dPXM07vkjLIvNVhtyF |
| ka_jaro_verlust3 | 75tYFdpBCntuljXPOHy0 |
| ka_jaro_verlust4 | LXdy4DuxiXNIwaG5zmzl |
| ka_jaro_ueber1 | 0szCcRZeA0G1los5ThLR |
| ka_jaro_ueber2 | nmD0j9cTk0xZpbJbEVwM |
| ka_jaro_ueber3 | YBktE6IthfvrmPoyo0Jk |
| ka_jaro_bankueber1 | QCqytQ5u8TIG0oIogMZ5 |
| ka_jaro_bankueber2 | usQdceQ8qMXGnZC5J7t4 |
| ka_jaro_gleich1 | LydbkvLXB5iLoc5KscVV |
| ka_jaro_gleich2 | wsiwhCU069I5JpeJqikW |
| ka_jaro_serie1 | 5u7Q1KBODxVcwQC3dvtV |
| ka_jaro_pech1 | GwrBpQAMYPaTxTqX6r2w |
| ka_jaro_pech2 | JFN4RdLOuKn7cbsIoQaa |
| ka_jaro_doppelt1 | HPmLozuAkGzTqJFoKB0L |
| ka_jaro_auf1 | 48ZwYJYO9quSWntKgdis |
| ka_jaro_auf2 | dT4G8JduAycficAa11KT |
| ka_jaro_tschuess1 | N7qcEeZel8iWBhR1WFJx |
| ka_jaro_tschuess2 | dY4tz5Y9dEjiimO9RW4c |
| ka_jaro_alarm1 | 96lDpIT6JHdilKSfbo0q |
| ka_jaro_haus1 | fUpg4beVvwiisgUSSEYb |
| ka_jaro_spaet1 | JF3ccYtubZZpK4Hejxvc |
| ka_jaro_auto_gross1 | 2gfZ4eO1LjW4d2LzGk8n |
| ka_marek_hallo1 | FV2RfYxmbYOZck49KtgJ |
| ka_marek_hallo2 | NkXaxMA6i2L9C2TQHe8T |
| ka_marek_hallo3 | isquLwrzt31RxIZtAQyk |
| ka_marek_hallo4 | vcxpY4MIGMad4shDeU38 |
| ka_marek_wieder1 | RbpSBK2ysU2JqzBxi6k4 |
| ka_marek_wieder2 | U3s3SQeFEq2rklbaGfSQ |
| ka_marek_wieder3 | f5BSgiS6XbDZiCymKuoK |
| ka_marek_ruhe1 | 1y5lSsI0SWsh5TAkZoBs |
| ka_marek_ruhe2 | 0P28VgWeKVcTnisSgNYZ |
| ka_marek_ruhe3 | zBRIfS37a0gcnhMGlgcW |
| ka_marek_ruhe4 | pBKsy10MDIFUVlPMKKeA |
| ka_marek_ruhe5 | kltJp9AsMWWG5rKVYT1p |
| ka_marek_ruhe6 | BI3iqHX7bdOYcD0UT6qX |
| ka_marek_ruhe7 | x8lGNov9I8hov3yaDZER |
| ka_marek_start1 | f3MmWrMcaggt9HxkmIwa |
| ka_marek_start2 | fDTnDYstnnHRoQs5MWem |
| ka_marek_start3 | zuBj0DN1ifW5tbcvEf99 |
| ka_marek_start4 | 7e5pHhzvhkMBM9wgbifi |
| ka_marek_einsatz1 | tPWD1zC1tqFqnqJV4KHA |
| ka_marek_einsatz2 | fp3XRMVI8DzVAig7Wd8h |
| ka_marek_einsatz3 | i7Qmv35SVMXDbJlST0Rg |
| ka_marek_warten1 | nzdghJSm8Gn9rgc8uIHm |
| ka_marek_warten2 | 0uxrSDOOEQc9J4XukvXF |
| ka_marek_warten3 | vFGOqey8gqpwZhL5uOLu |
| ka_marek_gewinn1 | JYi8Qb03ejcCGKmW0H89 |
| ka_marek_gewinn2 | aMNTFHO8ND6YPH4m7eHg |
| ka_marek_gewinn3 | 0HUJBi1tkNGZ4lJePwIN |
| ka_marek_gewinn4 | kSJHE31ca6RGmyXZIA4c |
| ka_marek_gewinn5 | V64xvxLPmf54qNeWdc6J |
| ka_marek_gross1 | WnKseSj3QbwZhPcKaJ1X |
| ka_marek_blatt211 | ltn6waew1UUpfDdNezu3 |
| ka_marek_blatt212 | preNuWnTXWNjSbLuGmoG |
| ka_marek_verlust1 | 3LKLN9iD2f9sua5kmCSR |
| ka_marek_verlust2 | QT9TYbKJtn9hjWsqXHCm |
| ka_marek_verlust3 | 5eh3sS8wp5psXLE4rnom |
| ka_marek_verlust4 | T6n0NfumQMkWxxLSyD6G |
| ka_marek_ueber1 | uV6vzi7E91l3x57exUhi |
| ka_marek_ueber2 | kn85d2F5lI2nyB1Dggmx |
| ka_marek_ueber3 | h5CJzJbGWsLNpO8lUHon |
| ka_marek_bankueber1 | mW99EfCb1BJblpBAcMus |
| ka_marek_bankueber2 | VS5FqeU2ZXl6v1kl8NNj |
| ka_marek_gleich1 | lfb6nntDGaCyVH49OW3c |
| ka_marek_gleich2 | HI7pI7lzuOOunTWzdeeQ |
| ka_marek_serie1 | X3QetrSL8ulqtpK6RS06 |
| ka_marek_pech1 | Avy9BrgEay1q5p4Da8SG |
| ka_marek_pech2 | ESw8aZN8wWpzcLT11zLW |
| ka_marek_doppelt1 | E4iPDFU31ErC7gQHiDgw |
| ka_marek_auf1 | UdBghJkYavogh7i8KzXs |
| ka_marek_auf2 | Et3azTlHm2xrlEgcX99S |
| ka_marek_tschuess1 | XJp1puOc489CUsDy2bIM |
| ka_marek_tschuess2 | VcRyOuNWKmoLnv6pcyzS |
| ka_marek_alarm1 | tXpILwAzMsW9RtmuJk1J |
| ka_marek_haus1 | er5f7XG1MME8KCr5f1p6 |
| ka_marek_spaet1 | hLOwo5k54A4uxEobYdRa |
| ka_marek_auto_gross1 | dEOK6orLYV1Qg2mnVGmu |
| ka_bosse_hallo1 | dDYjYwHxru4TXpqXZWhD |
| ka_bosse_hallo2 | GMr8DamPO31qO6fMSswA |
| ka_bosse_hallo3 | hXv8zrf5RV4ezJxqE1JA |
| ka_bosse_hallo4 | gQQZzmvgs58hk6QIPo3E |
| ka_bosse_wieder1 | SCzcrJ5VX9yJDyeNKpPV |
| ka_bosse_wieder2 | 0J3b5buLrIHtoxObJ6IH |
| ka_bosse_wieder3 | fUB0jSH3ZrXgWWXZCOPu |
| ka_bosse_ruhe1 | 9avEq7y2qua96B62kCah |
| ka_bosse_ruhe2 | bytbyO6h5ZgHd3cyXVuj |
| ka_bosse_ruhe3 | OiFpHAzC8w4FN9G6COxO |
| ka_bosse_ruhe4 | gPXPfhoDZdcd6QZsBdyD |
| ka_bosse_ruhe5 | ZDGdPLwhaBcJ4lKB7Y0Q |
| ka_bosse_ruhe6 | HUwRa70zVqAPfaIfArpu |
| ka_bosse_ruhe7 | z1Ubc7xJzCK9CA9enSlV |
| ka_bosse_anrede1 | qlmvFVESCZyPNP8cf5Ti |
| ka_bosse_anrede2 | 7SBDr7H4Y2yPcK1po9bj |
| ka_bosse_anrede3 | ArziPPJr8KiHpRocsaZA |
| ka_bosse_anrede4 | 27bg4fPBjKes6fugCEwP |
| ka_bosse_drink01 | dz5AU2SxemHcJ0zOlvVw |
| ka_bosse_drink02 | iKAtW6twMI1JkDp1wkZc |
| ka_bosse_drink11 | MHKsGE3v2gUZ3iBaK2Dh |
| ka_bosse_drink12 | aOhQJvaBiPED89oLEzdX |
| ka_bosse_drink21 | 6wAGVKMA76kuZkhW8QdT |
| ka_bosse_drink22 | K72BDdb9UwqMdm1nZYQp |
| ka_bosse_drink31 | 6Eq0IVpslAKSaZqy0vMl |
| ka_bosse_drink32 | MiuRhkfumkwwl0PzAEza |
| ka_bosse_nochmal1 | q3cytYJLzkmqK0JVazh6 |
| ka_bosse_nochmal2 | Z0T0xI0erhr517YXGYzU |
| ka_bosse_nochmal3 | 9xnbke3Byz2HL6aMojr3 |
| ka_bosse_trost1 | qm9J5m97Dyn1wwg8GC98 |
| ka_bosse_trost2 | PznwWmpZwK5byS0wBwij |
| ka_bosse_trost3 | EnC2tG56DrJEf4GljrRE |
| ka_bosse_feier1 | Wqmqb28VXxzukiwyTUfE |
| ka_bosse_feier2 | tRSanWGx4E0Pp1lM4PJr |
| ka_bosse_pause1 | 7Z7rilYBZmFtHjZTsy8G |
| ka_bosse_uebung1 | 3YSdHL6hcMLlG2th0FUF |
| ka_bosse_auto_gut1 | P7r0vpaZfIj0jkTBAnCu |
| ka_bosse_auto_gross1 | rE3oaKgO03P7ArgGi1zn |
| ka_bosse_tschuess1 | 6iXVTxTL0Zh5p4rAxPKA |
| ka_bosse_tschuess2 | tf51oH2HQ0BIQSiAC3IN |
| ka_bosse_alarm1 | Iw8ZCsCic7scf7FIYH75 |
| ka_bosse_alarm2 | 5WxBP8p6bnH4y347EeTL |
| ka_bosse_haus1 | M02uHbdwRiq131o01aUy |
| ka_bosse_spaet1 | fBuGy6JbadOrTDTZQvtK |
| ka_gast_m_satz1 | CN82jTVnz3PvLUZFuto7 |
| ka_gast_m_satz2 | 82uCfjanIwbobwy7J9Bc |
| ka_gast_m_satz3 | lzoXXCfABBhq6IEiXqif |
| ka_gast_m_satz4 | OGAXuWCM9hQ73negMoll |
| ka_gast_m_satz5 | aBZAHNgitQpI1qzyiM5W |
| ka_gast_m_satz6 | 1F7BBAsfmjP0tJRRThOh |
| ka_gast_m_satz7 | yqzEFa0xb82dWSUltfSu |
| ka_gast_m_satz8 | D1O3fM20ZDj91zO1fH3p |
| ka_gast_m_satz9 | ziVhpYq4SJQkgcn2AIl1 |
| ka_gast_m_satz10 | dAWDcoyk2UE0SbsbvUhy |
| ka_gast_m_satz11 | SkHmozFDWYWeja8mlsRI |
| ka_gast_m_satz12 | DQb2HizMRQrmGcKjb8g6 |
| ka_gast_m_satz13 | u7Dt0PIRHACQOmxI9Kbm |
| ka_gast_m_satz14 | VtoMwpY4P48VMPbVGFq3 |
| ka_gast_m_satz15 | hWfrd3y96x5kvx8M32yx |
| ka_gast_m_satz16 | gbp27IniWzAU0uHfBl5W |
| ka_gast_m_jubel1 | BFmKuHoLdFjws3ikfL83 |
| ka_gast_m_jubel2 | 06fInjmuWSXAkKVd39Ac |
| ka_gast_m_jubel3 | S3VR2cKtv7ilPfjBZGgf |
| ka_gast_m_glocke1 | UCIibGwzZCC1XglW9jpn |
| ka_gast_m_glocke2 | ztu0RPBXBCVz3QrhaABr |
| ka_gast_w_satz1 | DsIafP40xi9FA3EX175S |
| ka_gast_w_satz2 | SdIaYgeftCI6ICJ4hSpn |
| ka_gast_w_satz3 | YKtVFZQvOFHzXUMKXa6G |
| ka_gast_w_satz4 | h4PbFkeZcfBKgzOO4bqv |
| ka_gast_w_satz5 | L5QGWI6fvtrnoG5l4uvM |
| ka_gast_w_satz6 | 7iUtHt1dN0rpGDIEryXh |
| ka_gast_w_satz7 | i7KcCmDfRWwoc0LhKlG8 |
| ka_gast_w_satz8 | CXckiADByub6Auq5KRUQ |
| ka_gast_w_satz9 | jnNIRjuicxzD9QiYwL9Q |
| ka_gast_w_satz10 | yuvZQcA7cTrDsg2Anhar |
| ka_gast_w_satz11 | RRNNXOs08FTBrNtol6cG |
| ka_gast_w_satz12 | fpI3OJDH774HNE3fKQSz |
| ka_gast_w_satz13 | q0Jk4h109Pu9Ue8zjKdU |
| ka_gast_w_satz14 | 7ebI7FNaWjcHC45j6a3x |
| ka_gast_w_satz15 | IGV0c2GBSM1Vtua5BOf7 |
| ka_gast_w_satz16 | tfgWHGeKj4EROdfSZQDK |
| ka_gast_w_jubel1 | PW9Ldz7bqbJNMJLMiIP0 |
| ka_gast_w_jubel2 | 9bf1qnkRnvoCSCiodFjY |
| ka_gast_w_jubel3 | I2fO9xddVhVisem7g8TA |
| ka_gast_w_glocke1 | VwiCDM1yOReOLCjlgKD7 |
| ka_gast_w_glocke2 | YHcxPfkGaHNGmvU2fYt4 |
| ka_durchsage_satz1 | HHA52xdz0kiS38edgC09 |
| ka_durchsage_satz2 | F5NV35HrwZlNYbGXDceL |
| ka_durchsage_satz3 | 0kuakjszAGwRtFpNsd4C |
| ka_durchsage_satz4 | lbNoGQKifHtfOPzTRD8q |
| ka_durchsage_satz5 | RCp2heX1RYWTRi0YsjkI |
| ka_durchsage_satz6 | 9QahaBJziyI9rDe6vFiP |
| ka_durchsage_satz7 | 3128omIGmBR688Ao3Sr8 |
| ka_durchsage_satz8 | 5650tVoQI3TkPl2AqllJ |
| ka_durchsage_satz9 | DI7SgkiTfkahMTN01yUx |
| ka_durchsage_satz10 | wN0uWPEn5RtP6tazkWh4 |
| ka_durchsage_alarm1 | VeCIZombci17aBKFerGD |
| ka_durchsage_glocke1 | eYF9KPgLK9Y8Sa3vNih9 |
| ka_dlg1_1 | z7Ko6VHUdeknDrViZTO7 |
| ka_dlg1_2 | DgLaw9LugFHpwQpuPIMP |
| ka_dlg1_3 | UzuSxB89T9jVwNZzAALB |
| ka_dlg2_1 | B8N7UdyKryvRPDWgbl0D |
| ka_dlg2_2 | TRHNE0adYj3kqp23u3Tv |
| ka_dlg2_3 | qhBagodmhVVJoRw34YJw |
| ka_dlg3_1 | X71uLLpbgihJ6JQuQbSN |
| ka_dlg3_2 | wvuybkkxozDU5jTWL9Uq |
| ka_dlg3_3 | INWlSRzfb9u05n97LgVG |
| ka_dlg4_1 | Z8A9yuhWJmMoqgD7QOeT |
| ka_dlg4_2 | EMj7sMT8hI9fsZye0TnS |
| ka_dlg4_3 | u4BiFAhWb39mdDeEE1S0 |
| ka_dlg5_1 | IyxmQIG8tPljAtDafJmL |
| ka_dlg5_2 | YO5rVEhxE8RrmAE4uRI1 |
| ka_dlg5_3 | t4KkQnfVXujelW9rN8u9 |
| ka_dlg6_1 | x7HzZGywClbvw4V7VBZX |
| ka_dlg6_2 | W6TPUNwGGaFbXvi4CHFK |
| ka_dlg6_3 | YUa8yi8uw4ocO78bCTFI |
| ka_dlg6_4 | HCA9fmiqOHpll7Coxvll |
| ka_dlg7_1 | fTGVWboNDIXDsuqhvhzC |
| ka_dlg7_2 | OOypVEAGXfWvgOceez5X |
| ka_dlg7_3 | 5UMxtqmkFAor6sGJWdUE |
| ka_dlg8_1 | 3aQL7O6EDw92j7btidBN |
| ka_dlg8_2 | ZdRsc2b7TR1EaZItJwNO |
| ka_dlg8_3 | a2m5qLOw1BxN7yiiRE1R |
| ka_dlg9_1 | KIejps8lTg4YCrcXOVp1 |
| ka_dlg9_2 | U0Gq3pFzJhTK4Rvo4eP8 |
| ka_dlg9_3 | 0H6CAAVIR1PSXW8fvnYS |
| ka_dlg10_1 | dsYq1QvZhb7QfLz1141v |
| ka_dlg10_2 | xM8s2JhcygGKfzCTvc10 |
| ka_dlg10_3 | AX2ivFUFR5WmtxXyT4n7 |
| ka_dlg10_4 | MM3f0cEuUXkBOJXcC3cm |
| ka_dlg11_1 | K6a5h8Kbk76Vf5Q0wIXM |
| ka_dlg11_2 | LqmADklx6hyxZXWoqBcg |
| ka_dlg11_3 | DeANFWDR2hGwlymekZPI |
| ka_dlg12_1 | jjgsTL5ngy025uinA04n |
| ka_dlg12_2 | p64PrXv52BBjzBcJl5YG |
| ka_dlg12_3 | kZLunm1hVDyqhfrrInZu |
| ka_dlg12_4 | gmkmMmgy1xjPGQ7VvLsu |
| ka_dlg13_1 | bbOeMYt4tzbllYLsQeQd |
| ka_dlg13_2 | KGBT6St41jEFkIzc0t9j |
| ka_dlg14_1 | xR3xmRY4FnQcaFJ8xeAm |
| ka_dlg14_2 | YGW37AeWXM52KMhYPeG1 |
| ka_dlg14_3 | Zve8dCMozbjbDW64gJgn |
