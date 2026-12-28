// Shows the current track in your Discord status (Rich Presence), as "Listening to": title, artist, album, cover,
// a progress bar, clickable lines and up to two buttons (one of them your own), all chosen in the Ampify card.
//
// Nothing to set up: switching it on in the Ampify card also turns on Ampify's Discord service, and the status goes
// through Ampify's Discord application, named "Apple Music" so that Discord writes "Listening to Apple Music".
// Another application can be used (its name and images show in the status):
//   ampify config extensions.discord-presence.clientId <id from https://discord.com/developers/applications>
// It needs two Rich Presence art assets: "ampify" (shown when a song has no cover) and "paused" (the small badge
// while paused), 512 x 512 pixels at least.
//
// No server of Ampify is involved. The cover and the links come from Apple Music's catalog, asked once per track, as
// Music Presence does: through the API of Apple Music's web player, with the public token that its page carries
// (read again every few weeks), since Apple's public iTunes Search API leaves out explicit songs. Without that token,
// the iTunes search; a song Apple's search misses is looked up on Deezer's public API: its cover, and a song.link
// page for the other platforms. A track none knows (a file of your own) has its cover read from Windows and, if
// "Share covers the catalog does not know" is on, sent to a free host that deletes it later (envs.sh, 70 days; else
// x0.at, about 100 days for a cover; else litterbox.catbox.moe, 3 days): Discord only shows an image that is on the web.
// With "Animated covers" on, an album's motion artwork (a video on Apple's host) is made a WebP on the PC
// (Ampify.http.webpFromVideo, a GIF on an Ampify that lacks it) and goes to the same hosts, once per album, or to
// pomf.lain.la, which keeps it for good.

// The Discord application: its id is public, Discord only uses it to name the status and find its images.
const DEFAULT_CLIENT_ID = "1566762712413904957";
const LOGO_IMAGE = "ampify";
const PAUSED_IMAGE = "paused";
// Apple Music's icon, from its page in the App Store: "ampify" above is Ampify's own.
const APPLE_MUSIC_IMAGE = "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/ef/cf/1e/" +
  "efcf1ef2-c20a-0363-c9eb-4f1de6bad7ec/musicValkyrie-0-0-1x_U007epad-0-1-0-85-220.png/256x256bb.jpg";
const SEARCH = "https://itunes.apple.com/search";
const DEEZER_SEARCH = "https://api.deezer.com/search";
// A light page of Apple Music's web player (about 340 KB), which names its script; the script holds the token.
const WEB_PLAYER = "https://music.apple.com";
const WEB_PLAYER_PAGE = WEB_PLAYER + "/us/search";
const CATALOG = "https://amp-api.music.apple.com/v1/catalog/";
const COVER_SIZE = "600x600bb";
const HOUR_MS = 3600 * 1000;
const DAY_MS = 24 * HOUR_MS;
const RETRY_MS = 10 * 60 * 1000;  // after a failed search or upload
const TOKEN_KEPT_MS = 7 * DAY_MS;  // the web player's token lasts a few months: read again weekly, or when refused
const MAX_LINK = 512;  // bytes of a button link, for Discord
// Free hosts for a cover, tried in turn. keepsMs: a little less than the host keeps it, so it is sent again in time.
// domain: the link must be on it or on one of its subdomains (litterbox.catbox.moe gives links on litter.catbox.moe).
// envs.sh comes first: it takes 10 MB, where x0.at refuses most animated covers (over 1 MB, seen 12/2026).
// checked: its links are asked for before Discord gets them (the manifest declares the host they are on).
const HOSTS = [
  {
    url: "https://envs.sh/",
    fields: (file) => ({ file, secret: "", expires: "1680" }),  // a link nobody can guess, for 70 days (in hours)
    link: (text) => text.trim(),
    domain: "envs.sh",
    keepsMs: 60 * DAY_MS,
    checked: true,
  },
  {
    url: "https://pomf.lain.la/upload.php",
    fields: (file) => ({ "files[]": file }),
    link: (text) => JSON.parse(text).files[0].url,
    domain: "pomf2.lain.la",
    keepsMs: 60 * DAY_MS,
    checked: true,
    keepsForGood: true,  // for Apple's own artwork, never for the covers of your files
  },
  {
    url: "https://x0.at/",
    fields: (file) => ({ file, id_length: "16" }),
    link: (text) => text.trim(),
    domain: "x0.at",
    maxBytes: 1024 * 1024,
    keepsMs: 60 * DAY_MS,
    checked: true,
  },
  {
    url: "https://litterbox.catbox.moe/resources/internals/api.php",
    fields: (file) => ({ reqtype: "fileupload", time: "72h", fileToUpload: file }),
    link: (text) => text.trim(),
    domain: "catbox.moe",
    keepsMs: 24 * HOUR_MS,  // asked to keep it 72 hours, it dropped some before 56
  },
];
// Animated covers: the album's motion artwork, a video Discord cannot show, made an image by Ampify on this PC and put
// on the same free hosts. As a WebP, the whole loop at the video's own pace is 0.6 to 2.5 MB.
const MOTION_HOST = "mvod.itunes.apple.com";
// A busy video makes a heavy image, past what Ampify makes (3 MB, seen with Currents): lighter ones are tried in turn.
// Discord asks for 160 pixels: the size goes before the quality, whose loss leaves blocks behind in still areas.
const WEBPS = [
  { side: 200, quality: 85 }, { side: 160, quality: 80 }, { side: 160, quality: 65 },
  { side: 120, quality: 60, fps: 15, seconds: 30 },
];
// For an Ampify up to 1.9.7: 200 pixels, 15 frames a second (at 10 the motion stuttered), about 1.5 MB for 20 seconds.
const GIFS = [
  { side: 200, fps: 15, seconds: 20 }, { side: 200, fps: 10, seconds: 20 }, { side: 160, fps: 8, seconds: 20 },
  { side: 120, fps: 6, seconds: 12 },
];
const MAKES_WEBP = typeof Ampify.http.webpFromVideo === "function";
const LOOPS = MAKES_WEBP ? WEBPS : GIFS;
const MAX_ANIMATIONS = 100;  // albums whose animated cover is kept in storage
const SETTLE_MS = 2000;  // Windows takes a moment to show the new track's cover
const CHECK_MS = HOUR_MS;  // how long a link that answered is trusted
const COVER_WAIT_MS = 3000;  // how long a new track waits for its cover before it shows with the logo
const MAX_REMEMBERED = 200;  // tracks whose lookup is kept in storage
// The Apple store of each language (English: the US one), for an Ampify older than 1.9.8.
const STOREFRONTS = { fr: "fr", de: "de", es: "es", pt: "br", ru: "ru", ja: "jp", zh: "cn", it: "it", ko: "kr" };
const storefront = () => Ampify.storefront || STOREFRONTS[Ampify.i18n.language] || "us";

Ampify.i18n.define({
  en: { paused: "Paused", unknown: "Unknown title", listen: "Listen on Apple Music", youtube: "Find on YouTube Music",
        spotify: "Find on Spotify", platforms: "Other platforms" },
  fr: { paused: "En pause", unknown: "Titre inconnu", listen: "Écouter sur Apple Music",
        youtube: "Trouver sur YouTube Music", spotify: "Trouver sur Spotify", platforms: "Autres plateformes" },
  de: { paused: "Pausiert", unknown: "Unbekannter Titel", listen: "Auf Apple Music anhören",
        youtube: "Auf YouTube Music finden", spotify: "Auf Spotify finden", platforms: "Andere Plattformen" },
  es: { paused: "En pausa", unknown: "Título desconocido", listen: "Escuchar en Apple Music",
        youtube: "Buscar en YouTube Music", spotify: "Buscar en Spotify", platforms: "Otras plataformas" },
  pt: { paused: "Pausado", unknown: "Título desconhecido", listen: "Ouvir no Apple Music",
        youtube: "Encontrar no YouTube Music", spotify: "Encontrar no Spotify", platforms: "Outras plataformas" },
  ru: { paused: "На паузе", unknown: "Неизвестное название", listen: "Слушать в Apple Music",
        youtube: "Найти в YouTube Music", spotify: "Найти в Spotify", platforms: "Другие платформы" },
  ja: { paused: "一時停止中", unknown: "不明なタイトル", listen: "Apple Music で聴く",
        youtube: "YouTube Music で探す", spotify: "Spotify で探す", platforms: "ほかのサービス" },
  zh: { paused: "已暂停", unknown: "未知标题", listen: "在 Apple Music 上收听",
        youtube: "在 YouTube Music 上查找", spotify: "在 Spotify 上查找", platforms: "其他平台" },
  it: { paused: "In pausa", unknown: "Titolo sconosciuto", listen: "Ascolta su Apple Music",
        youtube: "Trova su YouTube Music", spotify: "Trova su Spotify", platforms: "Altre piattaforme" },
  ko: { paused: "일시정지됨", unknown: "알 수 없는 제목", listen: "Apple Music에서 듣기",
        youtube: "YouTube Music에서 찾기", spotify: "Spotify에서 찾기", platforms: "다른 플랫폼" },
});
const t = (key) => Ampify.i18n.t(key);

const setting = (key, fallback) => Ampify.config.get(key, fallback);
const clientId = String(setting("clientId", "") || DEFAULT_CLIENT_ID).trim();
const options = {
  statusLine: setting("status-line", "Artist"),
  showPaused: setting("show-paused", false),
  showAlbum: setting("show-album", true),
  showProgress: setting("show-progress", true),
  showCover: setting("show-cover", true),
  showLogo: setting("show-logo", false),
  // An Ampify older than 1.0 cannot make GIFs: the setting does nothing there.
  animatedCovers: setting("animated-covers", false) && typeof Ampify.http.gifFromVideo === "function",
  shareCovers: setting("share-covers", true),
  clickable: setting("clickable-links", true),
  // "song.link" is the name the "Other platforms" choice had before 0.3.
  buttons: [setting("button-1", "Apple Music"), setting("button-2", "Other platforms")].map((name) =>
    (name === "song.link" ? "Other platforms" : name)),
  customLabel: String(setting("custom-label", "") || "").trim(),
  customUrl: String(setting("custom-url", "") || "").trim(),
};

// --- Where a track's cover and links come from ---------------------------------------------------------------------

// "lookups" held, before 1.0, a day of "not found" for every explicit song: dropped, they are asked again.
// "lookups.1" held covers of another edition of the album: dropped, they are looked up again.
// "lookups.2" held links to the US store, and another song's cover for files of one's own: the same.
const LOOKUPS_KEY = "lookups.3";
Ampify.storage.remove("lookups.2");
Ampify.storage.remove("lookups.1");
Ampify.storage.remove("lookups");
const lookups = new Map(Object.entries(Ampify.storage.get(LOOKUPS_KEY, {})));
const asking = new Set();

// Lower case, without accents or punctuation, in any script: "Beyoncé - Halo (Live)" ~ "beyonce halo live",
// and a Japanese or Cyrillic title keeps its letters.
function plain(text) {
  return String(text || "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

// The same without "(feat. ...)", "[Remastered]" and the like: "Beyoncé - Halo (Live)" ~ "beyonce halo".
function simple(text) {
  return plain(String(text || "").replace(/\(.*?\)|\[.*?\]/g, " "));
}

// The same name, or one that goes on with more words: "halo" ~ "halo live", but "air" is not "airbourne".
function sameName(a, b) {
  const x = simple(a);
  const y = simple(b);
  return x !== "" && y !== "" && (x === y || x.startsWith(y + " ") || y.startsWith(x + " "));
}

// The result that is this track: same title and artist; the exact title first (not a remix), then the exact album, then
// one whose name goes on ("Listen Again" for "Listen"): another edition often has another cover.
// For a file of one's own, the exact title and album only: "Song (1989 World Tour)" is not the album's "Song".
function bestMatch(results, track) {
  const album = plain(track.album);
  const songs = results.filter((r) => sameName(r.trackName, track.title) && sameName(r.artistName, track.artist) &&
    (!track.own || (album && plain(r.trackName) === plain(track.title) && plain(r.collectionName) === album)));
  const score = (r) => (plain(r.trackName) === plain(track.title) ? 4 : 0) +
    (album && plain(r.collectionName) === album ? 2 : 0) + (sameName(r.collectionName, track.album) ? 1 : 0);
  return songs.sort((a, b) => score(b) - score(a))[0] || null;
}

// What is known of a track: its catalog entry, an uploaded cover, null when neither, undefined when not asked yet.
// An entry kept from before animated covers were on has no motion artwork field: asked again once, for its album's.
function known(track) {
  const found = lookups.get(track.id);
  if (found && found.keptUntil && Date.now() > found.keptUntil) return undefined;
  if (found && options.animatedCovers && found.songId && !found.keptUntil && !("motion" in found)) return undefined;
  return found;
}

function remember(id, found) {
  lookups.delete(id);
  lookups.set(id, found);
  while (lookups.size > MAX_REMEMBERED) lookups.delete(lookups.keys().next().value);
  Ampify.storage.set(LOOKUPS_KEY, Object.fromEntries(lookups));
}

// The words to search: slashes and brackets make the searches miss, "A / B (Live)" is looked up as "A B Live".
function searchWords(track) {
  return (track.artist + " " + track.title).replace(/[/()[\]]+/g, " ").replace(/\s+/g, " ").trim();
}

// The parsed JSON answer of a search, or undefined (logged) when it could not be read.
function answerOf(answer, source) {
  if (answer.status !== 200) {
    Ampify.log("cover: the " + source + " search answered " + answer.status);
    return undefined;
  }
  try {
    return JSON.parse(answer.text);
  } catch {
    Ampify.log("cover: the " + source + " search answered something else than JSON");
    return undefined;
  }
}

// The web player's public token, kept a week in storage: { token, fresh }, token null when it could not be read or
// when a fresh one was refused lately (an Ampify that cannot send headers yet), so that the page is not read again
// for every song.
function webToken() {
  const kept = Ampify.storage.get("webToken", null);
  if (kept && Date.now() < kept.until) return Promise.resolve({ token: kept.token || null, fresh: false });
  return Ampify.http.get(WEB_PLAYER_PAGE)
    .then((page) => {
      const script = page.status === 200 ? (/\/assets\/index[~\w-]*\.js/.exec(page.text) || [])[0] : undefined;
      return script ? Ampify.http.get(WEB_PLAYER + script) : { status: 0, text: "" };
    })
    .then((answer) => {
      const token = answer.status === 200 ? (/eyJ[\w-]+\.eyJ[\w-]+\.[\w-]+/.exec(answer.text) || [])[0] : undefined;
      if (!token) {
        Ampify.log("cover: Apple Music's web player gave no token, the iTunes search is used");
        Ampify.storage.set("webToken", { token: null, until: Date.now() + RETRY_MS });
        return { token: null, fresh: true };
      }
      Ampify.storage.set("webToken", { token, until: Date.now() + TOKEN_KEPT_MS });
      return { token, fresh: true };
    });
}

// The track in Apple Music's catalog, with its artist's page: null when the catalog does not have it, undefined when
// it could not be asked (no token, or a refused one: an old one is read again next time, a fresh one in a day).
function searchCatalog(track) {
  return webToken().then(({ token, fresh }) => {
    if (!token) return undefined;
    // Each song's album comes with its motion artwork only (about 13 KB more for the 25 songs).
    const url = CATALOG + storefront() + "/search?types=songs&limit=25&include[songs]=artists,albums" +
      "&fields[albums]=editorialVideo&extend[albums]=editorialVideo&term=" + encodeURIComponent(searchWords(track));
    const headers = { Authorization: "Bearer " + token, Origin: WEB_PLAYER };
    return Ampify.http.get(url, { headers }).then((answer) => {
      if (answer.status === 401 || answer.status === 403) {
        if (fresh) Ampify.storage.set("webToken", { token: null, until: Date.now() + DAY_MS });
        else Ampify.storage.remove("webToken");
      }
      const parsed = answerOf(answer, "Apple Music");
      if (!parsed) return undefined;
      const songs = ((parsed.results || {}).songs || {}).data || [];
      const results = songs.map((song) => {
        const about = song.attributes || {};
        const artist = (((song.relationships || {}).artists || {}).data || [])[0] || {};
        const album = (((song.relationships || {}).albums || {}).data || [])[0] || {};
        const video = (album.attributes || {}).editorialVideo || {};
        return {
          trackName: about.name, artistName: about.artistName, collectionName: about.albumName,
          cover: String((about.artwork || {}).url || "").replace("{w}x{h}", "600x600"),
          song: about.url || "", artist: (artist.attributes || {}).url || "", songId: song.id || 0,
          motion: https((video.motionDetailSquare || video.motionSquareVideo1x1 || {}).video),
        };
      });
      const match = bestMatch(results, track);
      if (!match) {
        Ampify.log("cover: not in Apple Music's catalog (" + results.length + " results)");
        return null;
      }
      return {
        cover: match.cover, song: match.song, artist: match.artist,
        album: match.song.replace(/\?i=\d+$/, ""),  // the song's page is its album's, at the song
        songId: match.songId, motion: match.motion,
      };
    });
  });
}

// The catalog entry of the track, null when the catalog does not have it, undefined when it could not be asked.
function searchApple(track) {
  const words = searchWords(track);
  const url = SEARCH + "?media=music&entity=song&limit=25&country=" + storefront() + "&term=" + encodeURIComponent(words);
  return Ampify.http.get(url).then((answer) => {
    const parsed = answerOf(answer, "catalog");
    if (!parsed) return undefined;
    const results = parsed.results || [];
    const match = bestMatch(results, track);
    if (!match) {
      Ampify.log("cover: not in the catalog (" + results.length + " results for \"" + words + "\")");
      return null;
    }
    // The links carry a tracking parameter (uo=4) that the page does not need.
    const clean = (link) => String(link || "").replace(/([?&])uo=\d+&?/, "$1").replace(/[?&]$/, "");
    return {
      cover: String(match.artworkUrl100 || "").replace(/\d+x\d+bb(?=\.\w+$)/, COVER_SIZE),
      song: clean(match.trackViewUrl),
      artist: clean(match.artistViewUrl),
      album: clean(match.collectionViewUrl).replace(/\?i=\d+$/, ""),  // a single's album link points at its song
      songId: match.trackId || 0,
      // Found while the catalog could not be asked: asked again the next day, for the catalog's motion artwork.
      keptUntil: Date.now() + DAY_MS,
    };
  });
}

// The track on Deezer: its album's cover and its id (for song.link). null when Deezer does not have it either,
// undefined when it could not be asked (Deezer answers its quota errors with a 200 and an "error" object).
function searchDeezer(track) {
  const words = searchWords(track);
  return Ampify.http.get(DEEZER_SEARCH + "?limit=25&q=" + encodeURIComponent(words)).then((answer) => {
    const parsed = answerOf(answer, "Deezer");
    if (!parsed) return undefined;
    if (parsed.error) {
      Ampify.log("cover: Deezer refused the search, " + (parsed.error.message || "no reason given"));
      return undefined;
    }
    const results = (parsed.data || []).map((song) => ({
      trackName: song.title,
      artistName: song.artist && song.artist.name,
      collectionName: song.album && song.album.title,
      cover: song.album && song.album.cover_xl,
      deezerId: song.id || 0,
    }));
    const match = bestMatch(results, track);
    if (!match || !https(match.cover)) {
      Ampify.log("cover: not on Deezer either (" + results.length + " results)");
      return null;
    }
    return { cover: match.cover, deezerId: match.deezerId };
  });
}

// Apple Music's catalog first (its links open Apple Music), the iTunes search when the catalog cannot be asked, then
// Deezer for a song Apple's searches miss.
function search(track) {
  return searchCatalog(track)
    .then((found) => (found === undefined ? searchApple(track) : found))
    .then((found) => (found === null ? searchDeezer(track) : found));
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// The cover Windows shows for the track, put on the web. null without a cover, undefined when it could not be sent.
function upload(track) {
  return wait(SETTLE_MS)
    .then(() => {
      const now = Ampify.player.state().track;
      return now && now.id === track.id ? Ampify.player.artwork() : undefined;  // the track changed meanwhile
    })
    .then((cover) => {
      if (cover === undefined) Ampify.log("cover: the track changed before its cover could be read");
      if (cover === null) Ampify.log("cover: Windows shows no cover for this track");
      if (!cover) return cover;
      const now = Ampify.player.state().track;
      if (!now || now.id !== track.id) return undefined;  // the cover read may already be the next track's
      const extension = cover.type === "image/png" ? "png" : "jpg";
      const file = { filename: "cover." + extension, type: cover.type, base64: cover.base64 };
      return sendTo(HOSTS.filter((host) => !host.keepsForGood), file);
    });
}

// True for an https link on `domain` or one of its subdomains.
function onDomain(url, domain) {
  const host = (/^https:\/\/([^/?#]+)\//.exec(url) || [])[1] || "";
  return host === domain || host.endsWith("." + domain);
}

// The links that answered, with when. A host that is down, or dropped the file early, left the status without a cover.
const answered = new Map();
const checking = new Set();

const isChecked = (url) => HOSTS.some((host) => host.checked && onDomain(url, host.domain));
const usable = (url) => (!isChecked(url) || answered.has(url) ? url : "");

// Whether a cover's link answers. Read by the script, an image over 2 MB takes all its memory: the GIF maker downloads
// it outside, refuses it as it is no video, and says so when the link did not answer.
function linkAnswers(url) {
  if (typeof Ampify.http.gifFromVideo !== "function") {
    return Ampify.http.get(url).then((answer) => answer.status === 200);
  }
  return Ampify.http.gifFromVideo(url).then(() => true, (error) => {
    if (!String(error).includes("http.gifFromVideo:")) throw error;  // refused before it was asked for
    return !/answered \d|network/.test(String(error));
  });
}

function answers(url) {
  if (!isChecked(url)) return Promise.resolve(true);
  return linkAnswers(url).then((ok) => {
    if (ok) answered.set(url, Date.now());
    else answered.delete(url);
    return ok;
  });
}

// Asks for the link of a kept cover; one that does not answer is dropped by `forget`, to be made and sent again.
function check(url, forget) {
  if (!isChecked(url) || checking.has(url) || Date.now() - (answered.get(url) || 0) < CHECK_MS) return;
  checking.add(url);
  answers(url)
    .then((ok) => {
      if (ok) return;
      Ampify.log("cover: a link no longer answers, the cover is sent again");
      forget();
    })
    .catch((error) => {  // not asked at all (too many requests at once): trusted meanwhile, asked again later
      Ampify.log("cover: a link could not be checked, " + error);
      answered.set(url, Date.now() - CHECK_MS + RETRY_MS);
    })
    .finally(() => {
      checking.delete(url);
      show(Ampify.player.state());
    });
}

const bytesOf = (file) => file.base64.length * 3 / 4;

// Sends the file to the first of the hosts, or to the next one when that one fails or would not take it.
function sendTo([host, ...others], file) {
  if (!host) {
    Ampify.log("cover: no host took the cover");
    return Promise.resolve(undefined);
  }
  if (bytesOf(file) > (host.maxBytes || Infinity)) return sendTo(others, file);
  return Ampify.http.postForm(host.url, host.fields(file)).then((answer) => {
    let url = "";
    try {
      url = answer.status === 200 ? String(host.link(answer.text) || "") : "";
    } catch {
      url = "";
    }
    if (!onDomain(url, host.domain)) {
      const reason = answer.status || answer.text || "no answer";  // without a status, the text says what failed
      Ampify.log("cover: " + host.domain + " did not take the cover (" + reason + ")");
      return sendTo(others, file);
    }
    return answers(url).then((ok) => {
      if (ok) return { cover: url, keptUntil: Date.now() + host.keepsMs };
      Ampify.log("cover: " + host.domain + " took the cover but does not show it");
      return sendTo(others, file);
    });
  });
}

function lookUp(track) {
  if (asking.has(track.id) || !track.title) return;
  asking.add(track.id);
  search(track)
    .then((found) => (found === null && options.shareCovers && options.showCover ? upload(track) : found))
    .catch((error) => {  // too many requests at once, or a host that refused
      Ampify.log("cover: lookup failed, " + error);
      return undefined;
    })
    .then((found) => {
      // Nothing found is asked again the next day (the catalog grows), a failure after a few minutes.
      if (found === undefined) remember(track.id, { keptUntil: Date.now() + RETRY_MS });
      else remember(track.id, found || { keptUntil: Date.now() + DAY_MS });
      show(Ampify.player.state());
    })
    .finally(() => asking.delete(track.id));
}

// --- Animated covers -------------------------------------------------------------------------------------------------

// The animated covers made, by motion artwork: { cover, keptUntil }, cover "" when none could be made (asked again
// after keptUntil). The songs of an album share theirs.
// "animations" held links to litterbox kept past their end, "animations.1" holds GIFs: dropped, they are made again.
const ANIMATIONS_KEY = MAKES_WEBP ? "animations.2" : "animations.1";
Ampify.storage.remove("animations");
if (MAKES_WEBP) Ampify.storage.remove("animations.1");
const animations = new Map(Object.entries(Ampify.storage.get(ANIMATIONS_KEY, {})));
const animating = new Set();

// The entry of the track's album, undefined when there is none yet (or it expired).
function animation(found) {
  if (!options.animatedCovers || !options.showCover || !found || !found.motion) return undefined;
  const made = animations.get(found.motion);
  return made && Date.now() < made.keptUntil ? made : undefined;
}

function rememberAnimation(motion, made) {
  animations.delete(motion);
  animations.set(motion, made);
  while (animations.size > MAX_ANIMATIONS) animations.delete(animations.keys().next().value);
  Ampify.storage.set(ANIMATIONS_KEY, Object.fromEntries(animations));
}

// `uri` of a playlist line, against the playlist at `base` (Apple names the files of a variant relative to it).
function against(uri, base) {
  if (uri.startsWith("https://")) return uri;
  const page = base.replace(/[?#].*$/, "");
  return uri.startsWith("/") ? page.replace(/^(https:\/\/[^/]+).*$/, "$1") + uri : page.replace(/[^/]*$/, "") + uri;
}

function playlist(url) {
  return Ampify.http.get(url).then((answer) => {
    if (answer.status !== 200) throw new Error("the motion artwork answered " + answer.status);
    return answer.text.split(/\r?\n/);
  });
}

// The video of a motion artwork: of its H.264 variants (Windows decodes HEVC only with a paid extension), the smallest
// of at least the image's size, else the largest. Its playlist names one fragmented MP4 file, read whole. null without.
function videoOf(motion) {
  return playlist(motion).then((lines) => {
    const variants = [];
    lines.forEach((line, index) => {
      const info = /^#EXT-X-STREAM-INF:(.*)$/.exec(line);
      const size = info && /CODECS="[^"]*\bavc1\./.test(info[1]) && /RESOLUTION=(\d+)x(\d+)/.exec(info[1]);
      const uri = (lines[index + 1] || "").trim();
      if (size && uri && !uri.startsWith("#")) {
        variants.push({ side: Math.min(Number(size[1]), Number(size[2])), url: against(uri, motion) });
      }
    });
    variants.sort((a, b) => a.side - b.side);
    const chosen = variants.find((variant) => variant.side >= LOOPS[0].side) || variants[variants.length - 1];
    if (!chosen) return null;
    return playlist(chosen.url).then((variant) => {
      const map = variant.map((line) => /^#EXT-X-MAP:URI="([^"]+)"/.exec(line)).find(Boolean);
      const file = map ? against(map[1], chosen.url) : "";
      return onDomain(file, MOTION_HOST) ? file : null;
    });
  });
}

// Whether the image made of the video would be too big, which a lighter one cures: a video past Ampify's limit is not.
const isTooHeavy = (error) => /\bover \d+ MB\b/.test(String(error)) && !isVideoTooBig(error);
const isVideoTooBig = (error) => /\bthe video is over\b/.test(String(error));

// The image of the video, made lighter while it would be too big; any other failure is not tried again.
function loopOf(video, index = 0) {
  const make = MAKES_WEBP ? Ampify.http.webpFromVideo : Ampify.http.gifFromVideo;
  return make(video, LOOPS[index]).catch((error) => {
    if (index + 1 < LOOPS.length && isTooHeavy(error)) return loopOf(video, index + 1);
    throw error;
  });
}

function animate(motion) {
  if (animating.has(motion)) return;
  animating.add(motion);
  Promise.resolve(motion)
    .then(videoOf)
    .then((video) => {
      if (!video) {
        Ampify.log("cover: the motion artwork has no video Ampify can read");
        return null;
      }
      return loopOf(video)
        .then(({ type, base64 }) => sendTo(HOSTS, { filename: "cover." + type.replace("image/", ""), type, base64 }));
    })
    .catch((error) => {
      Ampify.log("cover: no animated cover, " + error);
      return isTooHeavy(error) || isVideoTooBig(error) ? null : undefined;
    })
    .then((made) => {
      // Without a video of a size Ampify takes, asked again the next day (Apple adds them); after a failure, a few minutes later.
      if (made === null) rememberAnimation(motion, { cover: "", keptUntil: Date.now() + DAY_MS });
      else rememberAnimation(motion, made || { cover: "", keptUntil: Date.now() + RETRY_MS });
      show(Ampify.player.state());
    })
    .finally(() => animating.delete(motion));
}

// --- What Discord shows ----------------------------------------------------------------------------------------------

const https = (url) => (String(url || "").startsWith("https://") && url.length <= 256 ? url : "");

function searchUrl(base, track) {
  return base + encodeURIComponent((track.artist + " " + track.title).trim());
}

// The user's own button, as Music Presence has: its label and link come from the card. Discord takes a label of 1 to
// 32 characters; an empty label, or a link that is not https or not plain ASCII (encodeURI would mangle one already
// encoded), leaves the button out.
const MAX_LABEL = 32;
function customButton() {
  const label = Array.from(options.customLabel).slice(0, MAX_LABEL).join("");
  const url = options.customUrl;
  if (!label || !/^https:\/\/[\x21-\x7E]+$/.test(url)) return null;
  return { label, url };
}

// The two buttons chosen in the card. A track the catalog does not know still gets the search buttons.
function buttonsFor(track, found) {
  const song = found && found.songId;
  const make = {
    "Apple Music": () => ({ label: t("listen"),
      url: (song && found.song) || searchUrl("https://music.apple.com/search?term=", track) }),
    // song.link: one page with the song on Spotify, YouTube Music, Deezer, Tidal and the others.
    "Other platforms": () => {
      if (song) return { label: t("platforms"), url: "https://song.link/i/" + song };
      if (found && found.deezerId) return { label: t("platforms"), url: "https://song.link/d/" + found.deezerId };
      return null;
    },
    "YouTube Music": () => ({ label: t("youtube"), url: searchUrl("https://music.youtube.com/search?q=", track) }),
    "Spotify": () => ({ label: t("spotify"), url: searchUrl("https://open.spotify.com/search/", track) }),
    "Custom button": customButton,
  };
  const seen = new Set();
  return options.buttons
    .filter((name) => make[name] && !seen.has(name) && seen.add(name))
    .map((name) => make[name]())
    .filter((button) => button && button.url.length <= MAX_LINK);  // the links are percent-encoded: 1 byte a char
}

function activityFor(state) {
  const track = state.track;
  const found = known(track) || null;
  const activity = {
    clientId,
    type: "listening",
    statusDisplay: { Artist: "state", Title: "details", "App name": "name" }[options.statusLine] || "state",
    details: track.title || t("unknown"),
    state: track.artist || "Apple Music",
    largeImage: (options.showCover &&
      (usable(https((animation(found) || {}).cover)) || https(track.artwork) ||
        (found && usable(https(found.cover))))) || LOGO_IMAGE,
    largeText: (options.showAlbum && track.album) || undefined,  // Discord also writes it as a third line
    buttons: buttonsFor(track, found),
  };
  if (options.clickable && found && found.songId) {
    activity.detailsUrl = https(found.song) || undefined;
    activity.stateUrl = https(found.artist) || undefined;
    activity.largeUrl = https(found.album) || undefined;
  } else if (options.clickable && found && found.deezerId) {
    // Found on Deezer only: the song and its artist through Apple Music's search.
    activity.detailsUrl = https(searchUrl("https://music.apple.com/search?term=", track)) || undefined;
    activity.stateUrl = https(searchUrl("https://music.apple.com/search?term=", { artist: track.artist, title: "" }))
      || undefined;
  }
  if (state.playing && options.showProgress && state.durationMs > 0) {
    // Discord draws the progress bar from these two dates.
    activity.startMs = Date.now() - state.positionMs;
    activity.endMs = activity.startMs + state.durationMs;
  } else if (!state.playing) {
    activity.smallImage = PAUSED_IMAGE;
    activity.smallText = t("paused");
  }
  // On a cover only. The pause badge takes the same corner.
  if (options.showLogo && !activity.smallImage && activity.largeImage !== LOGO_IMAGE) {
    activity.smallImage = APPLE_MUSIC_IMAGE;
    activity.smallText = "Apple Music";
  }
  return activity;
}

// A track not looked up yet waits a moment for its cover before Discord is told. Sent with Ampify's logo first, the
// cover that came a second later often did not show until the next song: Discord kept the first image.
let waitingFor = null;  // { id, over }: the track whose cover is awaited, and whether the wait is over

function waitsForCover(track) {
  if (!options.showCover) return false;
  const found = known(track);
  const cover = (animation(found) || {}).cover || (found && found.cover);
  if (found !== undefined && !checking.has(cover)) return false;
  if (!waitingFor || waitingFor.id !== track.id) {
    const wait = { id: track.id, over: false };
    waitingFor = wait;
    setTimeout(() => {
      wait.over = true;
      if (waitingFor === wait) show(Ampify.player.state());
    }, COVER_WAIT_MS);
  }
  return !waitingFor.over;
}

function checkCovers(track, found) {
  if (found && found.cover) check(found.cover, () => lookups.delete(track.id));
  const made = animation(found);
  if (made && made.cover) check(made.cover, () => animations.delete(found.motion));
}

function show(state) {
  // Apple's player gives the catalog's songs an id: without one it is a file of the user's. Windows' controls give none.
  const track = state && state.track && { ...state.track, own: state.source === "apple" && !state.track.catalogId };
  if (!track || (!state.playing && !options.showPaused)) {
    Ampify.discord.clear();
    return;
  }
  const found = known(track);
  if (found === undefined) lookUp(track);
  if (options.showCover) checkCovers(track, found);
  if (waitsForCover(track)) return;
  Ampify.discord.setActivity(activityFor(state));
  if (found && found.motion && options.animatedCovers && options.showCover && !animation(found)) {
    animate(found.motion);
  }
}

Ampify.player.on("trackchange", show);
Ampify.player.on("statechange", show);
show(Ampify.player.state());
Ampify.onStop(() => Ampify.discord.clear());
