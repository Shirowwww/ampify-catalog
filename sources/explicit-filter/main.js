// Explicit or clean: when a song comes in the version the user does not want, the other one plays in its place (an album
// opened in its clean version, a clean song added by mistake, or the reverse). Songs Apple marks neither way, and those
// it has in one version only, play as they are.

const wanted = () => (Ampify.config.get("keep") === "Clean" ? "clean" : "explicit");
const SEARCHES_KEPT = 200;
const SETTLE_MS = 1500;       // Apple's queue may still show the song before as the next one when a song starts
const LAST_LOOK_MS = 20000;   // before the end: a song added since is seen too
const LAST_LOOK_EVERY_MS = 5000;
const TO_COME = new Set(["next-added", "next", "autoplay"]);

const searches = new Map();  // "<rating> <catalog id>" -> the promise of its other version
const replaced = new Set();  // queue entries another version played for: going back to one plays it
let lastReplaced = "";
let swapped = [];  // the two catalog ids of a replacement not heard yet: Apple may give the unwanted version again
let lastSeen = "";
let lastPlayed = "";  // catalog id of the song before
let announced = "";   // the queue entry seen to come after the song playing

// The other version of a song, or null: none, already the wanted one, or Apple out of reach.
function twinOf(catalogId) {
  if (!catalogId) return Promise.resolve(null);
  const key = wanted() + " " + catalogId;
  if (!searches.has(key)) {
    if (searches.size >= SEARCHES_KEPT) searches.clear();
    searches.set(key, Ampify.music.twin(catalogId, wanted()).catch((error) => {
      Ampify.log("the other version of " + catalogId + " could not be looked for: " + error.message);
      searches.delete(key);  // asked again the next time
      return null;
    }));
  }
  return searches.get(key);
}

const entryOf = (track) => track.queueItemId || track.id;
const isPlaying = (entry) => {
  const track = Ampify.player.state().track;
  return Boolean(track) && entryOf(track) === entry;
};
// With the whole queue repeated, only the last replaced one: the others come round again, and are replaced again.
const letsPlay = (entry) => (Ampify.player.repeat() === "all" ? entry === lastReplaced : replaced.has(entry));
const firstToCome = () => Ampify.player.queue.list().items.find((item) => TO_COME.has(item.section));

// The song playing is in the other version: the wanted one starts in its place.
async function replacePlaying(track, before, expected) {
  const entry = entryOf(track);
  const twin = await twinOf(track.catalogId);
  if (!isPlaying(entry) || letsPlay(entry)) return;
  if (!twin) return void settle(track);
  // Both versions side by side in a playlist: the wanted one has just played, or comes next. An entry nobody saw
  // coming is a song the user has just started, not the rest of that pair.
  const next = firstToCome();
  const beside = (before === twin.id && expected === entry) || Boolean(next && next.catalogId === twin.id);
  if (!beside && !Ampify.player.queue.add(twin.id, { position: "next" })) return void settle(track);
  replaced.add(entry);
  lastReplaced = entry;
  if (!isPlaying(entry)) return;  // it ended, or the user moved on, while Apple added the other one
  swapped = [track.catalogId, twin.id];
  if (!beside) Ampify.log("the " + twin.rating + " version of \"" + twin.title + "\" plays in its place");
  Ampify.player.next();
}

// The next song is changed while this one plays, so that it starts without the other version being heard.
async function replaceNext() {
  const next = firstToCome();
  if (next) announced = next.id;
  if (Ampify.player.repeat() === "all") return;  // a removed song would be missing the next time round
  if (!next || replaced.has(next.id)) return;
  const twin = await twinOf(next.catalogId);
  const now = firstToCome();
  if (!twin || !now || now.id !== next.id || replaced.has(next.id)) return;
  const playing = Ampify.player.state().track;
  const beside = Boolean(playing) && playing.catalogId === twin.id;
  if (!beside && !Ampify.player.queue.add(twin.id, { position: "next" })) return;
  // Still in the queue, it is skipped when it comes.
  if (Ampify.player.queue.remove(next.id)) replaced.add(next.id);
}

// The song playing stays: the next one is looked at.
function settle(track) {
  lastPlayed = track.catalogId || "";
  replaceNext();
  setTimeout(replaceNext, SETTLE_MS);
}

function follow(state) {
  const track = state && state.track;
  if (!track) return;
  // The rating is part of the key: when it comes after the song, the same entry is looked at again.
  const seen = entryOf(track) + "|" + (track.contentRating || "");
  if (seen === lastSeen) return;
  const before = lastPlayed;
  const expected = announced;
  lastSeen = seen;
  const other = track.contentRating && track.contentRating !== wanted();
  const refused = other && swapped.includes(track.catalogId);
  if (other && !refused && !letsPlay(entryOf(track))) return void replacePlaying(track, before, expected);
  if (track.contentRating) swapped = [];
  settle(track);
}

function lastLook() {
  const { playing, positionMs, durationMs } = Ampify.player.state();
  if (playing && durationMs > 0 && durationMs - positionMs < LAST_LOOK_MS) replaceNext();
}

follow(Ampify.player.state());
Ampify.player.on("trackchange", follow);
// Apple says the rating with the song, but a song restored at start may come before it: a state change brings it.
Ampify.player.on("statechange", follow);
setInterval(lastLook, LAST_LOOK_EVERY_MS);
