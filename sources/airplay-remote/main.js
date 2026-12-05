// AirPlay remote: a button of the playback bar that opens a panel listing the HomePods and Apple TVs of the network,
// and a remote for the one picked: what it plays, play and pause, previous and next, its volume. A HomePod needs no
// pairing; an Apple TV shows a PIN once. It controls the device's own playback, not Apple Music's.
const { h, useState, useEffect } = Ampify.React;

Ampify.i18n.define({
  en: { label: "AirPlay remote", searching: "Looking for HomePods and Apple TVs…", none: "None found yet on this network",
        connect: "Control", pair: "Pair", pin: "PIN shown on the TV", send: "Send", connecting: "Connecting…",
        nothing: "Nothing is playing", volume: "Volume", previous: "Previous", playPause: "Play or pause", next: "Next",
        back: "Devices", failed: "It did not work: {error}", unsupported: "Not supported", expired: "Pairing is over, press Pair again" },
  fr: { label: "Télécommande AirPlay", searching: "Recherche des HomePod et Apple TV…", none: "Aucun trouvé pour l'instant sur ce réseau",
        connect: "Contrôler", pair: "Jumeler", pin: "Code affiché sur la TV", send: "Envoyer", connecting: "Connexion…",
        nothing: "Rien en lecture", volume: "Volume", previous: "Précédent", playPause: "Lecture ou pause", next: "Suivant",
        back: "Appareils", failed: "Ça n'a pas marché : {error}", unsupported: "Non pris en charge", expired: "Le jumelage est terminé, appuyez de nouveau sur Jumeler" },
  de: { label: "AirPlay-Fernbedienung", searching: "Suche nach HomePods und Apple TVs …", none: "Noch keines in diesem Netzwerk gefunden",
        connect: "Steuern", pair: "Koppeln", pin: "PIN auf dem Fernseher", send: "Senden", connecting: "Verbinden …",
        nothing: "Nichts wird abgespielt", volume: "Lautstärke", previous: "Zurück", playPause: "Wiedergabe oder Pause", next: "Weiter",
        back: "Geräte", failed: "Das hat nicht geklappt: {error}", unsupported: "Nicht unterstützt", expired: "Die Kopplung ist beendet, erneut auf Koppeln tippen" },
  es: { label: "Mando AirPlay", searching: "Buscando HomePod y Apple TV…", none: "Ninguno encontrado aún en esta red",
        connect: "Controlar", pair: "Enlazar", pin: "PIN que muestra la TV", send: "Enviar", connecting: "Conectando…",
        nothing: "No se reproduce nada", volume: "Volumen", previous: "Anterior", playPause: "Reproducir o pausar", next: "Siguiente",
        back: "Dispositivos", failed: "No funcionó: {error}", unsupported: "No compatible", expired: "El enlace terminó, pulsa Enlazar de nuevo" },
  pt: { label: "Controle AirPlay", searching: "Procurando HomePods e Apple TVs…", none: "Nenhum encontrado ainda nesta rede",
        connect: "Controlar", pair: "Parear", pin: "PIN mostrado na TV", send: "Enviar", connecting: "Conectando…",
        nothing: "Nada está tocando", volume: "Volume", previous: "Anterior", playPause: "Reproduzir ou pausar", next: "Próxima",
        back: "Aparelhos", failed: "Não funcionou: {error}", unsupported: "Não compatível", expired: "O pareamento terminou, toque em Parear de novo" },
  ru: { label: "Пульт AirPlay", searching: "Поиск HomePod и Apple TV…", none: "В этой сети пока ничего не найдено",
        connect: "Управлять", pair: "Связать", pin: "PIN-код на экране ТВ", send: "Отправить", connecting: "Подключение…",
        nothing: "Ничего не играет", volume: "Громкость", previous: "Назад", playPause: "Воспроизведение или пауза", next: "Вперёд",
        back: "Устройства", failed: "Не получилось: {error}", unsupported: "Не поддерживается", expired: "Связывание завершено, нажмите «Связать» ещё раз" },
  ja: { label: "AirPlay リモコン", searching: "HomePod と Apple TV を探しています…", none: "このネットワークではまだ見つかりません",
        connect: "操作", pair: "ペアリング", pin: "テレビに表示された PIN", send: "送信", connecting: "接続中…",
        nothing: "再生していません", volume: "音量", previous: "前へ", playPause: "再生または一時停止", next: "次へ",
        back: "デバイス", failed: "うまくいきませんでした：{error}", unsupported: "非対応", expired: "ペアリングは終了しました。もう一度「ペアリング」を押してください" },
  zh: { label: "AirPlay 遥控器", searching: "正在查找 HomePod 和 Apple TV…", none: "此网络中暂未找到",
        connect: "控制", pair: "配对", pin: "电视上显示的 PIN", send: "发送", connecting: "正在连接…",
        nothing: "没有在播放", volume: "音量", previous: "上一首", playPause: "播放或暂停", next: "下一首",
        back: "设备", failed: "没有成功：{error}", unsupported: "不支持", expired: "配对已结束，请再次点按“配对”" },
  it: { label: "Telecomando AirPlay", searching: "Ricerca di HomePod e Apple TV…", none: "Ancora nessuno trovato in questa rete",
        connect: "Controlla", pair: "Abbina", pin: "PIN mostrato sulla TV", send: "Invia", connecting: "Connessione…",
        nothing: "Non è in riproduzione nulla", volume: "Volume", previous: "Precedente", playPause: "Riproduci o pausa", next: "Successivo",
        back: "Dispositivi", failed: "Non ha funzionato: {error}", unsupported: "Non supportato", expired: "L’abbinamento è terminato, premi di nuovo Abbina" },
  ko: { label: "AirPlay 리모컨", searching: "HomePod와 Apple TV를 찾는 중…", none: "이 네트워크에서 아직 찾지 못했습니다",
        connect: "제어", pair: "페어링", pin: "TV에 표시된 PIN", send: "보내기", connecting: "연결 중…",
        nothing: "재생 중인 곡이 없습니다", volume: "음량", previous: "이전", playPause: "재생 또는 일시 정지", next: "다음",
        back: "기기", failed: "실패했습니다: {error}", unsupported: "지원되지 않음", expired: "페어링이 끝났습니다. 페어링을 다시 누르세요" },
});
const t = (key, values) => Ampify.i18n.t(key, values);

const PANEL = "airplay";
const ICON_REMOTE = "";  // Remote, in Segoe Fluent Icons
const ICON_PREVIOUS = "";
const ICON_PLAY_PAUSE = "";
const ICON_NEXT = "";

function DeviceRow({ device, pairing, onPick, onPair, onPin }) {
  const [pin, setPin] = useState("");
  if (!device.canControl) {
    return h("card", { title: device.name, subtitle: [device.model, t("unsupported")].filter(Boolean).join(" · ") });
  }
  const needsPairing = device.needsPin && !device.paired;
  if (needsPairing && pairing === device.id) {
    return h("card", { title: device.name, subtitle: device.model },
      h("row", { gap: 8 },
        h("textfield", { label: t("pin"), value: pin, onChange: (event) => setPin(event.value), grow: true }),
        h("button", { label: t("send"), variant: "primary", disabled: pin.length < 4, onClick: () => onPin(device, pin) })));
  }
  return h("card", { title: device.name, subtitle: device.model },
    h("button", needsPairing ? { label: t("pair"), onClick: () => onPair(device) }
                             : { label: t("connect"), variant: "primary", onClick: () => onPick(device) }));
}

function Remote({ device, onBack }) {
  const [now, setNow] = useState(Ampify.airplay.nowPlaying());
  const [connected, setConnected] = useState(false);
  useEffect(() => Ampify.airplay.on("nowPlaying", (event) => setNow(event.nowPlaying)), []);
  useEffect(() => Ampify.airplay.on("connection", (event) => setConnected(event.state === "connected")), []);
  const line = now && now.title ? [now.artist, now.album].filter(Boolean).join(" · ") : "";
  return h("stack", { gap: 12, padding: 16 },
    h("button", { label: t("back"), variant: "tertiary", onClick: onBack }),
    h("text", { text: device.name, variant: "title" }),
    h("text", { text: !connected ? t("connecting") : now && now.title ? now.title : t("nothing"), variant: "subtitle" }),
    line ? h("text", { text: line, variant: "caption" }) : null,
    h("row", { gap: 8, align: "center" },
      h("button", { icon: ICON_PREVIOUS, tooltip: t("previous"), disabled: !connected, onClick: () => Ampify.airplay.previous() }),
      h("button", { icon: ICON_PLAY_PAUSE, tooltip: t("playPause"), variant: "primary", disabled: !connected, onClick: () => Ampify.airplay.playPause() }),
      h("button", { icon: ICON_NEXT, tooltip: t("next"), disabled: !connected, onClick: () => Ampify.airplay.next() })),
    h("slider", { label: t("volume"), min: 0, max: 100, step: 1, unit: " %", disabled: !connected || !now || now.volume === null,
                  value: now && now.volume !== null ? now.volume : 0, onChange: (event) => Ampify.airplay.setVolume(Number(event.value)) }));
}

function AirPlayPanel() {
  const [devices, setDevices] = useState(Ampify.airplay.scan());
  const [picked, setPicked] = useState(null);
  const [pairing, setPairing] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => Ampify.airplay.on("devices", (event) => setDevices(event.devices)), []);
  useEffect(() => Ampify.airplay.on("pairing", (event) => {
    if (event.step === "failed") setError(event.error);
    if (event.step === "done" || event.step === "failed") setPairing(null);
    if (event.step === "done") setDevices(Ampify.airplay.scan());
  }), []);
  useEffect(() => Ampify.airplay.on("connection", (event) => {
    if (event.state === "failed") {
      setError(event.error);
      setPicked(null);
    }
  }), []);

  const pick = (device) => {
    setError("");
    if (Ampify.airplay.connect(device.id)) setPicked(device);
  };
  const pair = (device) => {
    setError("");
    if (Ampify.airplay.pair(device.id)) setPairing(device.id);
  };
  const sendPin = (device, pin) => {
    setError("");
    if (Ampify.airplay.pair(device.id, pin)) return;
    setPairing(null);
    setError(t("expired"));
  };
  const back = () => {
    Ampify.airplay.disconnect();
    setPicked(null);
  };
  if (picked) return h(Remote, { device: picked, onBack: back });
  return h("stack", { gap: 8, padding: 16 },
    error ? h("text", { text: t("failed", { error }), variant: "caption", wrap: true }) : null,
    devices.length === 0 ? h("row", { gap: 8 }, h("spinner", { size: 16 }), h("text", { text: t("searching"), wrap: true, grow: true })) : null,
    devices.length === 0 ? h("text", { text: t("none"), variant: "caption" }) : null,
    ...devices.map((device) => h(DeviceRow, {
      key: device.id, device, pairing, onPick: pick, onPair: pair, onPin: sendPin,
    })));
}

let open = false;
const root = Ampify.ReactDOM.createRoot("panel:" + PANEL);  // its title: the manifest's name, translated
const button = Ampify.ui.playbar.addButton({ label: t("label"), icon: ICON_REMOTE, onClick: () => setOpen(!open) });

function setOpen(on) {
  open = on;
  Ampify.ui.setActive(button, on);
  if (on) {
    root.render(h(AirPlayPanel));
    return;
  }
  Ampify.airplay.disconnect();
  root.unmount();
}

Ampify.ui.panel.onClose(PANEL, () => {
  open = false;
  Ampify.ui.setActive(button, false);
  Ampify.airplay.disconnect();
});
