import { $ } from '../core/util';
import { leaveToBlack, startBusy } from './startfx';
import { stageTools } from './lookUi';
import { gesichtEditor, neueGesichtWahl } from './gesichtUi';
import { showFig, hideFig } from './figPreview';
import { setQuality } from '../core/engine';
import { gpuInfo } from '../core/perf';
import { audio, snd, sfx, setMusicVolume } from '../core/audio';
import { settings, saveSettings, hasSave, G } from '../game/state';
import { storageInfo, clearStoredAssets, ASSET_STATE, MANIFEST } from '../core/assets';

export const menuHooks = {
  newGame: (_name: string, _gesicht: string) => {},
  continueGame: () => {},
  resume: () => {},
  quit: () => {},
  openMap: () => {},
  foto: () => {},
};

let returnTo: string | null = null;
const show = (id: string) => $(id).classList.remove('hidden');
const hide = (id: string) => $(id).classList.add('hidden');
const click = () => sfx('ui_click', 0.5, 1, () => snd(600, 0.05, 'sine', 0.03, 100));

export function applySettings() {
  setQuality(settings.quality === 'high');
  audio.volume = settings.volume;
  setMusicVolume(settings.music);
  audio.voice = settings.voice ?? 1;
}

// ---------- Hauptmenü ----------
export function showMainMenu() {
  show('menu');
  ($('mContinue') as HTMLButtonElement).disabled = !hasSave();
  ['newGame', 'pause', 'settings', 'controls', 'about', 'dock', 'band', 'hud', 'ctrlP', 'mp', 'chatIn', 'dlg', 'storyObj', 'scene', 'intro'].forEach(hide);
}
export function hideMainMenu() { hide('menu'); }
// nach An- oder Abmelden: Weiterspielen hängt vom Speicherplatz ab
export function refreshContinue() { ($('mContinue') as HTMLButtonElement).disabled = !hasSave(); }

function openSub(id: string, from: string) { click(); returnTo = from; hide(from); show(id); }
function closeSub(id: string) { click(); hide(id); if (returnTo) show(returnTo); returnTo = null; }

$('mContinue').onclick = () => { if (startBusy()) return; click(); menuHooks.continueGame(); };
// Neuer Pilot (seit 2026-11-20 mit Charaktererstellung): Rufzeichen und Gesicht (seit 2026-11-27 Gesichts-Editor, gesichtUi.ts; vorher eine
// von drei Figuren); drehbare Figur links (figPreview.ts)
const ngSel = neueGesichtWahl();
const ngReset = stageTools('newGame');
const ngName = () => $('ngName') as HTMLInputElement;
const ngSync = () => {   // Namensschild auf der Bühne und Zeichenzähler folgen dem Eingabefeld
  const v = ngName().value.trim();
  $('ngTag').textContent = v || 'Falke';
  $('ngCount').textContent = ngName().value.length + '/16';
};
ngName().addEventListener('input', ngSync);
$('mNew').onclick = () => {
  click();
  $('ngWarn').textContent = hasSave() ? 'Dein bisheriger Spielstand wird überschrieben.' : '';
  hide('menu'); show('newGame');
  gesichtEditor('ngLook', ngSel, 2);
  ngReset(); ngSync();
  showFig('ngFig', () => ({ figur: 1, teile: {}, gesicht: ngSel.code }));   // so, wie der neue Pilot startet: nur der Körper im Unteranzug
  setTimeout(() => ngName().select(), 30);
};
$('ngBack').onclick = () => { click(); hideFig(); hide('newGame'); show('menu'); };
const goNew = () => {
  const name = (($('ngName') as HTMLInputElement).value || '').trim().slice(0, 16) || 'Falke';
  if (startBusy()) return;
  sfx('ui_confirm', 0.5, 1, () => snd(600, 0.05, 'sine', 0.03, 100));
  // Personalakte blendet aus, das Bild wird schwarz, dann beginnt das Intro (ui/startfx.ts)
  leaveToBlack('newGame').then(ok => { if (!ok) return; hideFig(); menuHooks.newGame(name, ngSel.code); });
};
$('ngGo').onclick = goNew;
$('ngName').addEventListener('keydown', e => { if ((e as KeyboardEvent).key === 'Enter') goNew(); });
$('mSettings').onclick = () => { syncSettingsUI(); openSub('settings', 'menu'); };
$('mControls').onclick = () => openSub('controls', 'menu');
$('mAbout').onclick = () => openSub('about', 'menu');
$('cBack').onclick = () => closeSub('controls');
$('aBack').onclick = () => closeSub('about');
$('sBack').onclick = () => { saveSettings(); closeSub('settings'); };

// ---------- Pause ----------
export function showPause() { show('pause'); }
export function hidePause() { ['pause', 'settings', 'controls', 'mp'].forEach(hide); returnTo = null; }
export function pauseSubOpen() { return !$('settings').classList.contains('hidden') || !$('controls').classList.contains('hidden') || !$('mp').classList.contains('hidden'); }
export function closePauseSub() { if (!$('settings').classList.contains('hidden')) { saveSettings(); closeSub('settings'); } else if (!$('controls').classList.contains('hidden')) closeSub('controls'); else if (!$('mp').classList.contains('hidden')) { click(); hide('mp'); show('pause'); } }
$('pResume').onclick = () => { click(); menuHooks.resume(); };
$('pMap').onclick = () => { click(); hide('pause'); menuHooks.openMap(); };
$('pSettings').onclick = () => { syncSettingsUI(); openSub('settings', 'pause'); };
$('pControls').onclick = () => openSub('controls', 'pause');
$('pFoto').onclick = () => { click(); menuHooks.foto(); };
$('pQuit').onclick = () => { click(); menuHooks.quit(); };

// ---------- Einstellungen ----------
function syncSettingsUI() {
  ($('sQuality') as HTMLSelectElement).value = settings.quality;
  ($('sFov') as HTMLInputElement).value = String(settings.fov);
  ($('sSens') as HTMLInputElement).value = String(settings.sens);
  ($('sInvert') as HTMLInputElement).checked = settings.invertY;
  ($('sSteerOld') as HTMLInputElement).checked = settings.steer === 'zeiger';
  ($('sStoss') as HTMLInputElement).checked = settings.rueckstoss;
  ($('sVol') as HTMLInputElement).value = String(settings.volume);
  ($('sMusic') as HTMLInputElement).value = String(settings.music);
  ($('sVoice') as HTMLInputElement).value = String(settings.voice ?? 1);
  ($('sHud') as HTMLInputElement).value = String(settings.hud);
  labels();
}
function labels() {
  $('sFovV').textContent = settings.fov + '°';
  $('sSensV').textContent = settings.sens.toFixed(2).replace('.', ',') + '×';
  $('sVolV').textContent = Math.round(settings.volume * 100) + ' %';
  $('sMusicV').textContent = Math.round(settings.music * 100) + ' %';
  $('sVoiceV').textContent = Math.round((settings.voice ?? 1) * 100) + ' %';
  $('sHudV').textContent = Math.round(settings.hud * 100) + ' %';
}
$('sQuality').onchange = e => { settings.quality = (e.target as HTMLSelectElement).value as any; applySettings(); };
$('sFov').oninput = e => { settings.fov = +(e.target as HTMLInputElement).value; labels(); };
$('sSens').oninput = e => { settings.sens = +(e.target as HTMLInputElement).value; labels(); };
$('sInvert').onchange = e => { settings.invertY = (e.target as HTMLInputElement).checked; };
$('sSteerOld').onchange = e => { settings.steer = (e.target as HTMLInputElement).checked ? 'zeiger' : 'direkt'; };
$('sStoss').onchange = e => { settings.rueckstoss = (e.target as HTMLInputElement).checked; };
$('sVol').oninput = e => { settings.volume = +(e.target as HTMLInputElement).value; audio.volume = settings.volume; labels(); };
$('sVol').onchange = () => snd(660, 0.1, 'sine', 0.05);
$('sVoice').oninput = e => { settings.voice = +(e.target as HTMLInputElement).value; audio.voice = settings.voice; labels(); };
$('sMusic').oninput = e => { settings.music = +(e.target as HTMLInputElement).value; setMusicVolume(settings.music); labels(); };
$('sHud').oninput = e => { settings.hud = +(e.target as HTMLInputElement).value; labels(); };

export const isMenuMode = () => G.mode === 'menu';

// ---------- Spieldaten auf diesem Gerät (Einstellungen) ----------
const mbStr = (n: number) => (n / 1048576).toFixed(1).replace('.', ',') + ' MB';
async function showStorage() {
  const st = await storageInfo(), total = Object.values(MANIFEST?.files || {}).reduce((a, f) => a + f.size, 0);
  $('sData').innerHTML = !ASSET_STATE.sw && !st.stored
    ? 'Dieser Browser speichert die Spieldaten nur im normalen Zwischenspeicher.'
    : `Gespeichert: <b>${mbStr(st.stored)}</b> von ${mbStr(total)} · ${st.persisted ? 'dauerhaft gesichert' : 'der Browser darf aufräumen, wenn der Platz knapp wird'}.<br>Beim nächsten Start lädt das Spiel aus diesem Speicher.`;
}
let installEv: any = null;
addEventListener('beforeinstallprompt', (e: any) => { e.preventDefault(); installEv = e; $('sInstall').classList.remove('hidden'); });
$('sInstall').onclick = async () => { if (!installEv) return; installEv.prompt(); await installEv.userChoice.catch(() => null); installEv = null; $('sInstall').classList.add('hidden'); };
let clearArm = false;
$('sClear').onclick = async () => {
  if (!clearArm) { clearArm = true; $('sClear').textContent = 'Wirklich löschen? (Spielstand bleibt)'; setTimeout(() => { clearArm = false; $('sClear').textContent = 'Spieldaten löschen'; }, 3000); return; }
  clearArm = false; $('sClear').textContent = 'Spieldaten löschen';
  await clearStoredAssets();
  $('sData').textContent = 'Gelöscht. Beim nächsten Start werden die Spieldaten neu geladen.';
};
$('mSettings').addEventListener('click', showStorage);
$('pSettings').addEventListener('click', showStorage);

// ---------- Hinweis zur Grafikkarte im Hauptmenü ----------
// Geräte mit zwei Grafikkarten (die meisten Spiele-Laptops): Der Browser nimmt oft den sparsamen eingebauten Chip, das Spiel läuft dann um ein
// Vielfaches langsamer. Das Spiel kann die Karte nicht selbst umschalten, also sagt es dem Spieler, wo er es einstellt (nur unter Windows;
// ausblendbar, weil Geräte ohne eigene Grafikkarte daran nichts ändern können).
{
  const gi = gpuInfo(), el = $('mGpu'), KEY = 'lf_gpuhint';
  let off = false; try { off = localStorage.getItem(KEY) === gi.name; } catch (e) { /* ignorieren */ }
  if (!off && /Windows/.test(navigator.userAgent) && (gi.kind === 'chip' || gi.kind === 'soft')) {
    el.innerHTML = (gi.kind === 'soft'
      ? 'Dein Browser rechnet das Bild <b>ohne Grafikkarte</b> auf dem Prozessor. Schalte in den Browser-Einstellungen unter „System“ die Hardwarebeschleunigung ein und starte den Browser neu.'
      : 'Dein Browser nutzt den eingebauten Grafikchip <b>' + gi.name.replace(/[<>&]/g, '') + '</b>, das Spiel läuft damit deutlich langsamer. Eigene Grafikkarte (NVIDIA, AMD) vorhanden? In Windows unter <b>Einstellungen → System → Bildschirm → Grafik</b> diesen Browser auf „Hohe Leistung“ stellen, dann den Browser ganz schließen und neu starten.')
      + ' <a href="#" id="mGpuX" style="color:#8aa0b0;pointer-events:auto">Hinweis ausblenden</a>';
    el.classList.remove('hidden');
    $('mGpuX').onclick = e => { e.preventDefault(); el.classList.add('hidden'); try { localStorage.setItem(KEY, gi.name); } catch (err) { /* ignorieren */ } };
  }
}
