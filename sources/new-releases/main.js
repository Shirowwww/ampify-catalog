// New releases from the artists you listen to, like Spicetify's New Releases. It counts the artist of each song you
// play and keeps the 50 you hear most. Once a day, and when the page opens with data older than 12 hours, it asks
// Apple's public iTunes API for their recent albums (no account, no server of Ampify) and lists the ones released in
// the last 30, 60 or 90 days on the page "/new-releases", the one by the artist you play the most in large. What came
// out since your last visit is marked, and what is announced has its own shelf. Clicking a release opens its Apple Music
// page.
//
// An app has no settings in the Ampify card, so the period and "include singles" are on the page; they live in storage.
const { h, useState, useEffect } = Ampify.React;
const { Button, Card, Tabs, Toggle, Text } = Ampify.components;

Ampify.i18n.define({
  en: {
    fresh: "New", soon: "Coming soon",
    open: "Open in Apple Music", week: "This week", earlier: "Earlier",
    title: "New releases", days: "Last {days} days", singles: "Include singles", checking: "Checking…",
    empty: "No artist yet. Listen to some music: the artists you play are checked for new releases.",
    none: "Nothing new from your artists in the last {days} days.", single: "Single", ep: "EP", album: "Album",
    checked: "Checked {hours} h ago", checkedNow: "Checked just now", failed: "Apple's catalog did not answer. Try again later.",
  },
  fr: {
    fresh: "Nouveau", soon: "À venir",
    open: "Ouvrir dans Apple Music", week: "Cette semaine", earlier: "Plus tôt",
    title: "Nouvelles sorties", days: "{days} derniers jours", singles: "Inclure les singles", checking: "Recherche…",
    empty: "Aucun artiste pour l'instant. Écoutez de la musique : les artistes que vous jouez sont vérifiés.",
    none: "Rien de nouveau de vos artistes ces {days} derniers jours.", single: "Single", ep: "EP", album: "Album",
    checked: "Vérifié il y a {hours} h", checkedNow: "Vérifié à l'instant", failed: "Le catalogue d'Apple n'a pas répondu. Réessayez plus tard.",
  },
  de: {
    fresh: "Neu", soon: "Demnächst",
    open: "In Apple Music öffnen", week: "Diese Woche", earlier: "Früher",
    title: "Neuerscheinungen", days: "Letzte {days} Tage", singles: "Singles einbeziehen", checking: "Suche…",
    empty: "Noch kein Künstler. Hören Sie etwas Musik: Die Künstler, die Sie spielen, werden auf Neuerscheinungen geprüft.",
    none: "Nichts Neues von Ihren Künstlern in den letzten {days} Tagen.", single: "Single", ep: "EP", album: "Album",
    checked: "Vor {hours} Std. geprüft", checkedNow: "Gerade geprüft", failed: "Der Apple-Katalog hat nicht geantwortet. Später erneut versuchen.",
  },
  es: {
    fresh: "Nuevo", soon: "Próximamente",
    open: "Abrir en Apple Music", week: "Esta semana", earlier: "Antes",
    title: "Nuevos lanzamientos", days: "Últimos {days} días", singles: "Incluir sencillos", checking: "Buscando…",
    empty: "Aún no hay artistas. Escucha música: se buscan novedades de los artistas que reproduces.",
    none: "Nada nuevo de tus artistas en los últimos {days} días.", single: "Sencillo", ep: "EP", album: "Álbum",
    checked: "Revisado hace {hours} h", checkedNow: "Revisado ahora mismo", failed: "El catálogo de Apple no respondió. Inténtalo más tarde.",
  },
  pt: {
    fresh: "Novo", soon: "Em breve",
    open: "Abrir no Apple Music", week: "Esta semana", earlier: "Antes",
    title: "Lançamentos", days: "Últimos {days} dias", singles: "Incluir singles", checking: "Procurando…",
    empty: "Ainda não há artistas. Ouça música: os artistas que você toca são verificados em busca de lançamentos.",
    none: "Nada novo dos seus artistas nos últimos {days} dias.", single: "Single", ep: "EP", album: "Álbum",
    checked: "Verificado há {hours} h", checkedNow: "Verificado agora", failed: "O catálogo da Apple não respondeu. Tente de novo mais tarde.",
  },
  ru: {
    fresh: "Новое", soon: "Скоро",
    open: "Открыть в Apple Music", week: "На этой неделе", earlier: "Раньше",
    title: "Новые релизы", days: "Последние {days} дн.", singles: "Включать синглы", checking: "Проверка…",
    empty: "Пока нет исполнителей. Послушайте музыку: новинки проверяются у тех, кого вы слушаете.",
    none: "У ваших исполнителей ничего нового за последние {days} дн.", single: "Сингл", ep: "EP", album: "Альбом",
    checked: "Проверено {hours} ч назад", checkedNow: "Проверено только что", failed: "Каталог Apple не ответил. Попробуйте позже.",
  },
  ja: {
    fresh: "新着", soon: "近日配信",
    open: "Apple Musicで開く", week: "今週", earlier: "それ以前",
    title: "新作リリース", days: "過去 {days} 日", singles: "シングルを含める", checking: "確認中…",
    empty: "まだアーティストがいません。音楽を聴くと、再生したアーティストの新作を確認します。",
    none: "過去 {days} 日間、あなたのアーティストの新作はありません。", single: "シングル", ep: "EP", album: "アルバム",
    checked: "{hours} 時間前に確認", checkedNow: "たった今確認", failed: "Apple のカタログから応答がありません。後でもう一度お試しください。",
  },
  zh: {
    fresh: "新", soon: "即将发行",
    open: "在 Apple Music 中打开", week: "本周", earlier: "更早",
    title: "新发行", days: "最近 {days} 天", singles: "包含单曲", checking: "检查中…",
    empty: "还没有艺术家。先听些音乐：我们会检查你常听艺术家的新发行。",
    none: "最近 {days} 天你的艺术家没有新发行。", single: "单曲", ep: "EP", album: "专辑",
    checked: "{hours} 小时前检查", checkedNow: "刚刚检查", failed: "Apple 目录没有响应，请稍后再试。",
  },
  it: {
    fresh: "Nuovo", soon: "In arrivo",
    open: "Apri in Apple Music", week: "Questa settimana", earlier: "Prima",
    title: "Nuove uscite", days: "Ultimi {days} giorni", singles: "Includi i singoli", checking: "Controllo in corso…",
    empty: "Ancora nessun artista. Ascolta un po' di musica: gli artisti che ascolti vengono controllati per le nuove uscite.",
    none: "Nessuna novità dai tuoi artisti negli ultimi {days} giorni.", single: "Singolo", ep: "EP", album: "Album",
    checked: "Controllato {hours} h fa", checkedNow: "Controllato proprio ora", failed: "Il catalogo di Apple non ha risposto. Riprova più tardi.",
  },
  ko: {
    fresh: "신규", soon: "발매 예정",
    open: "Apple Music에서 열기", week: "이번 주", earlier: "이전",
    title: "신규 발매", days: "최근 {days}일", singles: "싱글 포함", checking: "확인 중…",
    empty: "아직 아티스트가 없습니다. 음악을 들어 보세요. 재생한 아티스트의 신규 발매를 확인합니다.",
    none: "최근 {days}일 동안 내 아티스트의 새 발매가 없습니다.", single: "싱글", ep: "EP", album: "앨범",
    checked: "{hours}시간 전에 확인함", checkedNow: "방금 확인함", failed: "Apple 카탈로그가 응답하지 않았습니다. 나중에 다시 시도하세요.",
  },
});
const t = (key, values) => Ampify.i18n.t(key, values);

const ITUNES = "https://itunes.apple.com/";
const APPLE_MUSIC = "https://music.apple.com/";
const STOREFRONTS = { fr: "fr", de: "de", es: "es", pt: "br", ru: "ru", ja: "jp", zh: "cn", it: "it", ko: "kr" };  // English: the US store
const MAX_ARTISTS = 50;
const PERIODS = [30, 60, 90];
const DEFAULT_DAYS = 60;
const WORKERS = 3;  // requests in flight; Ampify allows 4 per element
const PAUSE_MS = 200;
const DAY_MS = 86400000;
const HOUR_MS = 3600000;
const REFRESH_EVERY_MS = DAY_MS;
const STALE_ON_OPEN_MS = 12 * HOUR_MS;
const RETRY_UNKNOWN_MS = 7 * DAY_MS;  // an artist the catalog did not find is searched again after a week
const MAX_NAME = 200;  // the interface refuses a text over 500 characters, and a tooltip holds a name and its artist
const MAX_SOON = 6;
const MAX_SHOWN = 43;  // the interface holds 300 nodes at most, and a release takes six
const COVER_SIZE = "300x300bb";
const LARGE_COVER_SIZE = "600x600bb";
const EP_MAX_TRACKS = 6;
const SINGLE_MAX_TRACKS = 3;
const CREDIT_SEPARATOR = /\s+(?:&|x|feat\.?|ft\.?)\s+|\s*,\s*/i;

// Storage: artists[key] = { name, plays, last }; ids[key] = { id, at } (id 0: not found); releases = every album of
// the last 90 days seen so far, `found` when it was first; checkedAt = when the last check that most artists answered was
// made; visits = { last, before }, when the page was last open and the time before.
let artists = Ampify.storage.get("artists", {});
let ids = Ampify.storage.get("ids", {});
const cut = (text) => Array.from(String(text || "")).slice(0, MAX_NAME).join("");
let releases = Ampify.storage.get("releases", []).map((release) => ({ ...release, name: cut(release.name), artist: cut(release.artist) }));
let checkedAt = Ampify.storage.get("checkedAt", 0);
let visits = Ampify.storage.get("visits", { last: 0, before: 0 });
let prefs = { days: DEFAULT_DAYS, singles: true, ...Ampify.storage.get("prefs", {}) };
let refreshing = false;
let failed = false;
const watchers = new Set();
const changed = () => watchers.forEach((watcher) => watcher());
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Lower case, without accents or punctuation, for comparing names. Letters of every script are kept.
function plain(text) {
  return String(text || "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

// --- The artists you listen to -----------------------------------------------------------------------------------

// Always rising, so two plays in the same millisecond still have an order.
let lastStamp = 0;
const stamp = () => (lastStamp = Math.max(Date.now(), lastStamp + 1));

function count(track) {
  const name = String((track && track.artist) || "").trim();
  const key = plain(name);
  if (!key) return;
  const known = artists[key] || { name, plays: 0, last: 0 };
  const next = { ...artists, [key]: { name: known.name, plays: known.plays + 1, last: stamp() } };
  // Keep the most listened; among equals, the most recent.
  const kept = Object.entries(next)
    .sort(([, a], [, b]) => b.plays - a.plays || b.last - a.last)
    .slice(0, MAX_ARTISTS);
  artists = Object.fromEntries(kept);
  Ampify.storage.set("artists", artists);
}

// --- Asking Apple's catalog --------------------------------------------------------------------------------------

const storefront = () => Ampify.storefront || STOREFRONTS[Ampify.i18n.language] || "us";

let unreached = 0;  // requests of this check that no server answered: the network is down

// The parsed answer, null when the request failed.
async function getJson(url) {
  try {
    const answer = await Ampify.http.get(url);
    if (!answer.status) unreached += 1;
    return answer.status === 200 ? JSON.parse(answer.text) : null;
  } catch (error) {
    unreached += 1;
    Ampify.log("request failed: " + error);
    return null;
  }
}

// The catalog id of the artist; 0 when the catalog has no artist of that name, null when it could not be asked.
async function artistId(key, name) {
  const cached = ids[key];
  if (cached && (cached.id || Date.now() - cached.at < RETRY_UNKNOWN_MS)) return cached.id;
  const found = await getJson(ITUNES + "search?term=" + encodeURIComponent(name) + "&entity=musicArtist&limit=1&country=" + storefront());
  if (!found) return null;
  // The search is loose: only an artist of the same name counts, or the page would list a stranger's albums.
  const match = (found.results || [])[0];
  const id = match && plain(match.artistName) === key ? Number(match.artistId) || 0 : 0;
  ids = { ...ids, [key]: { id, at: Date.now() } };
  Ampify.storage.set("ids", ids);
  return id;
}

// "Single", "EP" or "Album": Apple names them "Title - Single" and "Title - EP"; the track count covers the rest.
function kindOf(album) {
  const name = String(album.collectionName || "");
  const tracks = Number(album.trackCount) || 0;
  // Apple's own word first: a three-track "X - EP" stays an EP.
  if (/ - single$/i.test(name)) return "single";
  if (/ - ep$/i.test(name)) return "ep";
  if (tracks > 0 && tracks <= SINGLE_MAX_TRACKS) return "single";
  if (tracks > 0 && tracks <= EP_MAX_TRACKS) return "ep";
  return "album";
}

function releaseOf(album) {
  const when = Date.parse(album.releaseDate);
  const cover = String(album.artworkUrl100 || "").replace(/\d+x\d+bb(?=\.\w+$)/, COVER_SIZE);
  if (!album.collectionId || Number.isNaN(when)) return null;
  return {
    id: album.collectionId,
    name: cut(String(album.collectionName || "").replace(/ - (single|ep)$/i, "")),
    artist: cut(album.artistName),
    date: album.releaseDate,
    kind: kindOf(album),
    cover: cover.startsWith("https://") ? cover : "",
    // The link carries a tracking parameter (uo=4) that the page does not need.
    url: String(album.collectionViewUrl || "").replace(/([?&])uo=\d+&?/, "$1").replace(/[?&]$/, ""),
  };
}

// The recent albums of one artist, null when the catalog could not be asked.
async function albumsOf(key, name) {
  const id = await artistId(key, name);
  if (id === 0) return albumsOfEach(name);
  if (!id) return null;
  await wait(PAUSE_MS);
  const found = await getJson(ITUNES + "lookup?id=" + id + "&entity=album&sort=recent&limit=10&country=" + storefront());
  if (!found) return null;
  return (found.results || []).filter((item) => item.wrapperType === "collection").map(releaseOf).filter(Boolean);
}

// A shared credit ("Ninho & Freeze Corleone") is no artist of the catalog, but each name in it is. A name of one
// artist that the catalog lacks gives nothing.
async function albumsOfEach(credit) {
  const names = credit.split(CREDIT_SEPARATOR).map((part) => part.trim()).filter(Boolean);
  if (names.length < 2) return [];
  const albums = [];
  for (const name of names) {
    await wait(PAUSE_MS);
    const found = await albumsOf(plain(name), name);
    if (!found) return null;
    albums.push(...found);
  }
  return albums;
}

async function refresh() {
  const queue = Object.entries(artists);
  if (refreshing || queue.length === 0) return;
  refreshing = true;
  failed = false;
  changed();
  const fresh = [];
  let answered = 0;
  let missed = 0;
  unreached = 0;
  const worker = async () => {
    while (queue.length > 0) {
      const [key, artist] = queue.shift();
      const albums = await albumsOf(key, artist.name);
      if (albums) {
        answered += 1;
        fresh.push(...albums);
      } else {
        missed += 1;
      }
      await wait(PAUSE_MS);
    }
  };
  try {
    await Promise.all(Array.from({ length: WORKERS }, worker));
  } catch (error) {
    Ampify.log("check failed: " + error);
  }
  // A check where the network gave up halfway is made again, at the next hour or when the page opens. One artist
  // the catalog never answers for does not make every check fail, and neither does Apple refusing part of many
  // requests: the same ones an hour later would be refused as well.
  const complete = answered > missed || (answered > 0 && unreached === 0);
  failed = !complete;
  if (answered > 0) {
    const oldest = Date.now() - Math.max(...PERIODS) * DAY_MS;
    const known = new Map(releases.map((release) => [release.id, release.found]));
    const seen = fresh.map((release) => ({ ...release, found: known.has(release.id) ? known.get(release.id) : Date.now() }));
    const byId = new Map([...releases, ...seen].map((release) => [release.id, release]));
    releases = [...byId.values()].filter((release) => Date.parse(release.date) >= oldest);
    Ampify.storage.set("releases", releases);
    if (complete) {
      checkedAt = Date.now();
      Ampify.storage.set("checkedAt", checkedAt);
    }
    Ampify.log("checked " + answered + " artists (" + missed + " without answer), " + releases.length + " releases");
  }
  refreshing = false;
  changed();
}

// --- The page ----------------------------------------------------------------------------------------------------

// "2026-12-25T08:00:00Z" as that day here too: as a time, it is the day before in America.
function dayOf(iso) {
  const [year, month, day] = String(iso).slice(0, 10).split("-").map(Number);
  return Ampify.i18n.date(new Date(year, month - 1, day));
}

// The releases dated from one time to another, newest first. Apple lists the explicit and the clean version of an album
// under two ids, often a day apart: one is enough.
function between(from, to) {
  const listed = new Set();
  const once = (release) => {
    const name = plain(release.name) + "\n" + plain(release.artist);
    return !listed.has(name) && listed.add(name);
  };
  return releases
    .filter((release) => {
      const when = Date.parse(release.date);
      return when >= from && when <= to && (prefs.singles || release.kind !== "single");
    })
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .filter(once);
}

const out = () => Date.now() + DAY_MS;  // a release dated tomorrow is out somewhere already
const upcoming = () => between(out(), Infinity).reverse().slice(0, MAX_SOON);
const visible = () => between(Date.now() - prefs.days * DAY_MS, out()).slice(0, MAX_SHOWN - MAX_SOON);

// Leaving the page for a moment is the same visit: what was new stays marked.
function visit() {
  const now = Date.now();
  visits = { last: now, before: now - visits.last > HOUR_MS ? visits.last : visits.before };
  Ampify.storage.set("visits", visits);
}

// Out, or first seen here, since the last visit. An artist you just began to play does not make old albums new.
function isNew(release) {
  const when = Date.parse(release.date);
  return visits.before > 0 && Date.now() - when < FEATURED_MS && Math.max(when, release.found || 0) > visits.before;
}
const about = (release) => (isNew(release) ? t("fresh") + " · " : "") + t(release.kind) + " · " + dayOf(release.date);

function open(release) {
  if (release.url.startsWith(APPLE_MUSIC)) Ampify.http.open(release.url);
}

const FAINT = "#2B808080";  // over a light page as over a dark one
const CLEAR = "#00000000";
const FEATURED_MS = 14 * DAY_MS;
const WEEK_MS = 7 * DAY_MS;
const FEWEST_ON_SHELF = 3;  // a week with less makes no shelf of its own
const FEATURED_SIDE = 260;
const BRIGHTEST = 120;  // of 255, the brightest channel white text stays readable over
const BRIGHTEST_GREY = 56;  // a black and white cover: its grey is dull any lighter
const LIVELY = 0.25;
const NO_COLOR = "#2C2C30";

// The one shown in large: of the last two weeks, by the artist you play the most; else the newest.
function featuredOf(list) {
  const plays = (release) => (artists[plain(release.artist)] || { plays: 0 }).plays;
  const recent = list.filter((release) => Date.now() - Date.parse(release.date) < FEATURED_MS);
  return recent.reduce((best, release) => (plays(release) > plays(best) ? release : best), list[0]);
}

// The liveliest colour of a cover, made dark enough for white text.
async function coverColor(cover) {
  const { VIBRANT } = await Ampify.color.fromArtwork(cover);
  const values = [1, 3, 5].map((at) => parseInt(VIBRANT.slice(at, at + 2), 16));
  const highest = Math.max(1, ...values);
  const lively = (highest - Math.min(...values)) / highest > LIVELY;
  const scale = Math.min(1, (lively ? BRIGHTEST : BRIGHTEST_GREY) / highest);
  return "#" + values.map((value) => Math.round(value * scale).toString(16).padStart(2, "0")).join("").toUpperCase();
}

function Featured({ release }) {
  const [color, setColor] = useState(NO_COLOR);
  useEffect(() => {
    let wanted = true;
    setColor(NO_COLOR);
    if (release.cover) {
      coverColor(release.cover).then((found) => wanted && setColor(found), (error) => Ampify.log("no colour: " + (error && error.message)));
    }
    return () => (wanted = false);
  }, [release.id]);
  const look = { width: FEATURED_SIDE, height: FEATURED_SIDE, cornerRadius: 8 };
  return h("row", { gap: 28, padding: 16, cornerRadius: 14, background: color, enter: "rise 400ms" },
    release.cover ? h("image", { src: release.cover.replace(COVER_SIZE, LARGE_COVER_SIZE), label: release.name, fit: "cover", onClick: () => open(release), ...look })
      : h("stack", { background: FAINT, ...look }),
    h("stack", { grow: true, gap: 6, valign: "center" },
      h(Text, { size: 32, weight: 700, color: "#FFFFFF", maxLines: 2 }, release.name),
      h(Text, { size: 18, weight: 600, color: "#E6FFFFFF", maxLines: 1 }, release.artist),
      h(Text, { size: 14, color: "#CCFFFFFF", maxLines: 1 }, about(release)),
      h("row", { padding: "12,0,0,0" }, h(Button, { label: t("open"), variant: "primary", onClick: () => open(release) }), h("stack", { grow: true }))));
}

// The line under a cover has room for one word before the date: "New" stands in for the kind, which the tooltip keeps.
const brief = (release) => (isNew(release) ? t("fresh") : t(release.kind)) + " · " + dayOf(release.date);

function Release({ release, order }) {
  return h(Card, { padding: 0, background: CLEAR, onClick: () => open(release), tooltip: [release.name, release.artist, about(release)].join("\n"), enter: `rise 350ms ${Math.min(order, 12) * 30}ms` },
    h("stack", { gap: 2 },
      release.cover ? h("image", { src: release.cover, label: "", ratio: 1, cornerRadius: 8, fit: "cover" }) : h("stack", { background: FAINT, ratio: 1, cornerRadius: 8 }),
      h(Text, { size: 14, weight: 600, maxLines: 1 }, release.name),
      h(Text, { variant: "caption", maxLines: 1 }, release.artist),
      h(Text, { variant: "caption", maxLines: 1, ...(isNew(release) ? { color: "accent", weight: 600 } : {}) }, brief(release))));
}

// Announced, not out yet: a line each, the next one first.
function Soon({ list }) {
  if (list.length === 0) return null;
  const look = { width: 56, height: 56, cornerRadius: 6 };
  return h("stack", { gap: 12 },
    h(Text, { size: 18, weight: 600 }, t("soon")),
    h("grid", { columns: 3, minColumn: 280, gap: 10 }, ...list.map((release) => h(Card, { key: String(release.id), padding: 8, onClick: () => open(release), tooltip: t("open") },
      h("row", { gap: 12 },
        release.cover ? h("image", { src: release.cover, label: "", fit: "cover", ...look }) : h("stack", { background: FAINT, ...look }),
        h("stack", { grow: true, gap: 0, valign: "center" },
          h(Text, { size: 14, weight: 600, maxLines: 1 }, release.name),
          h(Text, { variant: "caption", maxLines: 1 }, release.artist + " · " + dayOf(release.date))))))));
}

function Shelf({ title, list }) {
  if (list.length === 0) return null;
  return h("stack", { gap: 12 },
    title ? h(Text, { size: 18, weight: 600 }, title) : null,
    h("grid", { columns: 8, minColumn: 160, gap: 18 }, ...list.map((release, order) => h(Release, { key: String(release.id), release, order }))));
}

function Releases({ list }) {
  const featured = featuredOf(list);
  const others = list.filter((release) => release !== featured);
  const week = others.filter((release) => Date.now() - Date.parse(release.date) < WEEK_MS);
  const shelves = week.length < FEWEST_ON_SHELF ? [h(Shelf, { key: "all", list: others })]
    : [h(Shelf, { key: "week", title: t("week"), list: week }), h(Shelf, { key: "earlier", title: t("earlier"), list: others.slice(week.length) })];
  return h("stack", { gap: 28 }, h(Featured, { release: featured }), ...shelves);
}

function setPrefs(change) {
  prefs = { ...prefs, ...change };
  Ampify.storage.set("prefs", prefs);
  changed();
}

function status() {
  if (refreshing) return t("checking");
  if (failed) return t("failed");
  if (!checkedAt) return "";
  const hours = Math.floor((Date.now() - checkedAt) / HOUR_MS);
  return hours < 1 ? t("checkedNow") : t("checked", { hours });
}

function ReleasesPage() {
  const [, setStamp] = useState(0);
  useEffect(() => {
    const watcher = () => setStamp((n) => n + 1);
    watchers.add(watcher);
    visit();
    if (Date.now() - checkedAt > STALE_ON_OPEN_MS) refresh();
    return () => watchers.delete(watcher);
  }, []);

  const list = visible();
  const soon = upcoming();
  const line = status();
  const note = Object.keys(artists).length === 0 ? t("empty") : list.length === 0 && !refreshing ? t("none", { days: prefs.days }) : "";
  return h("stack", { gap: 24, padding: "0,8,32,0" },
    h("row", { gap: 16 },
      h("stack", { grow: true }, h(Tabs, {
        value: String(prefs.days),
        options: PERIODS.map((days) => ({ value: String(days), label: t("days", { days }) })),
        onChange: (value) => setPrefs({ days: Number(value) || DEFAULT_DAYS }),
      })),
      line ? h(Text, { variant: "caption", valign: "center" }, line) : null,
      h(Text, { size: 14, valign: "center", wrap: false }, t("singles")),
      h(Toggle, { tooltip: t("singles"), value: prefs.singles, onChange: (checked) => setPrefs({ singles: Boolean(checked) }) })),
    note ? h(Text, { size: 15, wrap: true }, note) : list.length > 0 ? h(Releases, { list }) : null,
    h(Soon, { list: soon }));
}

Ampify.player.on("trackchange", () => {
  count(Ampify.player.state().track);
  changed();
});

const timer = setInterval(() => {
  if (Date.now() - checkedAt >= REFRESH_EVERY_MS) refresh();
}, HOUR_MS);
Ampify.onStop(() => clearInterval(timer));
if (Date.now() - checkedAt >= REFRESH_EVERY_MS) refresh();

globalThis.render = () => h(ReleasesPage);
const ICON = '<svg viewBox="0 0 24 24"><path d="M12 2l2.9 6.9 7.1.6-5.4 4.7 1.7 7.3L12 17.8l-6.3 3.7 1.7-7.3L2 9.5l7.1-.6z"/></svg>';
Ampify.ui.sidebar.addItem({ label: t("title"), icon: ICON, onClick: () => Ampify.ui.navigate("/new-releases") });
