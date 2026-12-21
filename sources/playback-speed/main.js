// Playback speed: a button of the playback bar that opens a slider from half to double speed, with presets. The speed
// holds across pauses and songs until it is set back to normal, and comes back at the next start of Apple Music.

Ampify.i18n.define({
  en: { label: "Playback speed", speed: "Speed", normal: "Normal speed", old: "This needs Ampify 1.6 or later", pitch: "Keep the pitch" },
  fr: { label: "Vitesse de lecture", speed: "Vitesse", normal: "Vitesse normale", old: "Il faut Ampify 1.6 ou plus récent", pitch: "Garder la hauteur" },
  de: { label: "Wiedergabegeschwindigkeit", speed: "Geschwindigkeit", normal: "Normale Geschwindigkeit", old: "Dafür ist Ampify 1.6 oder neuer nötig", pitch: "Tonhöhe beibehalten" },
  es: { label: "Velocidad de reproducción", speed: "Velocidad", normal: "Velocidad normal", old: "Hace falta Ampify 1.6 o posterior", pitch: "Mantener el tono" },
  pt: { label: "Velocidade de reprodução", speed: "Velocidade", normal: "Velocidade normal", old: "É preciso o Ampify 1.6 ou mais recente", pitch: "Manter o tom" },
  ru: { label: "Скорость воспроизведения", speed: "Скорость", normal: "Обычная скорость", old: "Нужен Ampify 1.6 или новее", pitch: "Сохранять высоту тона" },
  ja: { label: "再生速度", speed: "速度", normal: "通常の速度", old: "Ampify 1.6 以降が必要です", pitch: "音程を保つ" },
  zh: { label: "播放速度", speed: "速度", normal: "正常速度", old: "需要 Ampify 1.6 或更高版本", pitch: "保持音调" },
  it: { label: "Velocità di riproduzione", speed: "Velocità", normal: "Velocità normale", old: "Serve Ampify 1.6 o successivo", pitch: "Mantieni l'intonazione" },
  ko: { label: "재생 속도", speed: "속도", normal: "보통 속도", old: "Ampify 1.6 이상이 필요합니다", pitch: "음높이 유지" },
});
const t = (key, values) => Ampify.i18n.t(key, values);
const { h } = Ampify.React;
const { Slider, Button, Text, Toggle } = Ampify.components;

const POPUP = "speed";
const PRESETS = [0.75, 0.9, 1, 1.1, 1.25, 1.5];
const ICON = "";  // Speed high, in Segoe Fluent Icons
const canSetRate = typeof Ampify.player.setRate === "function";
const canChoosePitch = typeof Ampify.player.preservesPitch === "function";  // not in Ampify 1.6.0

// "1.25×", or "1,25×" in the languages that write a decimal comma.
const COMMA = ["fr", "de", "es", "pt", "ru", "it"];
const shown = (rate) => {
  const text = String(Math.round(rate * 100) / 100);
  return (COMMA.includes(Ampify.i18n.language) ? text.replace(".", ",") : text) + "×";
};

let rate = Number(Ampify.storage.get("rate")) || 1;
let keepPitch = Ampify.storage.get("keepPitch") !== false;  // the pitch follows the speed, as a record, when off

function apply() {
  if (canSetRate) Ampify.player.setRate(rate, canChoosePitch ? { preservesPitch: keepPitch } : undefined);
  Ampify.ui.setActive(button, rate !== 1);
  Ampify.ui.setLabel(button, rate === 1 ? t("label") : t("label") + " · " + shown(rate));
}

function choose(value) {
  rate = Math.round(Math.min(2, Math.max(0.5, Number(value))) * 100) / 100;
  Ampify.storage.set("rate", rate);
  apply();
  render();
}

function choosePitch(keep) {
  keepPitch = keep;
  Ampify.storage.set("keepPitch", keepPitch);
  choose(rate);
}

function SpeedPopup() {
  if (!canSetRate) return h(Text, { text: t("old"), wrap: true });
  return h("stack", { gap: 12, padding: 4 },
    h(Slider, { label: t("speed"), min: 0.5, max: 2, step: 0.05, value: rate, unit: "×", onChange: choose }),
    h("row", { gap: 6 }, PRESETS.map((value) => h(Button, {
      key: String(value), label: shown(value), variant: value === rate ? "primary" : "secondary",
      onClick: () => choose(value) }))),
    canChoosePitch && h(Toggle, { label: t("pitch"), value: keepPitch, onChange: choosePitch }),
    h(Button, { label: t("normal"), variant: "tertiary", disabled: rate === 1, onClick: () => choose(1) }));
}

const root = Ampify.ReactDOM.createRoot("popup:" + POPUP);
const render = () => root.render(h(SpeedPopup));
const button = Ampify.ui.playbar.addButton({ label: t("label"), icon: ICON, active: false, onClick: render });

if (rate !== 1 || !keepPitch) apply();  // the speed and pitch chosen last time; drawing would open the popup

Ampify.onStop(() => {
  root.unmount();
  // The element off: Apple's player at normal speed, keeping the pitch as Apple does.
  if (canSetRate && (rate !== 1 || !keepPitch)) {
    Ampify.player.setRate(1, canChoosePitch ? { preservesPitch: true } : undefined);
  }
});
