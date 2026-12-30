// A sleep timer: the moon in the playback bar opens the durations and "At the end of this song". The volume fades out
// over the last seconds, the music pauses, then the volume goes back to where it was.
Ampify.i18n.define({
  en: { title: "Sleep timer", minutes: "{minutes} min", song: "At the end of this song", left: "The music pauses in {time}",
        more: "+{minutes} min", off: "Turn off", paused: "Playback is paused.",
        armed: "The music pauses in {minutes} min. Change it with the moon in the playback bar." },
  fr: { title: "Minuterie de veille", minutes: "{minutes} min", song: "À la fin de ce morceau", left: "La musique se met en pause dans {time}",
        more: "+{minutes} min", off: "Désactiver", paused: "La lecture est en pause.",
        armed: "La musique se met en pause dans {minutes} min. Cela se change avec la lune de la barre de lecture." },
  de: { title: "Einschlaf-Timer", minutes: "{minutes} Min.", song: "Am Ende dieses Titels", left: "Die Musik wird in {time} pausiert",
        more: "+{minutes} Min.", off: "Ausschalten", paused: "Die Wiedergabe ist pausiert.",
        armed: "Die Musik wird in {minutes} Min. pausiert. Über den Mond in der Wiedergabeleiste lässt sich das ändern." },
  es: { title: "Temporizador de sueño", minutes: "{minutes} min", song: "Al final de esta canción", left: "La música se pausará en {time}",
        more: "+{minutes} min", off: "Desactivar", paused: "La reproducción está en pausa.",
        armed: "La música se pausará en {minutes} min. Se cambia con la luna de la barra de reproducción." },
  pt: { title: "Timer para dormir", minutes: "{minutes} min", song: "No fim desta música", left: "A música será pausada em {time}",
        more: "+{minutes} min", off: "Desativar", paused: "A reprodução está pausada.",
        armed: "A música será pausada em {minutes} min. Para mudar, use a lua na barra de reprodução." },
  ru: { title: "Таймер сна", minutes: "{minutes} мин", song: "В конце этой песни", left: "Музыка встанет на паузу через {time}",
        more: "+{minutes} мин", off: "Выключить", paused: "Воспроизведение приостановлено.",
        armed: "Музыка встанет на паузу через {minutes} мин. Изменить это можно кнопкой с луной на панели воспроизведения." },
  ja: { title: "スリープタイマー", minutes: "{minutes} 分", song: "この曲の終わりで停止", left: "{time} 後に一時停止します",
        more: "+{minutes} 分", off: "オフにする", paused: "再生を一時停止しました。",
        armed: "音楽は {minutes} 分後に一時停止します。再生バーの月のボタンで変更できます。" },
  zh: { title: "睡眠定时器", minutes: "{minutes} 分钟", song: "这首歌结束时", left: "音乐将在 {time} 后暂停",
        more: "+{minutes} 分钟", off: "关闭", paused: "播放已暂停。",
        armed: "音乐将在 {minutes} 分钟后暂停。可用播放栏中的月亮按钮更改。" },
  it: { title: "Timer di spegnimento", minutes: "{minutes} min", song: "Alla fine di questo brano", left: "La musica va in pausa tra {time}",
        more: "+{minutes} min", off: "Disattiva", paused: "La riproduzione è in pausa.",
        armed: "La musica va in pausa tra {minutes} min. Si cambia con la luna nella barra di riproduzione." },
  ko: { title: "취침 타이머", minutes: "{minutes}분", song: "이 곡이 끝나면", left: "{time} 후에 음악이 일시정지됩니다",
        more: "+{minutes}분", off: "끄기", paused: "재생이 일시정지되었습니다.",
        armed: "{minutes}분 후에 음악이 일시정지됩니다. 재생 바의 달 버튼으로 바꿀 수 있습니다." },
});
const t = (key, values) => Ampify.i18n.t(key, values);
const { h, useState, useEffect } = Ampify.React;
const { Button, Grid, Text } = Ampify.components;

const POPUP = "timer";
const MOON = "\uE708";  // in Segoe Fluent Icons
const MINUTE = 60 * 1000;
const PRESETS = [15, 30, 45, 60, 90];
const EXTRA_MINUTES = 15;
const TICK_MS = 500;
const FADE_MS = 20 * 1000;
const LOWEST = 10 ** (-30 / 20);  // the bottom of Apple's slider, 30 dB down: nothing is heard below
const SONG_END_MS = 700;         // paused that long before a song's end, so that the next one is not heard
const LAST_STRETCH_MS = 45000;   // AutoMix may bring the next song in that long before the end of this one
const PAUSED_TICKS = 4;          // a song change looks paused for a moment: only a pause that lasts is one
const PAUSE_TRIES = 10;

const usual = Math.max(1, Number(Ampify.config.get("minutes", 30)) || 30);
const durations = PRESETS.includes(usual) ? PRESETS : [...PRESETS, usual].sort((a, b) => a - b);

let timer = null;      // { endsAt } for a duration, { song, left } for the end of a song; `alone`: it started by itself
let volume = null;     // the volume to give back, while it is lower than that
let pausedTicks = 0;
let pauseTries = 0;    // above 0 once the time is up, until the player has paused
let ticking = null;
let redraw = null;     // the open popup's

// The time left, null while the length of the song is not known.
function timeLeft(state) {
  if (timer.endsAt !== undefined) return timer.endsAt - Date.now();
  if (!state.track || !(state.durationMs > 0)) return null;
  return Math.max(0, state.durationMs - state.positionMs) / (Ampify.player.rate() || 1);
}

function show() {
  let label = t("title");
  if (timer && timer.endsAt === undefined) label += " · " + t("song");
  else if (timer) label += " · " + t("minutes", { minutes: Math.max(1, Math.ceil((timer.endsAt - Date.now()) / MINUTE)) });
  if (label !== show.label) Ampify.ui.setLabel(button, show.label = label);
  if (redraw) redraw();
}

// Down Apple's slider at an even pace, to reach its bottom as the time is up. Any other way, a low volume got there first
// and the last seconds were silent.
function fadeTo(part) {
  if (volume === null) {
    const now = Ampify.audio.volume();
    if (!(now > 0)) return;  // not known yet, or already silent
    volume = now;
  }
  Ampify.player.setVolume(volume > LOWEST ? volume ** part * LOWEST ** (1 - part) : volume * part);
}

function giveVolumeBack() {
  if (volume === null) return;
  if (!Ampify.player.setVolume(volume)) Ampify.log("the volume could not be put back to " + Math.round(volume * 100) + " %");
  volume = null;
}

function start(next) {
  giveVolumeBack();
  timer = next;
  pausedTicks = pauseTries = 0;
  if (ticking === null) ticking = setInterval(tick, TICK_MS);
  Ampify.ui.setActive(button, true);
  show();
}

function turnOff() {
  giveVolumeBack();
  timer = null;
  clearInterval(ticking);
  ticking = null;
  Ampify.ui.setActive(button, false);
  show();
}

const startFor = (ms, alone = false) => start({ endsAt: Date.now() + ms, alone });

// A song skipped long before its end: the timer waits for the end of the next one. Gone in its last stretch, it is over,
// and what it had left to play is what the timer has left.
function followSong(state) {
  const song = state.track ? state.track.id : null;
  if (song === null || song === timer.song) return;
  const { left } = timer;
  const over = timer.song !== null && left !== null && left <= LAST_STRETCH_MS;
  timer = over ? { endsAt: Date.now() + Math.min(left, FADE_MS) } : { song, left: null };
}

// The volume comes back only once the player says it is paused: before, the end of the sound would be heard.
function pauseMusic(state) {
  if (state.playing && pauseTries < PAUSE_TRIES) {
    pauseTries++;
    Ampify.player.pause();
    return;
  }
  if (state.playing) Ampify.log("Apple Music did not pause");
  else if (timer.alone && pauseTries > 0) Ampify.notify({ title: t("title"), text: t("paused") });
  turnOff();
}

function tick() {
  const state = Ampify.player.state();
  if (pauseTries > 0) return pauseMusic(state);
  if (timer.endsAt === undefined) followSong(state);
  const left = timeLeft(state);
  if (timer.endsAt === undefined) timer.left = left;
  if (left !== null && left <= (timer.endsAt === undefined ? SONG_END_MS : 0)) return pauseMusic(state);
  if (left === null || left > FADE_MS) {
    giveVolumeBack();  // back in the song after the fade began
    pausedTicks = 0;
    return show();
  }
  pausedTicks = state.playing ? 0 : pausedTicks + 1;
  if (pausedTicks >= PAUSED_TICKS) return turnOff();  // paused by hand: nothing is left to wait for
  fadeTo(left / FADE_MS);
  show();
}

function addTime() {
  const left = timeLeft(Ampify.player.state());
  startFor(Math.max(0, left || 0) + EXTRA_MINUTES * MINUTE, timer.alone);
}

// A choice closes the popup, as in a menu; "+15 min" leaves it open on the new time.
const choose = (action) => () => {
  action();
  Ampify.ui.popup.close(POPUP);
};

function startForSong() {
  const { track } = Ampify.player.state();
  start({ song: track ? track.id : null, left: null });
}

function leftText() {
  if (!timer) return "";
  const left = timeLeft(Ampify.player.state());
  return left === null ? t("song") : t("left", { time: Ampify.player.formatTime(Math.max(0, left)) });
}

function TimerPopup() {
  const [, setCount] = useState(0);
  useEffect(() => {
    redraw = () => setCount((count) => count + 1);
    return () => { redraw = null; };
  }, []);
  return h("stack", { gap: 12, padding: 4, minWidth: 320 },
    timer && h(Text, { key: "left", text: leftText() }),
    timer && h("row", { key: "armed", gap: 8 },
      h(Button, { label: t("more", { minutes: EXTRA_MINUTES }), onClick: addTime }),
      h(Button, { label: t("off"), onClick: choose(turnOff) })),
    h(Grid, { key: "durations", columns: 3, gap: 8 }, durations.map((minutes) => h(Button, {
      key: String(minutes), label: t("minutes", { minutes }), align: "stretch",
      variant: !timer && minutes === usual ? "primary" : "secondary",
      onClick: choose(() => startFor(minutes * MINUTE)) }))),
    h(Button, { key: "song", label: t("song"), align: "stretch", onClick: choose(startForSong) }));
}

const root = Ampify.ReactDOM.createRoot("popup:" + POPUP);
const button = Ampify.ui.playbar.addButton({ label: t("title"), icon: MOON, active: false, onClick: () => root.render(h(TimerPopup)) });
show.label = t("title");

if (Ampify.config.get("auto-start", false)) {
  startFor(usual * MINUTE, true);
  // Said at once: a pause nobody expects looks like a bug.
  Ampify.notify({ title: t("title"), text: t("armed", { minutes: usual }) });
}

Ampify.onStop(() => {
  giveVolumeBack();
  root.unmount();
});
