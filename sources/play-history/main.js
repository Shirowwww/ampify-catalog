// Every song played on this PC, newest first, stations included: Apple Music shows no history for a station such as
// Discovery. A song joins the list once it has played for a few seconds; each play is its own line, so a song heard
// twice shows twice. The list stays on the PC, in this element's storage, and has a search. A line opens the song in
// Apple Music, and its button plays it next; its cover and link come from Apple's public iTunes search, asked only for the lines shown.
const { h, useState, useEffect } = Ampify.React;
const { Button, Card, Text, TextField } = Ampify.components;

Ampify.i18n.define({
  en: {
    next: "Play next", queued: "Plays next", refused: "Apple Music did not take this song",
    search: "Search your history", noMatch: "No song here by that name.", now: "Playing", plays: "{count} plays",
    title: "Play history", empty: "Nothing yet: songs show here once they have played for a few seconds.",
    note: "Every song played on this device, stations included.", today: "Today", yesterday: "Yesterday",
    newer: "Newer", older: "Older", page: "{from}–{to} of {count}", clear: "Clear the history",
    undo: "Undo", confirm: "Click again to clear", open: "Open in Apple Music",
  },
  fr: {
    next: "Lire ensuite", queued: "Sera lu ensuite", refused: "Apple Music n'a pas pris ce morceau",
    search: "Chercher dans l'historique", noMatch: "Aucun morceau de ce nom ici.", now: "En cours", plays: "{count} écoutes",
    title: "Historique d'écoute", empty: "Rien pour l'instant : un morceau s'affiche ici après quelques secondes d'écoute.",
    note: "Tous les morceaux écoutés sur cet appareil, stations comprises.", today: "Aujourd'hui", yesterday: "Hier",
    newer: "Plus récents", older: "Plus anciens", page: "{from}–{to} sur {count}", clear: "Effacer l'historique",
    undo: "Annuler", confirm: "Cliquez encore pour effacer", open: "Ouvrir dans Apple Music",
  },
  de: {
    next: "Als Nächstes spielen", queued: "Läuft als Nächstes", refused: "Apple Music hat diesen Titel nicht angenommen",
    search: "Verlauf durchsuchen", noMatch: "Kein Titel mit diesem Namen.", now: "Läuft gerade", plays: "{count} Wiedergaben",
    title: "Wiedergabeverlauf", empty: "Noch nichts: Titel erscheinen hier, sobald sie einige Sekunden gelaufen sind.",
    note: "Alle Titel, die auf diesem Gerät liefen, Sender eingeschlossen.", today: "Heute", yesterday: "Gestern",
    newer: "Neuere", older: "Ältere", page: "{from}–{to} von {count}", clear: "Verlauf löschen",
    undo: "Rückgängig", confirm: "Zum Löschen erneut klicken", open: "In Apple Music öffnen",
  },
  es: {
    next: "Reproducir a continuación", queued: "Sonará a continuación", refused: "Apple Music no aceptó esta canción",
    search: "Buscar en el historial", noMatch: "Ninguna canción con ese nombre.", now: "Sonando", plays: "{count} reproducciones",
    title: "Historial de reproducción", empty: "Nada todavía: las canciones aparecen aquí tras sonar unos segundos.",
    note: "Todas las canciones que sonaron en este dispositivo, emisoras incluidas.", today: "Hoy", yesterday: "Ayer",
    newer: "Más recientes", older: "Más antiguas", page: "{from}–{to} de {count}", clear: "Borrar el historial",
    undo: "Deshacer", confirm: "Haz clic otra vez para borrar", open: "Abrir en Apple Music",
  },
  pt: {
    next: "Tocar a seguir", queued: "Tocará a seguir", refused: "O Apple Music não aceitou esta música",
    search: "Buscar no histórico", noMatch: "Nenhuma música com esse nome.", now: "Tocando", plays: "{count} reproduções",
    title: "Histórico de reprodução", empty: "Nada ainda: as músicas aparecem aqui depois de tocar alguns segundos.",
    note: "Todas as músicas tocadas neste aparelho, estações incluídas.", today: "Hoje", yesterday: "Ontem",
    newer: "Mais recentes", older: "Mais antigas", page: "{from}–{to} de {count}", clear: "Limpar o histórico",
    undo: "Anular", confirm: "Clique de novo para limpar", open: "Abrir no Apple Music",
  },
  ru: {
    next: "Воспроизвести следующей", queued: "Прозвучит следующей", refused: "Apple Music не приняла эту песню",
    search: "Поиск в истории", noMatch: "Песен с таким названием нет.", now: "Играет", plays: "Прослушиваний: {count}",
    title: "История прослушивания", empty: "Пока пусто: трек появится здесь через несколько секунд воспроизведения.",
    note: "Все треки, сыгранные на этом устройстве, включая станции.", today: "Сегодня", yesterday: "Вчера",
    newer: "Новее", older: "Старее", page: "{from}–{to} из {count}", clear: "Очистить историю",
    undo: "Отменить", confirm: "Нажмите ещё раз, чтобы очистить", open: "Открыть в Apple Music",
  },
  ja: {
    next: "次に再生", queued: "次に再生されます", refused: "Apple Music がこの曲を受け付けませんでした",
    search: "履歴を検索", noMatch: "該当する曲はありません。", now: "再生中", plays: "{count}回",
    title: "再生履歴", empty: "まだありません。曲は数秒再生されるとここに表示されます。",
    note: "このデバイスで再生したすべての曲（ステーションを含む）。", today: "今日", yesterday: "昨日",
    newer: "新しい順へ", older: "古い順へ", page: "{count} 曲中 {from}–{to}", clear: "履歴を消去",
    undo: "元に戻す", confirm: "もう一度クリックで消去", open: "Apple Music で開く",
  },
  zh: {
    next: "接下来播放", queued: "将接着播放", refused: "Apple Music 未接受这首歌曲",
    search: "搜索播放记录", noMatch: "没有找到这个名称的歌曲。", now: "正在播放", plays: "{count} 次播放",
    title: "播放历史", empty: "暂无记录：歌曲播放几秒后会显示在这里。",
    note: "在此设备上播放的所有歌曲，包括电台。", today: "今天", yesterday: "昨天",
    newer: "较新", older: "较早", page: "第 {from}–{to} 首，共 {count} 首", clear: "清除历史",
    undo: "撤销", confirm: "再次点击以清除", open: "在 Apple Music 中打开",
  },
  it: {
    next: "Riproduci dopo", queued: "Verrà riprodotto dopo", refused: "Apple Music non ha accettato questo brano",
    search: "Cerca nella cronologia", noMatch: "Nessun brano con questo nome.", now: "In riproduzione", plays: "{count} riproduzioni",
    title: "Cronologia di ascolto", empty: "Ancora niente: i brani compaiono qui dopo qualche secondo di ascolto.",
    note: "Tutti i brani ascoltati su questo dispositivo, stazioni incluse.", today: "Oggi", yesterday: "Ieri",
    newer: "Più recenti", older: "Meno recenti", page: "{from}–{to} di {count}", clear: "Cancella la cronologia",
    undo: "Annulla", confirm: "Clicca di nuovo per cancellare", open: "Apri in Apple Music",
  },
  ko: {
    next: "다음에 재생", queued: "다음에 재생됩니다", refused: "Apple Music이 이 곡을 받지 않았습니다",
    search: "기록 검색", noMatch: "해당 이름의 곡이 없습니다.", now: "재생 중", plays: "{count}회 재생",
    title: "재생 기록", empty: "아직 없습니다. 곡이 몇 초 재생되면 여기에 표시됩니다.",
    note: "이 기기에서 재생한 모든 곡(스테이션 포함).", today: "오늘", yesterday: "어제",
    newer: "최신", older: "이전", page: "{count}곡 중 {from}–{to}", clear: "기록 지우기",
    undo: "실행 취소", confirm: "지우려면 다시 클릭", open: "Apple Music에서 열기",
  },
});
const t = (key, values) => Ampify.i18n.t(key, values);

const TICK_MS = 5000;
const HEARD_MS = 10000;         // a song skipped at once is not a listen
const RESTART_MS = 15000;       // a song back under this position, from further on, is played again
const MAX_ENTRIES = 1000;
const PAGE_SIZE = 22;           // a line takes 9 nodes at most, its day 3 to 5, and a page 300
const SAID_MS = 2000;
const BUTTON_WIDTH = 40;        // of the button a line without an id lacks: the times stay in line
const MAX_NAME = 200;
const CONFIRM_MS = 4000;
const TYPING_MS = 500;
const COVER_SIZE = "120x120";   // shown at 48 pixels: sharp up to 250 %
const ITUNES = "https://itunes.apple.com/";
const APPLE_MUSIC = "https://music.apple.com/";
// A light page of Apple Music's web player, which names its script; the script holds the public token.
const WEB_PLAYER = "https://music.apple.com";
const WEB_PLAYER_PAGE = WEB_PLAYER + "/us/search";
const CATALOG = "https://amp-api.music.apple.com/v1/catalog/";
const TOKEN_KEPT_MS = 7 * 86400000;  // the token lasts a few months: read again weekly, or when refused
const RETRY_MS = 600000;
const CATALOG_ID = /^\d{1,19}$/;

// By characters: a cut in the middle of an emoji leaves half of it, which the storage and the interface refuse.
const cut = (text) => Array.from(String(text || "").trim()).slice(0, MAX_NAME).join("");

// Storage: entries = [{ title, artist, album, at, catalogId?, libraryId?, cover?, link? }], newest first. libraryId: a file
// of the user's own, which Apple's catalog does not have; its cover is a file of Apple Music's library.
let entries = Ampify.storage.get("entries", []);
const watchers = new Set();
let current = null;  // { key, heardMs, positionMs, logged }

function show(next) {
  entries = next.slice(0, MAX_ENTRIES);
  watchers.forEach((watcher) => watcher());
}

function save(next) {
  show(next);
  Ampify.storage.set("entries", entries);
}

// What the queue's current item, which must be that song, says of the song playing: { catalogId }, { libraryId } for a file
// of the user's own, or {} when Apple gives neither.
const plain = (text) => String(text || "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
  .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
function playingIds(track) {
  try {
    const queue = Ampify.player.queue.list();
    const items = queue && Array.isArray(queue.items) ? queue.items : [];
    const playing = items.find((item) => item && item.section === "current");
    if (!playing || plain(playing.title) !== plain(track.title)) return {};
    if (CATALOG_ID.test(String(playing.catalogId || ""))) return { catalogId: String(playing.catalogId) };
    return playing.libraryId ? { libraryId: playing.libraryId } : {};
  } catch (error) {
    Ampify.log("no id: " + (error && error.message));
    return {};
  }
}

const sameSong = (one, other) => one.title === other.title && one.artist === other.artist && one.album === other.album;

// The cover of a file of one's own, for this play and those listed before.
async function findOwnCover(entry) {
  const cover = await Ampify.library.artwork(entry.libraryId);
  // A file found before may be gone since (a new cover, a backup from another PC): the one just found takes its place.
  const coverOf = (known) => (String(known.cover || "").startsWith("https://") ? known.cover : cover || known.cover);
  save(entries.map((known) => (sameSong(known, entry) && !known.catalogId
    ? { ...known, libraryId: entry.libraryId, ...(coverOf(known) ? { cover: coverOf(known) } : {}) } : known)));
}

function log(track) {
  const cover = String(track.artwork || "").startsWith("https://") ? track.artwork : "";
  const entry = {
    title: cut(track.title), artist: cut(track.artist), album: cut(track.album), at: Date.now(),
    ...playingIds(track), ...(cover ? { cover } : {}),
  };
  save([entry, ...entries]);
  if (entry.libraryId) findOwnCover(entry).catch((error) => Ampify.log("no cover: " + (error && error.message)));
}

// The newest line is this very play, listed before the element started again (a setting changed): it was listed
// after the song's start, so less than its position ago.
function listedThisPlay(track, position) {
  const newest = entries[0];
  return Boolean(newest) && newest.title === cut(track.title) && newest.artist === cut(track.artist) &&
    Date.now() - newest.at <= position;
}

function tick() {
  const state = Ampify.player.state();
  const track = state && state.track;
  if (!state || !state.playing || !track || !cut(track.title)) return;
  const key = track.queueItemId || track.id || track.title + "\n" + track.artist;
  const position = state.positionMs || 0;
  // Back at its start without a track change (repeat one, or Previous): a new listen.
  const restarted = current && current.key === key && position + TICK_MS < current.positionMs && position < RESTART_MS;
  if (!current || current.key !== key || restarted) {
    current = { key, heardMs: 0, logged: !restarted && listedThisPlay(track, position) };
  }
  current.positionMs = position;
  current.heardMs += TICK_MS;
  if (!current.logged && current.heardMs >= HEARD_MS) {
    current.logged = true;
    log(track);
  }
}

// A new entry of the queue is a new listen, even of the same song.
Ampify.player.on("trackchange", () => {
  current = null;
  watchers.forEach((watcher) => watcher());  // the line that said "Playing"
});

// --- Covers and links ------------------------------------------------------------------------------------------------
// Apple Music's own catalog, through the API of its web player with the public token its page carries, as the
// Discord presence does: the iTunes search misses many songs (explicit ones, French rap). The iTunes search is the
// fallback when the token cannot be read.

// The storefront of the user's country, else of the language ("fr-FR" -> "fr"); Apple Music redirects to the user's own.
function storefront() {
  if (Ampify.storefront) return Ampify.storefront;  // since Ampify 1.9.8
  const match = /[-_]([A-Za-z]{2})$/.exec(String(Ampify.locale || ""));
  return match ? match[1].toLowerCase() : "us";
}

function parsed(reply) {
  if (!reply || reply.status !== 200) return null;
  try {
    return JSON.parse(reply.text);
  } catch {
    return null;
  }
}

// The web player's public token, kept a week in storage; null when its page gives none (tried again in 10 minutes).
// Searches running together share one read.
let tokenRead = null;
function webToken() {
  const kept = Ampify.storage.get("webToken", null);
  if (kept && Date.now() < kept.until) return Promise.resolve(kept.token || null);
  tokenRead = tokenRead || Ampify.http.get(WEB_PLAYER_PAGE)
    .then((page) => {
      const script = page.status === 200 ? (/\/assets\/index[~\w-]*\.js/.exec(page.text) || [])[0] : undefined;
      return script ? Ampify.http.get(WEB_PLAYER + script) : { status: 0, text: "" };
    })
    .then((answer) => {
      const token = answer.status === 200 ? (/eyJ[\w-]+\.eyJ[\w-]+\.[\w-]+/.exec(answer.text) || [])[0] || null : null;
      if (!token) Ampify.log("Apple Music's web player gave no token: the iTunes search is used");
      Ampify.storage.set("webToken", { token, until: Date.now() + (token ? TOKEN_KEPT_MS : RETRY_MS) });
      return token;
    })
    .finally(() => (tokenRead = null));
  return tokenRead;
}

// The words to search: slashes and brackets make the searches miss, "A / B (Live)" is looked up as "A B Live".
const searchWords = (entry) => (entry.artist + " " + entry.title).replace(/[/()[\]]+/g, " ").replace(/\s+/g, " ").trim();

// Songs of Apple Music's catalog as { trackName, artistName, trackId, cover, link }; null when it could not be asked.
async function searchCatalog(entry) {
  const token = await webToken();
  if (!token) return null;
  const path = entry.catalogId ? "/songs/" + entry.catalogId
    : "/search?types=songs&limit=25&term=" + encodeURIComponent(searchWords(entry));
  const reply = await Ampify.http.get(CATALOG + storefront() + path, { headers: { Authorization: "Bearer " + token, Origin: WEB_PLAYER } });
  if (reply.status === 401 || reply.status === 403) Ampify.storage.remove("webToken");  // read again next time
  const answer = parsed(reply);
  if (!answer) return null;
  const songs = entry.catalogId ? answer.data || [] : ((answer.results || {}).songs || {}).data || [];
  return songs.map((song) => {
    const about = song.attributes || {};
    return { trackName: about.name, artistName: about.artistName, albumName: about.albumName, trackId: song.id,
             cover: String((about.artwork || {}).url || "").replace("{w}x{h}", COVER_SIZE), link: about.url || "" };
  });
}

// The same from the iTunes search; null when it could not be asked either.
async function searchItunes(entry) {
  const query = entry.catalogId ? "lookup?id=" + entry.catalogId
    : "search?media=music&entity=song&limit=25&term=" + encodeURIComponent(searchWords(entry));
  const answer = parsed(await Ampify.http.get(ITUNES + query + "&country=" + storefront()));
  if (!answer) return null;
  return (answer.results || []).filter((hit) => hit.trackName).map((hit) => ({
    trackName: hit.trackName, artistName: hit.artistName, albumName: hit.collectionName, trackId: hit.trackId,
    cover: String(hit.artworkUrl100 || "").replace(/\d+x\d+bb/, COVER_SIZE + "bb"), link: hit.trackViewUrl || "",
  }));
}

// The hit that is this very song: by its catalog id, else by its title and one of its credited artists, from the
// same album when the song came out more than once (a single, then the album: each has its own cover).
function matchOf(entry, hits) {
  if (entry.catalogId) return hits.find((hit) => String(hit.trackId) === entry.catalogId);
  // One of the artists credited: "A & B" or "A, B" plays as A, and B's own songs too.
  const credits = (credited) => plain(credited) === plain(entry.artist) ||
    String(credited || "").split(/\s*(?:&|,|\band\b|\bet\b|\bx\b|\bfeat\.?|\bft\.?)\s*/i).some((name) => plain(name) === plain(entry.artist));
  const songs = hits.filter((hit) => plain(hit.trackName) === plain(entry.title) && credits(hit.artistName));
  return songs.find((hit) => entry.album && plain(hit.albumName) === plain(entry.album)) || songs[0];
}

// Fills the cover and link of the entries shown that have none, once per start, or again the next time the page shows
// one when nobody answered (no network). The page draws again as each one arrives. Two at a time, under the four
// requests an element may have in flight.
const asked = new Set();
async function resolve(shown) {
  const missing = shown.filter((entry) => !(entry.cover && entry.link) && !asked.has(entry.at));
  missing.forEach((entry) => asked.add(entry.at));
  let isFound = false;
  const next = async () => {
    const entry = missing.shift();
    if (!entry) return;
    const hits = (await searchCatalog(entry)) || (await searchItunes(entry));
    if (!hits) asked.delete(entry.at);
    const hit = hits && matchOf(entry, hits);
    if (hit) {
      const link = String(hit.link).startsWith(APPLE_MUSIC) ? hit.link : "";
      const cover = String(hit.cover).startsWith("https://") ? hit.cover : "";
      isFound = true;
      show(entries.map((known) => (known.at === entry.at && known.title === entry.title
        ? { ...known, cover: known.cover || cover, link } : known)));
    }
    await next();
  };
  try {
    await Promise.all([next(), next()]);
  } finally {
    if (isFound) save(entries);  // once for the page: the whole list is written each time
  }
}

function open(entry) {
  if (entry.link) Ampify.http.open(entry.link);
  else if (entry.catalogId) Ampify.http.open(Ampify.uri.build("song", entry.catalogId, { storefront: storefront() }));
}

// The id of the song, kept with the play or read in its link (".../album/x/123?i=456"); "" when neither has it.
const songId = (entry) => entry.catalogId || entry.libraryId || (/[?&]i=(\d{1,19})(?:&|$)/.exec(entry.link || "") || [])[1] || "";

async function playNext(entry) {
  try {
    const library = !entry.catalogId && Boolean(entry.libraryId);
    return Boolean(await Ampify.player.queue.add(songId(entry), { position: "next", library }));
  } catch (error) {
    Ampify.log("not queued: " + (error && error.message));
    return false;
  }
}

// --- The page --------------------------------------------------------------------------------------------------------

const timeOf = (at) => Ampify.i18n.time(at);
const dayKey = (at) => new Date(at).toDateString();

function dayName(at) {
  if (dayKey(at) === dayKey(Date.now())) return t("today");
  const now = new Date(Date.now());
  // By the calendar: the day the clocks change has 23 or 25 hours.
  if (dayKey(at) === dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1))) return t("yesterday");
  return Ampify.i18n.date(at);
}

const FAINT = "#2B808080";  // over a light page as over a dark one
const CLEAR = "#00000000";
const NARROW = 360;  // under this, two columns become one

// The newest line is the song playing.
function playsNow(entry) {
  const state = Ampify.player.state();
  const track = state && state.track;
  return Boolean(track) && entry === entries[0] && entry.title === cut(track.title) && entry.artist === cut(track.artist);
}

// A list with its first line about to play: a plus would say "add to the library", as in Apple Music.
const NEXT_ICON = '<svg viewBox="0 0 24 24"><path d="M3 4.4v6.2a.6.6 0 0 0 .92.5l4.8-3.1a.6.6 0 0 0 0-1l-4.8-3.1a.6.6 0 0 0-.92.5z' +
  'M12 6.6h8a.9.9 0 0 1 0 1.8h-8a.9.9 0 0 1 0-1.8zM4 13.1h16a.9.9 0 0 1 0 1.8H4a.9.9 0 0 1 0-1.8zM4 18.6h16a.9.9 0 0 1 0 1.8H4a.9.9 0 0 1 0-1.8z"/></svg>';
const NEXT_LOOK = { next: NEXT_ICON, queued: "\uE73E", refused: "\uE783" };  // CheckMark, Error in Segoe Fluent Icons

// Puts the song right after the one playing, and says for a moment whether Apple Music took it.
function NextButton({ entry }) {
  const [said, setSaid] = useState("next");
  useEffect(() => {
    if (said === "next") return undefined;
    const timer = setTimeout(() => setSaid("next"), SAID_MS);
    return () => clearTimeout(timer);
  }, [said]);
  return h(Button, { icon: NEXT_LOOK[said], tooltip: t(said), variant: "tertiary", onClick: () => playNext(entry).then((taken) => setSaid(taken ? "queued" : "refused")) });
}

function Line({ entry, order }) {
  const look = { width: 48, height: 48, cornerRadius: 6 };
  const canOpen = Boolean(entry.link || entry.catalogId);
  const now = playsNow(entry);
  return h(Card, { padding: "7,10,7,8", background: CLEAR, onClick: canOpen ? () => open(entry) : undefined, tooltip: canOpen ? t("open") : undefined,
                   enter: `rise 300ms ${Math.min(order, 12) * 25}ms` },
    h("row", { gap: 12 },
      entry.cover ? h("image", { src: entry.cover, label: entry.album || entry.title, fit: "cover", ...look })
        : h("layer", { background: FAINT, ...look }, h("icon", { icon: Ampify.icons.get("music"), size: 20, align: "center", valign: "center" })),
      h("stack", { grow: true, gap: 0, valign: "center" },
        h(Text, { size: 14, weight: 600, maxLines: 1 }, entry.title),
        h(Text, { variant: "caption", maxLines: 1 }, [entry.artist, entry.album].filter(Boolean).join(" · "))),
      h(Text, { variant: "caption", valign: "center", wrap: false, ...(now ? { color: "accent", weight: 600 } : {}) }, now ? t("now") : timeOf(entry.at)),
      songId(entry) ? h(NextButton, { entry }) : h("stack", { width: BUTTON_WIDTH })));
}

// The lines of a page under the name of their day, with how many songs that whole day has.
function daysOf(found, shown) {
  const counts = new Map();
  for (const entry of found) counts.set(dayKey(entry.at), (counts.get(dayKey(entry.at)) || 0) + 1);
  const days = [];
  shown.forEach((entry, order) => {
    const key = dayKey(entry.at);
    if (!days.length || days[days.length - 1].key !== key) days.push({ key, at: entry.at, count: counts.get(key), lines: [] });
    days[days.length - 1].lines.push(h(Line, { key: entry.at + ":" + entry.title, entry, order }));
  });
  return days;
}

function Day({ day }) {
  const name = h(Text, { size: 20, weight: 700 }, dayName(day.at));
  return h("stack", { gap: 6 },
    day.count > 1 ? h("row", { gap: 10 }, name, h(Text, { variant: "caption", valign: "center", grow: true }, t("plays", { count: Ampify.i18n.number(day.count) }))) : name,
    h("grid", { columns: 2, minColumn: NARROW, gap: 4 }, ...day.lines));
}

const searched = (words) => {
  const wanted = plain(words).split(" ").filter(Boolean);
  if (wanted.length === 0) return entries;
  return entries.filter((entry) => {
    const text = plain([entry.title, entry.artist, entry.album].join(" "));
    return wanted.every((word) => text.includes(word));
  });
};

// Where the page opens. Turning it opens it again, from its top: its state starts over, with this.
const FIRST_VIEW = { start: 0, words: "" };
let opensOn = FIRST_VIEW;

function HistoryPage() {
  const [, setStamp] = useState(0);
  const [start, setStart] = useState(opensOn.start);
  const [confirming, setConfirming] = useState(false);
  const [cleared, setCleared] = useState(null);  // what the last clearing took, for as long as the page stays
  const [words, setWords] = useState(opensOn.words);
  useEffect(() => {
    opensOn = FIRST_VIEW;
    const watcher = () => setStamp((n) => n + 1);
    watchers.add(watcher);
    return () => watchers.delete(watcher);
  }, []);
  // The last page when the list has shrunk under the one shown (cleared, or cut at MAX_ENTRIES).
  const found = searched(words);
  const lastPage = Math.max(0, Math.floor((found.length - 1) / PAGE_SIZE) * PAGE_SIZE);
  const first = Math.min(start, lastPage);
  const shown = found.slice(first, first + PAGE_SIZE);
  useEffect(() => {
    const ask = () => resolve(shown).catch((error) => Ampify.log("covers not found: " + (error && error.message)));
    if (!words) return void ask();
    const timer = setTimeout(ask, TYPING_MS);  // not at every letter
    return () => clearTimeout(timer);
  }, [first, entries.length, entries.length ? entries[0].at : 0, words]);  // a full list keeps its length
  useEffect(() => {
    if (!confirming) return undefined;
    const timer = setTimeout(() => setConfirming(false), CONFIRM_MS);
    return () => clearTimeout(timer);
  }, [confirming]);

  const undo = () => {
    save(entries.concat(cleared).slice(0, MAX_ENTRIES));  // what was played since stays, the newest first
    setCleared(null);
  };
  const undoButton = cleared ? h(Button, { key: "undo", label: t("undo"), variant: "secondary", onClick: undo }) : null;
  if (entries.length === 0) {
    return h("stack", { gap: 16 }, h(Text, { size: 15, wrap: true }, t("empty")), h("row", null, undoButton, h("stack", { grow: true })));
  }
  const clear = () => {
    if (!confirming) return setConfirming(true);
    setConfirming(false);
    setStart(0);
    setCleared(entries);
    save([]);
  };
  const search = (value) => {
    setWords(String(value || ""));
    setStart(0);
  };
  // The buttons are under the lines: the next ones show from the first.
  const turnTo = (next) => {
    opensOn = { start: next, words };
    Ampify.ui.navigate("/play-history");
  };
  return h("stack", { gap: 22, padding: "0,8,32,0" },
    h("row", { gap: 16 },
      h("stack", { width: 300 }, h(TextField, { placeholder: t("search"), value: words, onChange: search })),
      h(Text, { variant: "caption", grow: true, valign: "center", maxLines: 2 }, t("note")),
      undoButton || h(Button, { key: "clear", label: t(confirming ? "confirm" : "clear"), variant: "secondary", onClick: clear })),
    ...(found.length === 0 ? [h(Text, { size: 15 }, t("noMatch"))] : daysOf(found, shown).map((day) => h(Day, { key: day.key, day }))),
    found.length <= PAGE_SIZE ? null : h("row", { gap: 8 },
      h(Button, { label: t("newer"), variant: "secondary", disabled: first === 0, onClick: () => turnTo(Math.max(0, first - PAGE_SIZE)) }),
      h(Text, { variant: "caption", grow: true, align: "center", valign: "center" },
        t("page", { from: first + 1, to: first + shown.length, count: Ampify.i18n.number(found.length) })),
      h(Button, { label: t("older"), variant: "secondary", disabled: first + PAGE_SIZE >= found.length,
                  onClick: () => turnTo(first + PAGE_SIZE) })));
}

const timer = setInterval(tick, TICK_MS);
Ampify.onStop(() => clearInterval(timer));

// The app's "/play-history" page, and its entry in the sidebar: a clock with an arrow running back (icons take paths
// only, drawn in the text colour).
globalThis.render = () => h(HistoryPage);
const HISTORY_ICON = '<svg viewBox="0 0 24 24"><path d="' +
  "M12 3a9 9 0 1 1-8.66 11.45 1 1 0 1 1 1.92-.55A7 7 0 1 0 6.3 7.5H8a1 1 0 0 1 0 2H4a1 1 0 0 1-1-1v-4a1 1 0 0 1 2 0v1.36A8.98 8.98 0 0 1 12 3z" +
  "M12 7a1 1 0 0 1 1 1v3.59l2.7 2.7a1 1 0 0 1-1.4 1.42l-3-3A1 1 0 0 1 11 12V8a1 1 0 0 1 1-1z" +
  '"/></svg>';
Ampify.ui.sidebar.addItem({ label: t("title"), icon: HISTORY_ICON, onClick: () => Ampify.ui.navigate("/play-history") });
