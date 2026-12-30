// Bookmarks, like Spicetify's bookmark.js. "Bookmark" in the context menu of a song, album, artist or playlist saves
// it; the playback bar button saves the song playing at its current position. "Bookmarks", in the sidebar and in Apple
// Music's main menu, lists them with their covers, newest first, with a search: a click plays the song from that moment,
// or opens the item in Apple Music; the cross forgets it.
const { h, useState, useEffect } = Ampify.React;
const { Button, Card, Text, TextField } = Ampify.components;

Ampify.i18n.define({
  en: {
    search: "Search your bookmarks", noMatch: "No bookmark by that name.", playFrom: "Play from {time}",
    "kind.song": "Song", "kind.album": "Album", "kind.artist": "Artist", "kind.playlist": "Playlist", "kind.station": "Station", newer: "Newer", older: "Older", page: "{from}–{to} of {count}",
    menu: "Bookmark", button: "Bookmark this moment", list: "Bookmarks", open: "Open", undo: "Undo", removed: "Removed: {title}", remove: "Remove",
    empty: "Nothing is bookmarked yet. Use \"Bookmark\" in a menu, or the button in the playback bar.",
  },
  fr: {
    search: "Chercher dans les signets", noMatch: "Aucun signet de ce nom.", playFrom: "Lire à partir de {time}",
    "kind.song": "Morceau", "kind.album": "Album", "kind.artist": "Artiste", "kind.playlist": "Playlist", "kind.station": "Station", newer: "Plus récents", older: "Plus anciens", page: "{from}–{to} sur {count}",
    menu: "Ajouter un signet", button: "Marquer cet instant", list: "Signets", open: "Ouvrir", undo: "Annuler", removed: "Retiré : {title}", remove: "Retirer",
    empty: "Aucun signet pour l'instant. Utilisez « Ajouter un signet » dans un menu, ou le bouton de la barre de lecture.",
  },
  de: {
    search: "Lesezeichen durchsuchen", noMatch: "Kein Lesezeichen mit diesem Namen.", playFrom: "Ab {time} abspielen",
    "kind.song": "Titel", "kind.album": "Album", "kind.artist": "Künstler", "kind.playlist": "Playlist", "kind.station": "Sender", newer: "Neuere", older: "Ältere", page: "{from}–{to} von {count}",
    menu: "Lesezeichen setzen", button: "Diesen Moment merken", list: "Lesezeichen", open: "Öffnen", undo: "Rückgängig", removed: "Entfernt: {title}", remove: "Entfernen",
    empty: "Noch keine Lesezeichen. Nutzen Sie „Lesezeichen setzen“ in einem Menü oder die Schaltfläche in der Wiedergabeleiste.",
  },
  es: {
    search: "Buscar en los marcadores", noMatch: "Ningún marcador con ese nombre.", playFrom: "Reproducir desde {time}",
    "kind.song": "Canción", "kind.album": "Álbum", "kind.artist": "Artista", "kind.playlist": "Lista", "kind.station": "Emisora", newer: "Más recientes", older: "Más antiguas", page: "{from}–{to} de {count}",
    menu: "Añadir marcador", button: "Marcar este momento", list: "Marcadores", open: "Abrir", undo: "Deshacer", removed: "Quitado: {title}", remove: "Quitar",
    empty: "Todavía no hay marcadores. Usa «Añadir marcador» en un menú o el botón de la barra de reproducción.",
  },
  pt: {
    search: "Buscar nos marcadores", noMatch: "Nenhum marcador com esse nome.", playFrom: "Tocar a partir de {time}",
    "kind.song": "Música", "kind.album": "Álbum", "kind.artist": "Artista", "kind.playlist": "Playlist", "kind.station": "Estação", newer: "Mais recentes", older: "Mais antigos", page: "{from}–{to} de {count}",
    menu: "Adicionar marcador", button: "Marcar este momento", list: "Marcadores", open: "Abrir", undo: "Anular", removed: "Removido: {title}", remove: "Remover",
    empty: "Ainda não há marcadores. Use «Adicionar marcador» em um menu ou o botão da barra de reprodução.",
  },
  ru: {
    search: "Поиск по закладкам", noMatch: "Закладок с таким названием нет.", playFrom: "Воспроизвести с {time}",
    "kind.song": "Песня", "kind.album": "Альбом", "kind.artist": "Исполнитель", "kind.playlist": "Плейлист", "kind.station": "Станция", newer: "Новее", older: "Старее", page: "{from}–{to} из {count}",
    menu: "Добавить закладку", button: "Отметить этот момент", list: "Закладки", open: "Открыть", undo: "Отменить", removed: "Убрано: {title}", remove: "Убрать",
    empty: "Закладок пока нет. Используйте «Добавить закладку» в меню или кнопку на панели воспроизведения.",
  },
  ja: {
    search: "ブックマークを検索", noMatch: "該当するブックマークはありません。", playFrom: "{time}から再生",
    "kind.song": "曲", "kind.album": "アルバム", "kind.artist": "アーティスト", "kind.playlist": "プレイリスト", "kind.station": "ステーション", newer: "新しい", older: "古い", page: "{count}件中{from}–{to}",
    menu: "ブックマークに追加", button: "この瞬間をブックマーク", list: "ブックマーク", open: "開く", undo: "元に戻す", removed: "削除しました: {title}", remove: "削除",
    empty: "ブックマークはまだありません。メニューの「ブックマークに追加」か、再生バーのボタンを使ってください。",
  },
  zh: {
    search: "搜索书签", noMatch: "没有找到这个名称的书签。", playFrom: "从 {time} 开始播放",
    "kind.song": "歌曲", "kind.album": "专辑", "kind.artist": "艺人", "kind.playlist": "播放列表", "kind.station": "电台", newer: "较新", older: "较早", page: "{from}–{to}，共 {count}",
    menu: "添加书签", button: "为此刻添加书签", list: "书签", open: "打开", undo: "撤销", removed: "已移除：{title}", remove: "移除",
    empty: "还没有书签。请在菜单中使用“添加书签”，或使用播放栏中的按钮。",
  },
  it: {
    search: "Cerca nei segnalibri", noMatch: "Nessun segnalibro con questo nome.", playFrom: "Riproduci da {time}",
    "kind.song": "Brano", "kind.album": "Album", "kind.artist": "Artista", "kind.playlist": "Playlist", "kind.station": "Stazione", newer: "Più recenti", older: "Meno recenti", page: "{from}–{to} di {count}",
    menu: "Aggiungi ai segnalibri", button: "Segna questo istante", list: "Segnalibri", open: "Apri", undo: "Annulla", removed: "Rimosso: {title}", remove: "Rimuovi",
    empty: "Ancora nessun segnalibro. Usa «Aggiungi ai segnalibri» in un menu, o il pulsante nella barra di riproduzione.",
  },
  ko: {
    search: "북마크 검색", noMatch: "해당 이름의 북마크가 없습니다.", playFrom: "{time}부터 재생",
    "kind.song": "곡", "kind.album": "앨범", "kind.artist": "아티스트", "kind.playlist": "플레이리스트", "kind.station": "스테이션", newer: "최신", older: "이전", page: "{count}개 중 {from}–{to}",
    menu: "북마크에 추가", button: "이 시점을 북마크", list: "북마크", open: "열기", undo: "실행 취소", removed: "삭제됨: {title}", remove: "삭제",
    empty: "아직 북마크가 없습니다. 메뉴의 \"북마크에 추가\"나 재생 바의 버튼을 사용하세요.",
  },
});
const t = (key, values) => Ampify.i18n.t(key, values);

const MAX_BOOKMARKS = 200;
const MAX_NAME = 200;
const PAGE_SIZE = 30;  // the interface holds 300 nodes at most, and a bookmark takes nine
const COVER_SIZE = 160;
const SAID_MS = 1500;
const SEARCH_FROM = 8;     // a shorter list is read at a glance
const WAITED_MS = 120000;  // how long a moment waits for its song to start
const KINDS = ["song", "album", "artist", "playlist", "station"];  // what Ampify.uri.build can link to
const ITEM_ID = /^[A-Za-z0-9.-]{1,64}$/;  // catalog ids are digits, library playlists look like "pl.u-abc"
const CATALOG_ID = /^\d{1,19}$/;

// Lower case, without accents or punctuation, to tell whether two names are the same song.
const plain = (text) => String(text || "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
// By characters: a cut in the middle of an emoji leaves half of it, which the storage and the interface refuse.
const cut = (text) => Array.from(String(text || "").trim()).slice(0, MAX_NAME).join("");

// Storage: bookmarks = [{ title, added, kind?, id?, cover? }] for an item, [{ title, artist, positionMs, added, catalogId?,
// libraryId?, cover? }] for a moment, oldest first. libraryId: a file of the user's own, which Apple's catalog does not have.
let bookmarks = Ampify.storage.get("bookmarks", []);
const watchers = new Set();

function save(next) {
  bookmarks = next.slice(-MAX_BOOKMARKS);
  Ampify.storage.set("bookmarks", bookmarks);
  watchers.forEach((watcher) => watcher());
}

const isMoment = (bookmark) => typeof bookmark.positionMs === "number";

function addItem(title, item) {
  const name = cut(title);
  if (!name) return false;
  const kind = item && KINDS.includes(item.kind) ? item.kind : "";
  const id = kind && item && typeof item.id === "string" && ITEM_ID.test(item.id) ? item.id : "";
  if (id && bookmarks.some((known) => known.kind === kind && known.id === id)) return false;
  save([...bookmarks, { title: name, ...(id ? { kind, id } : {}), added: Date.now() }]);
  return true;
}

// What the queue's current item, which must be that song, says of the song playing: { catalogId }, { libraryId } for a file
// of the user's own, or {} when Apple gives neither.
function playingIds(track) {
  if (!track) return {};
  try {
    const queue = Ampify.player.queue.list();
    const items = queue && Array.isArray(queue.items) ? queue.items : [];
    const current = items.find((item) => item && item.section === "current");
    if (!current || plain(current.title) !== plain(track.title)) return {};
    if (CATALOG_ID.test(String(current.catalogId || ""))) return { catalogId: String(current.catalogId) };
    return current.libraryId ? { libraryId: current.libraryId } : {};
  } catch (error) {
    Ampify.log("no id for \"" + track.title + "\": " + (error && error.message));
    return {};
  }
}

const playingCatalogId = (track) => playingIds(track).catalogId || "";

// Whether there was a song to keep.
function addMoment() {
  const state = Ampify.player.state();
  const track = state.track;
  if (!track || !cut(track.title)) return false;
  const cover = String(track.artwork || "").startsWith("https://") ? track.artwork : "";
  save([...bookmarks, {
    title: cut(track.title), artist: cut(track.artist), positionMs: Math.max(0, Math.round(state.positionMs || 0)),
    ...playingIds(track), ...(cover ? { cover } : {}), added: Date.now(),
  }]);
  return true;
}

// The storefront of the user's country, else of the language ("en-US" -> "us"); Apple Music redirects to the user's own.
function storefront() {
  if (Ampify.storefront) return Ampify.storefront;  // since Ampify 1.9.8
  const match = /[-_]([A-Za-z]{2})$/.exec(String(Ampify.locale || ""));
  return match ? match[1].toLowerCase() : "us";
}

// --- Covers ----------------------------------------------------------------------------------------------------------

const asked = new Set();  // the bookmarks looked up since the start

// What to look for in Apple's catalog, null for what it has no cover of by name (a playlist, a station).
function wantedOf(bookmark) {
  if (isMoment(bookmark)) return { kind: "song", name: bookmark.title, artist: bookmark.artist };
  return bookmark.id && ["song", "album", "artist"].includes(bookmark.kind) ? { kind: bookmark.kind, name: bookmark.title } : null;
}

// An item came with its id: only that very one counts, not another album of the same name.
async function coverOf(bookmark, wanted) {
  const own = bookmark.libraryId ? await Ampify.library.artwork(bookmark.libraryId) : "";
  if (own) return own;
  const found = await Ampify.music.find(wanted, { size: COVER_SIZE });
  return found && (isMoment(bookmark) || String(found.id) === bookmark.id) ? found.artwork : "";
}

// The covers the bookmarks shown lack, kept with them.
async function findCovers(shown) {
  for (const bookmark of shown) {
    const wanted = wantedOf(bookmark);
    if (bookmark.cover || !wanted || asked.has(bookmark.added)) continue;
    asked.add(bookmark.added);
    const cover = await coverOf(bookmark, wanted).catch((error) => {
      asked.delete(bookmark.added);  // no network: the list asks again the next time it opens
      throw error;
    });
    if (cover) save(bookmarks.map((known) => (known.added === bookmark.added && known.title === bookmark.title ? { ...known, cover } : known)));
  }
}

const linkOf = (kind, id) => Ampify.uri.build(kind, id, { storefront: storefront() });

// Is this moment on the song playing now? By catalog id when both are known, else by title and artist.
function onNowPlaying(moment, track, catalogId) {
  if (!track) return false;
  if (moment.catalogId && catalogId) return moment.catalogId === catalogId;
  return plain(moment.title) === plain(track.title) && plain(moment.artist) === plain(track.artist);
}

function canOpen(bookmark, track, catalogId) {
  if (!isMoment(bookmark)) return Boolean(bookmark.kind && bookmark.id);
  // A file of one's own has no page to open: it only goes after a song.
  return Boolean(bookmark.catalogId || (bookmark.libraryId && track)) || onNowPlaying(bookmark, track, catalogId);
}

let awaited = null;  // { moment, until }: the moment to go to once its song plays

// Goes to a moment of the song playing, or plays its song next and moves on to it. When Apple Music does not take the
// song, its page opens, and the moment still waits for the song to be played from there.
async function goBack(moment) {
  const { track } = Ampify.player.state();
  if (onNowPlaying(moment, track, playingCatalogId(track))) return void Ampify.player.seek(moment.positionMs);
  const library = !moment.catalogId && Boolean(moment.libraryId);
  if (!moment.catalogId && !library) return;
  awaited = { moment, until: Date.now() + WAITED_MS };
  let taken = false;
  try {
    taken = Boolean(track) && (await Ampify.player.queue.add(moment.catalogId || moment.libraryId, { position: "next", library }));
  } catch (error) {
    Ampify.log("not queued: " + (error && error.message));
  }
  if (taken) Ampify.player.next();
  else if (moment.catalogId) Ampify.http.open(linkOf("song", moment.catalogId));
}

// By its names too: Apple may play another version of the song asked, under another id.
function onSongStarted() {
  if (!awaited) return;
  const { moment, until } = awaited;
  if (Date.now() > until) return void (awaited = null);
  const { track, playing } = Ampify.player.state();
  if (!onNowPlaying(moment, track, playingCatalogId(track)) && !onNowPlaying(moment, track, "")) return;
  awaited = null;
  Ampify.player.seek(moment.positionMs);
  if (!playing) Ampify.player.play();
}

function open(bookmark) {
  if (isMoment(bookmark)) goBack(bookmark);
  else if (bookmark.kind && bookmark.id) Ampify.http.open(linkOf(bookmark.kind, bookmark.id));
}

let removed = null;  // { bookmark, index }: the last one taken out, while the panel stays open

function removeAt(index) {
  removed = { bookmark: bookmarks[index], index };
  save(bookmarks.filter((bookmark, i) => i !== index));
}

function putBack() {
  const { bookmark, index } = removed;
  removed = null;
  save([...bookmarks.slice(0, index), bookmark, ...bookmarks.slice(index)]);
}

function clock(ms) {
  const seconds = Math.floor(ms / 1000);
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}

Ampify.ui.menu.addItem("context", {
  label: t("menu"),
  onClick: (click) => {
    if (addItem(click && click.title, click && click.item)) Ampify.log("bookmarked \"" + click.title + "\"");
  },
});

// An icon: the bar has no room for the sentence, which shows as its tooltip. It lights up for a moment once the song is
// kept: nothing else on screen says so.
const button = Ampify.ui.playbar.addButton({
  label: t("button"), icon: "\uE8A4",  // Bookmarks, in Segoe Fluent Icons
  onClick: () => {
    if (!addMoment()) return;
    Ampify.ui.setActive(button, true);
    setTimeout(() => Ampify.ui.setActive(button, false), SAID_MS);
  },
});

// --- The list --------------------------------------------------------------------------------------------------------

const FAINT = "#2B808080";  // over a light page as over a dark one
const CLEAR = "#00000000";
const WIDTH = 460;
const svg = (path) => '<svg viewBox="0 0 24 24"><path d="' + path + '"/></svg>';
const ICONS = {  // where there is no cover; a music note for the others
  artist: svg("M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm0 2c-4.4 0-8 2.2-8 5v1h16v-1c0-2.8-3.6-5-8-5z"),
  playlist: svg("M4 6h12v2H4zM4 11h9v2H4zM4 16h7v2H4zM17 10h5v2h-3v5.5a2.5 2.5 0 1 1-2-2.45z"),
};
const REMOVE_GLYPH = "\uE711";  // Cancel

function Line({ bookmark, index, order, openable }) {
  const look = { width: 48, height: 48, cornerRadius: bookmark.kind === "artist" ? 24 : 6 };
  const note = bookmark.artist || (bookmark.kind ? t("kind." + bookmark.kind) : "");
  return h(Card, { padding: "6,6,6,8", background: CLEAR, onClick: openable ? () => open(bookmark) : undefined, tooltip: openable ? (isMoment(bookmark) ? t("playFrom", { time: clock(bookmark.positionMs) }) : t("open")) : undefined,
                   enter: `rise 300ms ${Math.min(order, 10) * 25}ms` },
    h("row", { gap: 12 },
      bookmark.cover ? h("image", { src: bookmark.cover, label: "", fit: "cover", ...look })
        : h("layer", { background: FAINT, ...look }, h("icon", { icon: ICONS[bookmark.kind] || Ampify.icons.get("music"), size: 20, align: "center", valign: "center" })),
      h("stack", { grow: true, gap: 0, valign: "center" },
        h(Text, { size: 14, weight: 600, maxLines: 1 }, bookmark.title),
        note ? h(Text, { variant: "caption", maxLines: 1 }, note) : null),
      isMoment(bookmark) ? h(Text, { size: 14, weight: 600, color: "accent", valign: "center", wrap: false }, clock(bookmark.positionMs)) : null,
      h(Button, { icon: REMOVE_GLYPH, tooltip: t("remove"), variant: "tertiary", onClick: () => removeAt(index) })));
}

// The panel, newest first. It follows the song too, because a click means "seek" while the moment's song plays.
function Panel() {
  const [, setStamp] = useState(0);
  const [start, setStart] = useState(0);
  const [words, setWords] = useState("");
  useEffect(() => {
    const watcher = () => setStamp((n) => n + 1);
    watchers.add(watcher);
    return () => {
      watchers.delete(watcher);
      removed = null;
    };
  }, []);
  const wanted = plain(words).split(" ").filter(Boolean);
  const found = bookmarks.map((bookmark, index) => ({ bookmark, index })).reverse()
    .filter(({ bookmark }) => wanted.every((word) => plain(bookmark.title + " " + (bookmark.artist || "")).includes(word)));
  const lastPage = Math.max(0, Math.floor((found.length - 1) / PAGE_SIZE) * PAGE_SIZE);
  const first = Math.min(start, lastPage);
  const shown = found.slice(first, first + PAGE_SIZE);
  useEffect(() => {
    findCovers(shown.map(({ bookmark }) => bookmark)).catch((error) => Ampify.log("no cover: " + (error && error.message)));
  }, [first, bookmarks.length, words]);

  const undo = removed ? h("row", { key: "undo", gap: 12, padding: "0,0,8,0" },
    h(Text, { variant: "caption", grow: true, valign: "center", maxLines: 1 }, t("removed", { title: removed.bookmark.title })),
    h(Button, { label: t("undo"), onClick: putBack })) : null;
  if (bookmarks.length === 0) return h("stack", { width: WIDTH }, undo, h(Text, { key: "empty", wrap: true }, t("empty")));
  const track = Ampify.player.state().track;
  const catalogId = playingCatalogId(track);
  const search = (value) => {
    setWords(String(value || ""));
    setStart(0);
  };
  return h("stack", { width: WIDTH, gap: 2 },
    bookmarks.length > SEARCH_FROM ? h("stack", { key: "search", padding: "0,0,8,0" }, h(TextField, { placeholder: t("search"), value: words, onChange: search })) : null,
    undo,
    found.length === 0 ? h(Text, { key: "none" }, t("noMatch")) : null,
    ...shown.map(({ bookmark, index }, order) => h(Line, {
      key: bookmark.added + ":" + bookmark.title, bookmark, index, order, openable: canOpen(bookmark, track, catalogId) })),
    found.length <= PAGE_SIZE ? null : h("row", { gap: 8, padding: "10,0,0,0" },
      h(Button, { label: t("newer"), disabled: first === 0, onClick: () => setStart(Math.max(0, first - PAGE_SIZE)) }),
      h(Text, { variant: "caption", grow: true, align: "center", valign: "center" },
        t("page", { from: first + 1, to: first + shown.length, count: found.length })),
      h(Button, { label: t("older"), disabled: first + PAGE_SIZE >= found.length, onClick: () => setStart(first + PAGE_SIZE) })));
}

Ampify.player.on("trackchange", () => {
  onSongStarted();
  watchers.forEach((watcher) => watcher());
});

// The list opens on a click, never on its own: a panel would show at every start. The sidebar hides Apple Music's main
// menu while it is folded, so the list has an entry of its own there.
const openList = () => Ampify.ReactDOM.render(h(Panel), "popup:bookmarks");
Ampify.ui.menu.addItem("app", { label: t("list"), icon: "", onClick: openList });
if (Ampify.config.get("sidebar", true)) {
  Ampify.ui.sidebar.addItem({ label: t("list"), icon: svg("M7 3h10a2 2 0 0 1 2 2v15.5a.75.75 0 0 1-1.2.6L12 16.75 6.2 21.1a.75.75 0 0 1-1.2-.6V5a2 2 0 0 1 2-2z"), onClick: openList });
}
