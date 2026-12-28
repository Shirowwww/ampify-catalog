// AutoMix: each song flows into the next where Apple's own AutoMix does it on a Mac. Apple's analysis of both songs
// (beats, bars, sections, key, loudness, vocals) picks where the next song comes in, at which bar of it, and how long the
// two play together. The kernel (Ampify.automix) keeps them in step with a second player, moves the speed of both, and
// sets their volumes, filters and effects. Two songs that dance go from the current one's tempo to the next one's in one
// of Apple's styles; otherwise the current song's last section or its last notes play under the next one. A crossfade is
// left for songs Apple's planner has nothing to go by. Songs of one album that follow each other and classical music
// keep Apple's gapless playback.

const CHECK_EVERY_MS = 1000;
const PLAN_AHEAD_S = 45;          // a plan is handed to the kernel once its mix is this close
const LATEST_S = 14;              // closer than this, the next song cannot be put in step in time
const MAX_TRIES = 3;               // a plan cancelled by a pause or a seek is sent again this many times at most
const RETRY_MS = 15000;            // Apple's catalog failed: asked again this much later...
const MAX_FETCH_FAILURES = 3;      // ...this many times, then the songs are planned without its analysis
const END_ROOM_S = 0.4;           // the kernel wants 0.3 s of the current song after a mix...
const ATMOS_ROOM_S = 1.8;         // ...this much more after a song in Dolby Atmos, whose sound stops with it...
const STRETCH_ROOM_S = 0.3;       // ...and this much more after a stretched one
const DROP_DB = 4;                // the next song is in full where Apple's loudness curve comes this close to its
const DROP_HOLD_S = 3;            // loudness and stays there this long: where a crossfade lands it
const CROSSFADE_S = 6;
const MIN_CROSSFADE_S = 3;
const OVER_FADE_GAIN = 0.7;       // the next song's volume once the current one starts fading out by itself
const FADED_DB = 8;               // a song fading out by itself is as good as gone this far below its loudness (12 left
                                  // a second of near silence, 24/11)...
const QUIET_INTRO_S = 2;          // ...where a next song in full this long after its first sound brings its drop in
const QUIET_BELOW_DB = 18;        // this far below the song's loudness: silence or a fade, not the music
const MAX_CROSSFADE_S = 12;       // the setting's own bound: Ampify 1.9.3 hands over a longer one kept from an older AutoMix
// In a crossfade the current song's singer is turned down (the kernel's "voice-out") when sung over this share of it or
// more: over this part of it, down to this much of the voice.
const VOICE_OUT_SUNG = 0.1;
const VOICE_OUT_PART = 1 / 3;
const VOICE_OUT_KEEP = 0.3;
const FADE_SWEEP = 0.4;           // in a crossfade the next song comes in muffled (4 kHz), the current one leaves thin
                                  // (125 Hz)
// What the planner of macOS 27 answers, read from its plans and its log for 715 pairs of songs and about
// a thousand made-up ones (23/12/2026). Its Dead-Air Removal goes by Apple's loudness curves: the current song hands
// over where it falls to RING_DB for good, the next one starts where it first rises above SOUND_DB, both in full, and
// the ring stays whole under it but for a short fade at its very end.
const CURVE_STEP_S = 0.5;         // Apple's loudness curve has a value this often
const RING_DB = -30;
const SOUND_DB = -50;
const RING_MOST_S = 10;           // a longer ring than this is joined this long before its end
const RING_OUT_S = 0.3;
const RING_IN_S = 0.02;           // the next song is in full at once: long enough not to click
const CURVE_OFF_S = 2;            // a curve that ends this far from the song's end is not trusted: a plain crossfade...
const FALLBACK_S = 2;             // ...of the current song's last seconds
// Its Smart Cross-Fade, before that: a last section that only falls, into a song whose first section is louder than
// what comes before it. Both play whole, over each other.
const SECTION_SCORE = 800;        // of Apple's structure: a section starts on this downbeat
const DOWNBEAT_SCORE = 400;
const PHRASE_BARS = 4;            // it looks at whole phrases, counted from the first section of at least one
const FADE_DB_S = 1;              // how fast the last section falls, at least, by its regression line
const FALL_WEIGHTS = [0.2, 0.3, 0.3, 0.2]; // the steps of the curve that tell where the fall starts, the latest first
const RISE_DB = 6;                // how much louder the first section is
const SMART_LEAST_S = 5;          // what it counts a shorter ending as
const INTRO_BARS = 2;             // of the next song before its first section
const INTRO_IN_S = 2;             // which comes in over this long
const INTRO_RISE_DB_S = 2;        // unless it rises by itself this fast, with no fall over INTRO_DIP_DB (fitted, 31 of 32 songs)
const INTRO_DIP_DB = 2;
const HEARD_DB = -60;             // silence before the next song's first sound is skipped
const REVERB_UNDER_S = 5;         // a last section that sounds for less than this goes into a reverb,
const REVERB_IN_S = 2;            // more and more of it over this long
const REVERB_SEND = 0.75;         // up to this much
// Two songs brought to one tempo, with a kernel that moves both ("glide" and "curves"), by Apple's rules and in its styles
// (APPLE_STYLES).
const BEAT_CLOSE = 0.852;         // tempos are close when one is this much of the other,
const BEAT_FAR = 0.75;            // and too far apart from here on
const BEAT_DANCE = 0.3;           // both songs at least this danceable,
const BEAT_ACOUSTIC = 0.85;       // and less acoustic than this (Apple's 0 to 1)
const BEAT_FROM_S = 15;           // never before half of the current song and this much
const BEAT_UNTIL_S = 60;          // nor past this much of the next one, or half of what it has over BEAT_SPARE_S
const BEAT_SPARE_S = 30;
const STRETCH_BARS = 4;           // a tempo is one a song keeps for this many bars
const BEAT_OFF_S = 0.0305;        // a song is steady with no beat further than this from their mean,
const BAR_OFF_S = 0.0102;         // no bar further than this a beat from the song's own tempo,
const LONGEST_S = 60;             // the kernel's longest mix
const ONE_TEMPO = 0.08;           // which is the mean of its bars this near to the last one,
const TEMPO_JUMP = 5;             // and none that differs by this many beats a minute from the next
const BEAT_MELODY = 0.25;         // a song with less melody than this agrees with any key
const SUNG_ALREADY = 0.75;        // and this much of it once its singer was heard before
const BEAT_LATE = 0.001;          // a drop is worth less for each second into the song
const BEAT_EDGE_S = 0.3;          // the songs come in and go out over this long
const POP_BREAK_S = 0.005;        // breaking off takes this long, for no click
const BEAT_ECHO_FAST = 120;       // an echo of rap comes back every beat up to this many a minute, every other one above
const BEAT_BREAK_S = 0.1;         // the song that breaks off into it takes this long
// Genres by their ids in Apple's catalog, the same in every language. These lists are in the planner's log: what it mixes on
// the beat, and what it leaves to ring, whatever else they are.
const POP = "14", DANCE = "17", RAP = "18", SOUL = "15", J_POP = "27";
const ALL_MUSIC = "34";           // above every other genre
const BEAT_GENRES = new Set((
  "4 6 7 100007 8 14 15 17 18 19 24 27 29 41 42 44 45 50 52 53 1032 1054 1096 1097 1100 1116 1117 1119 100000 " +
  "1174 1176 1177 1178 1185 1229 1286 100018 100019 100020 100033 100035 100036 100039 100040 100041 100042 " +
  "100049 100050 100051 100053 100054 100055").split(" "));
const LEFT_OUT_GENRES = new Set((
  "3 5 11 1160 1169 22 23 28 30 1003 1005 1016 1290 1067 1079 1081 1082 1083 1084 1088 1090 1092 1106 1107 1108 " +
  "1109 1110 1112 1113 1114 1120 1125 1126 1127 1128 1129 1130 1131 1140 1158 1163 1165 1166 1168 1172 1180 " +
  "1181 1189 1191 1192 1196 1197 1198 1199 1200 1201 1202 1203 1204 1205 1206 1232 1243 1257 1262 1271 1275 " +
  "1282 1283 1288 1291 1293 1295 1296 1297 1298 1299 1300 100021 100022 100023 100029 100032 100082 100083 " +
  "100084 100103 50000061 50000063").split(" "));
const TOKEN_MAX_AGE_MS = 5 * 24 * 3600 * 1000;
// Never mixed: classical music and opera, by their number in most stores, and speech and comedy, which Apple only names, in
// the store's language (read from 36 stores, 27/12/2026; most use the English names).
const CLASSICAL = "5";
const NO_MIX_GENRES = new Set([
  "Classical", "Opera", "Música clássica", "Классика",
  "Spoken Word", "En paroles", "Hörspiele", "Parlato", "Recitación", "Texto hablado", "Tal", "Разговорный жанр",
  "スポークンワード", "낭송", "诵读", "誦讀",
  "Audiobooks", "Livres audio", "Hörbücher", "Audiolibri", "Audiolibros", "Audiolivros", "Audioboeken", "Ljudböcker",
  "Аудиокниги", "オーディオブック", "오디오북", "有聲書",
  "Comedy", "Standup Comedy", "Humour", "Comédie", "Comedia", "Monólogos cómicos", "Comédia", "Comédia stand-up", "Komedie",
  "Solo-entertainers", "Komedi", "Ståuppkomedier", "Parodia musicale", "Monologhi comici e satirici", "Музыка из комедий",
  "Эстрадная комедия", "コメディ", "スタンダップコメディ", "코미디", "스탠드 업 코미디", "喜剧", "喜劇作品", "喜劇音樂", "脫口秀",
]);
const ACTIVE = ["waiting", "preparing", "aligning", "ready", "taking over", "mixing", "recovering"];

// ---- the plan: pure functions of Apple's analysis (tools/test_automix.mjs runs them)

function median(values) {
  if (!values.length) return NaN;
  const sorted = [...values].sort((x, y) => x - y);
  return sorted[Math.floor(sorted.length / 2)];
}

// The usual length of a bar around `time`: the median of the eight bars nearest to it.
function barLength(bars, time) {
  let nearest = 0;
  for (let i = 0; i < bars.length; i++) {
    if (Math.abs(bars[i] - time) < Math.abs(bars[nearest] - time)) nearest = i;
  }
  const from = Math.max(1, nearest - 4);
  const steps = [];
  for (let i = from; i < Math.min(bars.length, from + 8); i++) steps.push(bars[i] - bars[i - 1]);
  return median(steps);
}

// Apple's loudness curve of a song in dB, a value every `step` seconds (a second's window each), and the song's
// loudness; null without the curve.
function loudnessOf(song) {
  const curve = song.analysis?.loudnessCurve?.value;
  if (!Array.isArray(curve) || curve.length <= 8 || !(song.duration > 0)) return null;
  return { curve, step: song.duration / curve.length, loud: song.analysis?.loudness?.main?.value ?? median(curve) };
}

// Where a song is first heard (`sound`), where its music is in full (`start`, past its fade-in), where it starts
// fading out (`end`) and where it has faded to nothing (`silent`). Apple's loudness curve has a value every half
// second (a second's window each); without an analysis the whole song is music.
function musicalSpan(song) {
  const analysis = song.analysis ?? {};
  const fades = analysis.fades ?? {};
  let sound = (fades.fadeIn?.startInMilliseconds ?? 0) / 1000;
  let start = (fades.fadeIn?.endInMilliseconds ?? 0) / 1000;
  let end = (fades.fadeOut?.startInMilliseconds ?? song.duration * 1000) / 1000;
  let silent = (fades.fadeOut?.endInMilliseconds ?? song.duration * 1000) / 1000;
  const loudness = loudnessOf(song);
  if (loudness) {
    const { curve, step, loud } = loudness;
    const first = curve.findIndex((db) => db > loud - QUIET_BELOW_DB);
    let last = curve.length - 1;
    while (last > 0 && !(curve[last] > loud - QUIET_BELOW_DB)) last--;
    if (first >= 0) {
      sound = Math.max(sound, first * step);
      start = Math.max(start, first * step);
    }
    end = Math.min(end, (last + 1) * step);
    silent = Math.min(silent, (last + 1) * step);
  }
  if (!(end > start)) return { sound: 0, start: 0, end: song.duration, silent: song.duration };
  end = Math.min(end, song.duration);
  return { sound: Math.min(sound, start), start, end, silent: Math.min(Math.max(silent, end), song.duration) };
}

// Where the singer sings with "high" or "very-high" activity, as [from, to] in seconds.
function sungSpans(song) {
  const spans = song.analysis?.vocalActivity;
  if (!Array.isArray(spans)) return [];
  return spans.filter((span) => span.strength === "high" || span.strength === "very-high")
    .map((span) => [span.startInMilliseconds / 1000, span.endInMilliseconds / 1000]);
}

// How much of a stretch of the song is sung, from 0 to 1.
function vocalShare(song, from, to) {
  let sung = 0;
  for (const [x, y] of sungSpans(song)) sung += Math.max(0, Math.min(to, y) - Math.max(from, x));
  return sung / (to - from);
}

// Where the song's music is first in full: Apple's loudness curve within DROP_DB of the song's loudness there and,
// for the most part, for DROP_HOLD_S after. Its start without the curve.
function fullFrom(song) {
  const loudness = loudnessOf(song);
  if (!loudness) return 0;
  const { curve, step, loud } = loudness;
  const floor = loud - DROP_DB;
  const hold = Math.max(1, Math.round(DROP_HOLD_S / step));
  for (let i = 0; i + hold <= curve.length; i++) {
    if (curve[i] > floor && median(curve.slice(i, i + hold)) > floor) return i * step;
  }
  return 0;
}

// One bar of the current song against the next song's: over how many of them it runs (70 against 140 bpm is one
// pulse: a half, one or two), and the speed at which the current song's bars last exactly that.
function tempoMatch(barA, barB) {
  const fits = [0.5, 1, 2].map((span) => ({ span, rate: barA / (barB * span) }));
  return fits.reduce((x, y) => (Math.abs(Math.log(y.rate)) < Math.abs(Math.log(x.rate)) ? y : x));
}

// A key's place on the circle of fifths (the DJ's Camelot wheel: 1 to 12, minor or major), null when unknown.
function camelot(key) {
  const tonic = /^([A-G])([#b♯♭]?)$/.exec(key?.tonic ?? "");
  if (!tonic || (key.mode !== "major" && key.mode !== "minor")) return null;
  const shift = { "": 0, "#": 1, "♯": 1, b: -1, "♭": -1 }[tonic[2]];
  const major = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[tonic[1]] + shift + (key.mode === "minor" ? 3 : 0);
  return { number: (((7 + major * 7) % 12) + 12) % 12 + 1, minor: key.mode === "minor" };
}

// Whether two songs agree in key for Apple's mixes, "close" as below or the "same"; with little melody in either, always.
function keysAgree(a, b, how) {
  const [x, y] = [a, b].map((song) => camelot(song.analysis?.key?.main));
  if ([a, b].some((song) => song.analysis?.melodicness?.main < BEAT_MELODY)) return true;
  if (!x || !y) return false;
  const steps = Math.min((x.number - y.number + 12) % 12, (y.number - x.number + 12) % 12);
  return steps === 0 ? how === "close" || x.minor === y.minor : steps === 1 && x.minor === y.minor && how === "close";
}

// A number for the pair of songs, the same at every play: the styles are drawn from it.
function pairHash(text) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  // Mixed once more (MurmurHash3's finish), or names that differ in their last letters draw alike.
  hash ^= hash >>> 16;
  hash = Math.imul(hash, 0x85ebca6b);
  hash ^= hash >>> 13;
  hash = Math.imul(hash, 0xc2b2ae35);
  hash ^= hash >>> 16;
  return hash >>> 0;
}

// Apple's mix of two songs: on one beat when they dance, else its Smart Cross-Fade where both songs allow it, else its
// Dead-Air Removal.
function appleMix(a, b, options) {
  return beatMixOf(a, b, options) ?? smartMix(a, b, options) ?? ringMix(a, b, options);
}

// The genres Apple goes by: a song's first one with those below it, then those above it. None when one is missing the genre
// it belongs to, as Apple then knows none either.
function genresOf(song) {
  const { genres = [], genreNames = [] } = song.attributes ?? {};
  const above = new Map(genres);
  // The catalog only gives the ids a country's store shows, and few show J-Pop, which Apple mixes.
  if (above.size && !above.has(J_POP) && /^j-pop$/i.test(genreNames[0] ?? "")) return [[ALL_MUSIC, J_POP], []];
  if ([...above].some(([id, parent]) => id !== ALL_MUSIC && !above.has(parent))) return [[], []];
  const isUnder = (id, top) => id === top || (id !== ALL_MUSIC && isUnder(above.get(id), top));
  const ids = [...above.keys()];
  return [ids.filter((id) => isUnder(id, ids[0])), ids.filter((id) => id !== ids[0] && isUnder(ids[0], id))];
}

// What Apple's lists say of a song: "beat", "out", or neither. One genre to mix on the beat is enough, whatever the others
// are; those above only count when the lists have none of the song's own.
function genreRule(song) {
  const levels = genresOf(song);
  if (levels[0].length === 0) return "out";
  for (const ids of levels) {
    if (ids.some((id) => BEAT_GENRES.has(id))) return "beat";
    if (ids.some((id) => LEFT_OUT_GENRES.has(id))) return "out";
  }
  return "";
}

function glideGenre(song) {
  const { danceability, acousticness } = song.analysis ?? {};
  return genreRule(song) === "beat" && (danceability?.main ?? 1) >= BEAT_DANCE && (acousticness?.main ?? 0) < BEAT_ACOUSTIC;
}

// The bar `index` of a structure; past the last one, four beats on, or where it would be. Half a bar is between two.
function barAt(structure, index) {
  const { bars, beats } = structure;
  const whole = Math.floor(index);
  if (index > whole) return barAt(structure, whole) + (index - whole) * (barAt(structure, whole + 1) - barAt(structure, whole));
  const last = bars.length - 1;
  const next = index === last + 1 ? beats[beats.indexOf(bars[last]) + 4] : undefined;
  return next ?? (index <= last ? bars[index] : bars[last] + (index - last) * (bars[last] - bars[last - 4]) / 4);
}

// A curve's values from one time to another, one at least.
function partOf(curve, from, to) {
  const [i, j] = [from, to].map((time) => Math.ceil(time / CURVE_STEP_S - 1e-6));
  return curve.slice(Math.min(i, curve.length - 1), Math.max(j, i + 1));
}

const meanBetween = (curve, from, to) => meanOf(partOf(curve, from, to));

// The mean beat of a structure's bars near one of `length` seconds; each asked once, as long songs have many bars.
function ownBeat({ lengths, owns }, length) {
  if (!owns.has(length)) owns.set(length, meanOf(lengths.filter((beat) => Math.abs(beat / length - 1) < ONE_TEMPO)));
  return owns.get(length);
}

// The first of the `most` bars before the bar `end` from which they keep one tempo; `end` itself when there is none or a
// beat is out of place among them.
function steadyFrom(structure, end, most) {
  const { bars, beats, lengths } = structure;
  const count = bars.length - 1;
  const beat = (bar) => lengths[bar];
  const last = Math.min(end, count) - 1;
  const own = ownBeat(structure, beat(last));
  const off = (bar) => bar < count && Math.abs(beat(bar) - own) > BAR_OFF_S;
  if (off(last) && off(last + 1)) return end;
  let from = last + 1;
  while (from > Math.max(0, end - most) && !off(from - 1)) from--;
  // The bar where the tempo becomes the song's own still counts, unless it is far from the next one's.
  if (from > Math.max(0, end - most) && (from >= count || Math.abs(60 / beat(from - 1) - 60 / beat(from)) <= TEMPO_JUMP)) from--;
  const times = beats.slice(beats.indexOf(bars[from]), end <= count ? beats.indexOf(bars[end]) + 1 : beats.length);
  const steps = times.slice(1).map((time, k) => time - times[k]);
  const mean = meanOf(steps);
  return steps.every((step) => Math.abs(step - mean) <= BEAT_OFF_S) ? from : end;
}

// The stretches of a song that keep one tempo, four bars or more whose bars and beats are all near their mean, and that
// tempo in half beats a minute. A single beat out of place parts two stretches of the same tempo, as it does for Apple.
function stretchesOf({ bars, beats, lengths }) {
  const at = bars.map((time) => beats.indexOf(time));
  const found = [];
  for (let from = 0; from < lengths.length;) {
    let to = from, least = Infinity, most = 0, slowest = 0, fastest = Infinity, tempo = 0;
    while (to < lengths.length) {
      for (let k = at[to]; k < at[to + 1]; k++) {
        least = Math.min(least, beats[k + 1] - beats[k]);
        most = Math.max(most, beats[k + 1] - beats[k]);
      }
      fastest = Math.min(fastest, lengths[to]);
      slowest = Math.max(slowest, lengths[to]);
      const beat = (bars[to + 1] - bars[from]) / (at[to + 1] - at[from]);
      if (Math.max(most - beat, beat - least) > BEAT_OFF_S || Math.max(slowest - beat, beat - fastest) > BAR_OFF_S) break;
      tempo = Math.round(120 / beat) / 2;
      to++;
    }
    if (to - from < STRETCH_BARS) from++;
    else {
      found.push({ from: bars[from], to: bars[to], tempo });
      from = to;
    }
  }
  return found;
}

// Four beats a bar, as everything here counts: in a waltz, one bar on another would lay few beats together.
const inFours = ({ bars, beats }) => beats.indexOf(bars.at(-1)) === 4 * (bars.length - 1);

// How near two tempos are, from 0 to 1, one beat of either to one or two of the other.
const tempoGap = (a, b) => nearness(tempoMatch(1 / a, 1 / b).rate);

// What a mix on the beat needs to know of two songs: the structure and the loudness of each and how their tempos meet;
// null when Apple would not mix them on the beat.
function beatPair(a, b, options) {
  if (!options.can.has("glide") || !options.can.has("curves") || ![a, b].every(glideGenre)) return null;
  if (inAtmos(a, options.atmosPlays) || inAtmos(b, options.atmosPlays)) return null;
  const [curveA, curveB] = [loudnessOf(a)?.curve, loudnessOf(b)?.curve];
  const [partsA, partsB] = [sectionsOf(a), sectionsOf(b)];
  if (!curveA || !curveB || !partsA || !partsB || partsA.bars.length < 9 || partsB.bars.length < 9) return null;
  if (![partsA, partsB].every(inFours)) return null;
  const [barA, barB] = [barLength(partsA.bars, partsA.bars.at(-1)), barLength(partsB.bars, partsB.bars[0])];
  const { rate } = tempoMatch(barA, barB);
  // Their first tempos must be near enough, when both have one and the current song keeps to it.
  const [keptA, keptB] = [stretchesOf(partsA), stretchesOf(partsB)];
  if (keptA.length === 1 && keptB.length && tempoGap(keptA[0].tempo, keptB[0].tempo) <= BEAT_FAR) return null;
  return { curveA, curveB, partsA, partsB, keptA, keptB, barB, rate };
}

// Where the current song can go in a style, the latest first: `past` bars after the end of a phrase, with its last steady
// bars, `least` to `length` of them, up to there. The phrase is heard and not fading over the `steady` bars before its end;
// the mix is not too early, and leaves `room` seconds of the song after it.
function phrasesOf(song, structure, curve, { length, least = length, steady, past = 0, step = PHRASE_BARS, ends = 1, room, earliest }) {
  const { bars, first } = structure;
  const at = (bar) => barAt(structure, bar);
  const found = [];
  for (let end = first + Math.floor((bars.length - first) / PHRASE_BARS) * PHRASE_BARS; end > 0; end -= step) {
    const steadily = end - steadyFrom(structure, end, Math.max(steady, length));
    const count = Math.min(length, steadily);
    if (count < least || steadily === 0 || end + past > bars.length) continue;
    const from = at(end + past - count);
    if (from + (at(end + past) - from) * ends > song.duration - room) continue;
    if (!(from >= song.duration / 2 + BEAT_FROM_S) || !(from > earliest)) continue;
    if (!(Math.max(...partOf(curve, from, at(end))) > RING_DB)) continue;
    if (Math.abs(slopeOf(partOf(curve, at(Math.max(0, end - steady)), at(end)))) < FADE_DB_S) found.push({ from, to: at(end + past), count });
  }
  return found;
}

// Apple's styles of a mix on the beat, and where each may go. The mix lasts `bars` of the current song, no fewer than
// `least`, and ends `past` bars after a phrase of it, looked for every `step` bars from its end; the next song's ends
// `nextPast` bars after its drop. Both are steady over `steady` bars before that. `worth` is a drop's score when what
// follows it is as loud as what comes before, over the mix's length or, `fromStart`, what of it is before the drop; `even`
// ones score alike. `far` ones are for tempos further apart than BEAT_CLOSE, those that say false for closer ones.
// `plan` is what is done to the songs, `x` being the current song's time at a share of its bars and `y` at one of the next
// song's, which can be fewer. An echo repeats at the beat as it is heard while it rings, `slowed` by the share of the way to
// the next tempo; the effects of `remix` follow the song by themselves.
const APPLE_STYLES = [
  { name: "filters", bars: 8, steady: 16, firstPart: 16, worth: 20, partly: true, scaled: true, far: false, plan: (at) => filterPlan(at, 0, 1) },
  { name: "filters apart", bars: 8, steady: 16, firstPart: 16, worth: 50, partly: true, scaled: true, far: false,
    keys: "close", apart: true, plan: ({ x, y, edge }) => ({
      curves: {
        volume: [[x(1) - BEAT_EDGE_S, 1], [x(1), 0]],
        nextVolume: [[y(0), 0], [y(0) + edge, 1]],
        lowPass: [[x(1 / 2), 20000, -2], [x(1), 20]],
        highPass: [[x(1 / 2), 20, -2], [x(3 / 4), 200]],
        nextLowPass: [[y(0), 1000, -2], [y(3 / 4), 20000]],
        nextHighPass: [[y(1 / 2), 1000, -2], [y(3 / 4), 10]],
      } }) },
  { name: "filters, long", bars: 16, least: 9, steady: 16, nextPast: 4, firstPart: 16, worth: 20, partly: true, scaled: true,
    far: true, whole: true, plan: (at) => filterPlan(at, 1 / 4, 3 / 4) },
  // Pop: the current song darkens over a bar and breaks off, its last beats ringing on, and the next one comes in from its
  // highs down, whole on its drop...
  { name: "echo", bars: 4, steady: 4, nextPast: 2, drops: [3, 10], worth: 50, above: -15, genres: [POP], needs: "echo-fade",
    ends: 1 / 2, plan: ({ x, y, beat, slowed }) => ({
      curves: {
        volume: [[x(1 / 4) - POP_BREAK_S, 1], [x(1 / 4), 0]],
        nextVolume: [[y(3 / 16), 0], [y(3 / 8), 1]],
        lowPass: [[x(1 / 8), 20000, -2], [x(1 / 4), 3500]],
        nextHighPass: [[y(3 / 16), 5200, -2], [y(7 / 16), 20], [y(1 / 2), 10]],
      },
      echo: { from: x(0), to: x(1 / 4), delay: beat / slowed(3 / 4), feedback: 0.6, level: 0.5, lowPass: 3500, rises: true, fade: [x(3 / 8), x(1 / 2)] } }) },
  // ...or it goes away in a reverb while the next one takes its place from both ends of its sound.
  { name: "reverb", bars: 4, steady: 4, past: 2, nextPast: 1, drops: [3, 10], worth: 50, above: -15, genres: [POP], needs: "remix",
    plan: ({ x, y }) => ({
      curves: { volume: [[x(3 / 8), 1], [x(3 / 4), 0.4217], [x(1), 0]], nextVolume: [[y(1 / 4), 0, -2], [y(3 / 4), 1]] },
      remix: {
        current: {
          filters: [filter(x(1 / 4), "low", [[x(1 / 4), 20000, -2], [x(3 / 4), 20]]),
            filter(x(9 / 32), "high", [[x(9 / 32), 20], [x(1 / 2), 600], [x(3 / 4), 927]])],
          reverb: { from: x(5 / 16), seconds: 6, level: 0.8, send: [[x(5 / 16), 0], [x(0.525), 1]] },
        },
        next: { filters: [filter(y(0), "high", [[y(1 / 4), 3300, -2], [y(3 / 4), 20]]), filter(y(1 / 4), "low", [[y(1 / 4), 20, 4], [y(3 / 4), 20000]])] },
      } }) },
  // Rap: the current song breaks off half way, its last beats coming back...
  { name: "rap echo", bars: 4, steady: 4, past: 1, nextPast: 1, drops: [3, 10], worth: 100, scaled: true, genres: [RAP, SOUL],
    needs: "echo-fade", ends: 1, glides: 3 / 4, plan: ({ x, y, beat, tempo, nextSecond, slowed }) => ({
      curves: {
        volume: [[x(1 / 2), 1], [x(1 / 2) + BEAT_BREAK_S, 0]],
        nextVolume: [[y(3 / 8), 0], [y(3 / 8) + nextSecond, 1]],
        highPass: [[x(1 / 4), 20, -2], [x(1 / 2), 200]],
        nextLowPass: [[y(1 / 4), 200, 4], [y(3 / 4), 20000]],
        nextHighPass: [[y(1 / 4), 300, -2], [y(3 / 4), 10]],
      },
      echo: { from: x(0), to: x(1 / 2) + BEAT_BREAK_S, delay: (tempo > BEAT_ECHO_FAST ? 2 * beat : beat) / slowed(11 / 12), feedback: 0.35, level: 1,
        lowPass: 3000, grow: [x(1 / 2), x(1 / 2) + 1], fade: [x(1) - 1, x(1)] } }) },
  // ...or its last bar goes round and sinks away.
  { name: "repeater", bars: 4, steady: 4, drops: [3, 10], worth: 100, scaled: true, genres: [RAP, SOUL], needs: "remix",
    plan: ({ x, y }) => ({
      curves: { volume: stop(x(1)), nextVolume: [[y(0), 0.3162, 0.5], [y(3 / 4), 1]] },
      remix: {
        current: { repeater: { from: x(1 / 2), to: x(1), beats: [[x(1 / 2), 2]] }, filters: [filter(x(0.525), "low", [[x(0.525), 20000, -2], [x(1), 20]])] },
        next: { filters: [filter(y(0), "high", [[y(0), 2000, -2], [y(3 / 4), 20]])] },
      } }) },
  // Dance: two beats go round, chopped, thinned out and swept...
  { name: "repeater and gate", bars: 8, steady: 16, step: 8, firstPart: 18, worth: 17, even: true, far: false, genres: [DANCE],
    needs: "remix", plan: ({ x, y }) => ({
      curves: { volume: stop(x(1)), nextVolume: [[y(0), 0.2239], [y(1 / 2), 1]] },
      remix: {
        current: {
          repeater: { from: x(1 / 4), to: x(1), beats: [[x(1 / 4), 2]] },
          filters: [filter(x(9 / 32), "high", [[x(1 / 4), 20, -2], [x(5 / 8), 1031]]),
            filter(x(17 / 64), "low", [[x(17 / 64), 20000, -2], [x(3 / 8), 2375], [x(7 / 8), 20]])],
          gate: { from: x(3 / 8), beats: 1, depth: [[x(1 / 4), 0, -2], [x(1), 1]] },
          delay: { from: x(3 / 8), beats: 0.75, feedback: 0.5, level: [[x(5 / 8), 0, -2], [x(7 / 8), 0.5]] },
          flanger: { from: x(1 / 2), beats: 16, feedback: 0.5, depth: 0.3, center: 0.5, mix: [[x(1 / 2), 0, -2], [x(1), 0.63]] },
          reverb: { from: x(1 / 2), seconds: 18, level: 0.815, send: [[x(1 / 2), 0, -2], [x(3 / 4), 1]] },
        },
        next: { filters: [filter(y(0), "high", [[y(0), 1730, -2], [y(1 / 2), 20]]), filter(y(0), "low", [[y(0), 20, 4], [y(1 / 2), 20000]])] },
      } }) },
  // ...or, in one key, a bar goes round and is rolled ever shorter into the drop.
  { name: "roll", bars: 18, least: 14, steady: 16, past: 2, step: 8, nextPast: 2, firstPart: 18, fromStart: true, until: 90, worth: 100, far: false,
    genres: [DANCE], keys: "same", needs: "remix", plan: ({ x, y }) => ({
      curves: { volume: stop(x(1)), nextVolume: [[y(0), 0], [y(4 / 9), 0.4467], [y(7 / 9), 1]] },
      remix: {
        current: {
          filters: [filter(x(0.45), "high", [[x(0.45), 20, -2], [x(8 / 9), 1000]]),
            filter(x(5 / 9), "low", [[x(5 / 6), 20000, -2], [x(31 / 36), 2111, -2], [x(8 / 9), 20]], [[x(31 / 36), 0], [x(31 / 36) + 0.001, 0.3]])],
          repeater: { from: x(4 / 9), to: x(8 / 9), beats: [[x(4 / 9), 4], [x(2 / 3), 2], [x(7 / 9), 1], [x(5 / 6), 0.5], [x(31 / 36), 0.25]] },
          reverb: { from: x(23 / 36), seconds: 6, level: 0.7, send: [[x(2 / 3), 0, -2], [x(7 / 9), 0.56]] },
          flanger: { from: x(2 / 3), beats: 16, feedback: 0.52, depth: 0.32, center: 0.51, mix: [[x(0.672), 0, -2], [x(5 / 6), 0.45]] },
        },
        next: {
          filters: [filter(y(0), "high", [[y(0), 1250, -2], [y(2 / 9), 950, -2], [y(7 / 18), 200, -2], [y(5 / 9), 20]], [[y(0), 0.3]]),
            filter(y(0), "low", [[y(0), 70, -2], [y(4 / 9), 1600, -2], [y(8 / 9), 20000]])],
        },
      } }) },
];

const filter = (from, type, hertz, resonance) => ({ from, type, hertz, ...(resonance && { resonance }) });
const stop = (at) => [[at - POP_BREAK_S, 1], [at, 0]];

// Each song through its own filter: the current one darkens from a share of the mix to another while the next one, thin
// and dark at first, opens.
function filterPlan({ x, y, edge }, open, shut) {
  return { curves: {
    volume: [[x(shut) - BEAT_EDGE_S, 1], [x(shut), 0]],
    nextVolume: [[y(open), 0], [y(open) + edge, 1]],
    lowPass: [[x(open), 20000, -2], [x(shut), 200]],
    nextHighPass: [[y(open), 20000, -2], [y(shut), 10]],
    nextLowPass: [[y(open), 1200, 4], [y(shut), 20000]],
  } };
}

// The bars of the next song to bring it in over in a style, `length` of them or fewer at its start, around its best drop;
// null when there is none.
function regionOf(song, structure, curve, style, { length, span, fits }) {
  const { bars, sections, first } = structure;
  const until = Math.min(style.until ?? BEAT_UNTIL_S, (song.duration - BEAT_SPARE_S) / 2);
  let best = null;
  for (const section of sections) {
    if (bars[Math.max(0, section - PHRASE_BARS)] > until) break;
    const drop = bars.indexOf(nearestPhrase(structure, bars[section]));
    if (style.firstPart && drop <= first && first < style.firstPart) continue;
    if (style.drops && (drop < style.drops[0] || drop > style.drops[1])) continue;
    const last = drop + (style.nextPast ?? 0) * span;
    // The short styles take fewer bars where the drop comes early; the dance ones never do.
    const start = style.drops ? last - Math.min(length, drop) : Math.max(0, last - length);
    if (style.whole && drop < length || style.step && last < length + (style.nextPast ?? 0) * span || style.drops && drop <= length / 2) continue;
    const [from, to] = [barAt(structure, start), barAt(structure, last)];
    if (!(to <= until) || !(last > start) ||
        steadyFrom(structure, drop, style.steady) > Math.max(style.whole ? drop - length : style.drops ? 0 : start, drop - style.steady)) continue;
    // How much louder it is from the drop on than before it, over as long.
    const turn = style.partly ? to : bars[drop];
    const wide = style.fromStart ? turn - from : to - from;
    const heard = style.even ? 1 : meanBetween(curve, Math.max(bars[0], turn - wide), turn) / meanBetween(curve, turn, turn + wide);
    const before = bars[Math.floor(start) - (style.fromStart ? 0 : 1)] ?? 0;
    const sung = sungSpans(song).some(([at]) => at < before - 0.02);
    const score = style.worth * (style.scaled ? (last - start) / length : 1) * heard * (sung ? SUNG_ALREADY : 1) - BEAT_LATE * from;
    if (!(score <= best?.score) && fits({ from, to, bars: last - start })) best = { from, to, bars: last - start, score };
  }
  return best;
}

// Whether both singers are heard at one point of a mix: anything Apple hears of a voice above "very-low".
function singTogether(a, b, from, to, region) {
  const sung = (song, start, end) => (song.analysis?.vocalActivity ?? []).filter((span) => span.strength !== "very-low")
    .map((span) => [span.startInMilliseconds, span.endInMilliseconds].map((ms) => Math.min(1, Math.max(0, (ms / 1000 - start) / (end - start)))));
  const next = sung(b, region.from, region.to);
  return sung(a, from, to).some(([x, y]) => next.some(([z, w]) => Math.min(y, w) - Math.max(x, z) > 1e-6));
}

// The best a style offers for two songs: the best drop, and of two as good the later end. Null when it does not suit them.
function beatOffer(style, a, b, pair, options) {
  const { curveA, curveB, partsA, partsB, keptA, keptB, barB, rate } = pair;
  const both = (genres) => [a, b].every((song) => genresOf(song).flat().some((id) => genres.includes(id)));
  if (style.needs && !options.can.has(style.needs)) return null;
  if (style.genres && !both(style.genres)) return null;
  if (style.partly && options.can.has("echo-fade") && both([POP])) return null;
  if (style.keys && !keysAgree(a, b, style.keys)) return null;
  const phrases = phrasesOf(a, partsA, curveA, { length: style.bars, least: style.least ?? style.bars, steady: style.steady, past: style.past,
    step: style.step, ends: style.ends, room: endRoom(options, rate === 1 ? 2 : rate), earliest: options.earliest });
  let best = null;
  for (const { from, to, count } of phrases) {
    const { span } = tempoMatch((to - from) / count, barB);  // bars of the next song to one of the current one
    if (to - from > LONGEST_S || !(meanBetween(curveA, from, to) >= (style.above ?? -Infinity))) continue;
    const tempoOf = (kept, start, end) => kept.find((stretch) => stretch.to > (start + end) / 2 && stretch.from < (start + end) / 2)?.tempo;
    const fits = (region) => {
      const speed = speedOf(from, to, count, region, span);
      if (!speedsPlay(speed) || style.apart && singTogether(a, b, from, to, region)) return false;
      if ((style.apart || style.step) && nearness((to - from) / (region.to - region.from)) < BEAT_CLOSE) return false;
      const [tempoA, tempoB] = [tempoOf(keptA, from, to), tempoOf(keptB, region.from, region.to)];
      const gap = tempoA && tempoB ? tempoGap(tempoA, tempoB) : nearness(speed);
      return style.far === undefined || gap >= BEAT_FAR && style.far === gap < BEAT_CLOSE;
    };
    const region = regionOf(b, partsB, curveB, style, { length: count * span, span, fits });
    const score = region ? region.score + BEAT_LATE * from : -Infinity;
    if (region && !(score <= best?.score)) best = { style, from, to, count, region, score, speed: speedOf(from, to, count, region, span) };
  }
  return best;
}

// The current song's speed that lays its bars on the next one's, whatever either is short of.
const speedOf = (from, to, count, region, span) => (to - from) / count * region.bars / span / (region.to - region.from);

// How near a speed is to 1, from 0 to 1.
const nearness = (speed) => Math.min(speed, 1 / speed);

// The kernel's 0.7 to 1.4, over bars that are never quite even.
const speedsPlay = (speed) => speed > 0.71 && speed < 1.39;

// Two songs on one beat, from the current one's tempo to the next one's, in one of Apple's styles that suit them: drawn by
// their scores, always the same one for the same two songs.
function beatMixOf(a, b, options) {
  const pair = beatPair(a, b, options);
  const offers = pair ? APPLE_STYLES.map((style) => beatOffer(style, a, b, pair, options)).filter(Boolean) : [];
  if (!offers.length) return null;
  offers.sort((x, y) => y.score - x.score);
  let left = (pairHash(`${a.id ?? a.attributes?.name ?? ""}|${b.id ?? b.attributes?.name ?? ""}|beat`) + 0.5) / 4294967296 *
             offers.reduce((sum, offer) => sum + offer.score, 0);
  const drawn = offers.find((offer) => (left -= offer.score) <= 0) ?? offers[0];
  const { style, from, to, count, region, speed } = offers.find((offer) => offer.style.name === options.prefer) ?? drawn;
  const x = (share) => from + (to - from) * share;
  const tempo = Math.round(2 * 240 * count / (to - from)) / 2;
  const ends = x(style.ends ?? 1);
  const y = (share) => Math.min(ends, from + (region.to - region.from) * share * speed);  // the same of the next song's bars
  const { remix, ...plan } = style.plan({ x, y, tempo, beat: (to - from) / count / 4, slowed: (share) => 1 + (speed - 1) * share, edge: BEAT_EDGE_S * speed, nextSecond: speed });
  return { kind: "glide", style: style.name, bars: count * (style.ends ?? 1), plan: { bStart: region.from, keys: [[from, 1, 0], [ends, 0, 1]], rate: speed,
    glideTo: x(style.glides ?? style.ends ?? 1), ...plan, ...(remix && { remix: { tempo, ...remix } }) } };
}

// The downbeats of Apple's structure of a song, which of them start a section, and the first one from which whole phrases
// lead to the first two sections that are whole phrases apart; null without two sections, or when the structure runs past the song.
function sectionsOf(song) {
  const { score, timeInSeconds: times } = song.structure?.videoEvents ?? {};
  if (!Array.isArray(score) || !Array.isArray(times) || !(times.at(-1) <= song.duration)) return null;
  const down = times.map((_, i) => i).filter((i) => score[i] >= DOWNBEAT_SCORE);
  const sections = down.flatMap((i, bar) => (score[i] >= SECTION_SCORE ? [bar] : []));
  if (sections.length < 2) return null;
  const steady = sections.findIndex((bar, i) => i > 0 && (bar - sections[i - 1]) % PHRASE_BARS === 0);
  const first = sections[0] + (steady < 0 ? 0 : sections[steady] - sections[0]) % PHRASE_BARS;
  const bars = down.map((i) => times[i]);
  const lengths = bars.slice(1).map((time, bar) => (time - bars[bar]) / 4);  // a beat's, in each bar
  return { bars, beats: times.slice(down[0]), sections, first, lengths, owns: new Map() };
}

// The start of the phrase nearest to `time`, the later of two as near.
function nearestPhrase({ bars, first }, time) {
  let best = bars[first];
  for (let bar = first; bar < bars.length; bar += PHRASE_BARS) {
    if (Math.abs(bars[bar] - time) <= Math.abs(best - time) + 0.0005) best = bars[bar];
  }
  return best;
}

const meanOf = (values) => values.reduce((sum, value) => sum + value, 0) / values.length;

// How fast a curve rises along its regression line, in dB a second.
function slopeOf(values) {
  const [middle, mean] = [(values.length - 1) / 2, meanOf(values)];
  return values.reduce((sum, db, i) => sum + (i - middle) * (db - mean), 0) /
         values.reduce((sum, _, i) => sum + (i - middle) ** 2, 0) / CURVE_STEP_S;
}

// Where the last section of a song starts to fall, when it does nothing but fall to the end, and how long that section
// sounds; null when it does not.
function fallStart(song, structure, curve) {
  const phrase = nearestPhrase(structure, structure.bars[structure.sections.at(-1)]);
  const from = Math.ceil(phrase / CURVE_STEP_S) + 1;
  const end = curve.slice(from);
  if (end.length < 2 || from < FALL_WEIGHTS.length) return null;
  const peak = end.indexOf(Math.max(...end));
  const falls = end.every((db, i) => i === 0 || (i <= peak ? db >= end[i - 1] : db <= end[i - 1]));
  if (!(slopeOf(end) <= -FADE_DB_S + 1e-6) || !falls) return null;
  const falling = (i) => FALL_WEIGHTS.reduce((sum, weight, back) =>
    sum + weight * ((curve[from + i + 1 - back] ?? curve.at(-1)) - (curve[from + i - back] ?? curve.at(-1))), 0);
  let at = peak;
  while (at < end.length - 1 && falling(at) > -FADE_DB_S * CURVE_STEP_S + 1e-6) at++;
  const lastSound = curve.findLastIndex((db) => db > HEARD_DB);
  return { at: phrase + at * CURVE_STEP_S, soundS: lastSound * CURVE_STEP_S - Math.ceil(phrase / CURVE_STEP_S) * CURVE_STEP_S };
}

// Where the next song starts under a mix of `length` seconds, and whether it is to come in slowly (an intro that does
// not rise by itself); null when its first section does not stand out from what comes before it.
function introStart(structure, curve, length) {
  const { bars, sections, first } = structure;
  const section = bars[first];
  const next = sections.find((bar) => bar > first);
  if (next === undefined) return null;
  const split = Math.max(1, Math.ceil(section / CURVE_STEP_S));
  const until = Math.ceil(nearestPhrase(structure, bars[next]) / CURVE_STEP_S);
  if (!(until > split) || meanOf(curve.slice(split, until)) - meanOf(curve.slice(0, split)) < RISE_DB) return null;
  const back = [INTRO_BARS, 1].map((n) => first - n).find((bar) => bar >= 0 && section - bars[bar] <= length);
  const from = back === undefined ? 0 : bars[back];
  const heard = Math.max(0, curve.findIndex((db, i) => i >= Math.floor(from / CURVE_STEP_S) && db > HEARD_DB));
  const lead = curve.slice(Math.max(0, curve.findIndex((db) => db > HEARD_DB)), Math.floor(section / CURVE_STEP_S) + 1);
  const rises = lead.length > 1 && slopeOf(lead) >= INTRO_RISE_DB_S &&
                lead.every((db, i) => i === 0 || db >= lead[i - 1] - INTRO_DIP_DB);
  return { bStart: Math.max(from, heard * CURVE_STEP_S), intro: !rises };
}

// The last section of the current song whole, over the next one from its start or the bars before its first section.
// An ending that is soon silent goes into a reverb, with a kernel that has it ("reverb"; stereo only).
function smartMix(a, b, options) {
  const [curveA, curveB] = [loudnessOf(a)?.curve, loudnessOf(b)?.curve];
  const [partsA, partsB] = [sectionsOf(a), sectionsOf(b)];
  if (!curveA || !curveB || !partsA || !partsB || [a, b].some((song) => genreRule(song) === "out")) return null;
  const ending = fallStart(a, partsA, curveA);
  if (!ending) return null;
  const { at, soundS } = ending;
  if (a.duration - endRoom(options) - at > LONGEST_S) return null;
  const into = introStart(partsB, curveB, Math.max(SMART_LEAST_S, a.duration - at));
  const latest = a.duration - endRoom(options);
  if (!into || !(at > options.earliest) || !(into.bStart + latest - at < b.duration)) return null;
  const inS = Math.min(into.intro ? INTRO_IN_S : RING_IN_S, latest - RING_OUT_S - at);
  if (inS < RING_IN_S) return null;
  const rise = into.intro ? [0.25, 0.5, 0.75].map((x) => [at + x * inS, 1, Math.sqrt(x)]) : [];
  const plan = { bStart: into.bStart, keys: [
    [at, 1, 0], ...rise, [at + inS, 1, 1], [latest - RING_OUT_S, 1, 1], [latest, 0, 1]] };
  if (soundS < REVERB_UNDER_S && options.can.has("reverb") && !inAtmos(a, options.atmosPlays)) {
    const to = Math.min(at + REVERB_IN_S, latest);
    plan.reverb = { from: at, to, send: REVERB_SEND * (to - at) / REVERB_IN_S };
  }
  return { kind: "smart", bars: 0, plan };
}

// The current song left to ring under the next one (RING_DB). Null without Apple's loudness curves or the room.
function ringMix(a, b, options) {
  const [curveA, curveB] = [loudnessOf(a)?.curve, loudnessOf(b)?.curve];
  if (!curveA || !curveB) return null;
  const latest = a.duration - endRoom(options);
  const last = curveA.length - 1;
  const trusted = Math.abs(last * CURVE_STEP_S - a.duration) < CURVE_OFF_S;
  const quiet = Math.min(curveA.findLastIndex((db) => db > RING_DB) + 1, last);
  const wanted = trusted ? Math.max(quiet, Math.ceil((a.duration - RING_MOST_S) / CURVE_STEP_S)) * CURVE_STEP_S
                         : a.duration - FALLBACK_S;
  const at = Math.min(wanted, latest - RING_OUT_S - RING_IN_S);
  const bStart = trusted ? Math.max(0, curveB.findIndex((db) => db > SOUND_DB)) * CURVE_STEP_S : 0;
  if (!(at > options.earliest) || !(bStart + latest - at < b.duration)) return null;
  const keys = trusted ? [[at, 1, 0], [at + RING_IN_S, 1, 1], [latest - RING_OUT_S, 1, 1], [latest, 0, 1]]
                       : [[at, 1, 0], [latest, 0, 1]];
  return { kind: "ring", bars: 0, plan: { bStart, keys } };
}

// Whether two songs have an artist in common: a guest changes the name of one song of an album ("A", "A & B").
function shareArtist(x, y) {
  if (x === y) return true;
  const names = (artist) => (artist ?? "").toLowerCase().split(/\s*(?:,|&|\bfeat\.|\bft\.)\s*/).filter(Boolean);
  const others = names(y);
  return names(x).some((name) => others.includes(name));
}

function sameAlbumInOrder(a, b) {
  const x = a.attributes ?? {};
  const y = b.attributes ?? {};
  return Boolean(x.albumName) && x.albumName === y.albumName && shareArtist(x.artistName, y.artistName) &&
    (y.discNumber ?? 1) === (x.discNumber ?? 1) && y.trackNumber === (x.trackNumber ?? -1) + 1;
}

function noMixGenre(song) {
  return (song.attributes?.genres ?? []).some(([id]) => id === CLASSICAL) ||
    (song.attributes?.genreNames ?? []).some((genre) => NO_MIX_GENRES.has(genre));
}

// Seconds of the current song a mix must leave after it: the kernel's second player, ahead of what is heard, is paused
// that long before the song's end, and the stretch of a song played at another speed reads a little further. In Dolby
// Atmos it cannot be paused, and the mix must be over before it reaches the end.
function endRoom(options, rate = 1) {
  return END_ROOM_S + (options.atmosA ? ATMOS_ROOM_S : 0) + (rate === 1 ? 0 : STRETCH_ROOM_S);
}

// A crossfade on the music itself: the next song, from where it is first heard, comes in under the current song's
// last seconds and is at full once the current one has faded to nothing. When the current song fades out by itself,
// the next one is nearly full when that fade begins, so no hole opens between them; a next song with a quiet intro
// plays it under that fade, its drop landing where the fade has taken the current song away.
function crossfade(a, b, spanA, spanB, options) {
  const aEnd = Math.min(a.duration - endRoom(options), spanA.silent);
  const fade = aEnd - spanA.end;
  const wanted = fade > 0.5 ? fade + 1 : CROSSFADE_S;
  const length = Math.min(options.maxSeconds, MAX_CROSSFADE_S, Math.max(MIN_CROSSFADE_S, wanted));
  const aStart = aEnd - length;
  const bStart = fadeEntry(a, b, spanA, spanB, aStart, aEnd);
  if (!(aStart > options.earliest) || !(bStart + length < b.duration)) return null;
  // Filtered, the next song comes in muffled and opens up, fully once the current one fades by itself.
  const sweep = options.can.has("filter") ? FADE_SWEEP : 0;
  const key = (at, x, y, thin, muffled) => (sweep ? [at, x, y, 1, 1, thin * sweep, muffled * sweep] : [at, x, y]);
  const keys = fade > 0.5 && spanA.end - aStart >= 1
    ? [key(aStart, 1, 0, 0, 1), key(spanA.end, 1, OVER_FADE_GAIN, 0.5, 0), key(aEnd, 0, 1, 1, 0)]
    : [key(aStart, 1, 0, 0, 1), key(aEnd, 0, 1, 1, 0)];
  // Sing's light filter turns the voice down on a stereo stream: a song in Dolby Atmos is left as it is.
  const turned = options.can.has("voice-out") && !options.atmosA && vocalShare(a, aStart, aEnd) >= VOICE_OUT_SUNG;
  const voiceOut = { from: aStart, to: aStart + length * VOICE_OUT_PART, keep: VOICE_OUT_KEEP };
  return { kind: "crossfade", bars: 0, plan: { bStart, keys, ...(turned ? { voiceOut } : {}) } };
}

// Where a crossfade starts the next song: where it is first heard, or, for a quiet intro (24/11: seven seconds 17 dB
// down under the current song's fade left four of near silence), so that its drop lands as that fade takes the
// current song FADED_DB down.
function fadeEntry(a, b, spanA, spanB, aStart, aEnd) {
  const full = fullFrom(b);
  if (full - spanB.sound < QUIET_INTRO_S || full > b.duration / 4) return spanB.sound;
  const gone = fadedBy(a, spanA.end, aEnd);
  // Already that far down where the crossfade starts (a long fade, the crossfade capped): the drop lands there.
  return gone === null ? spanB.sound : Math.max(spanB.sound, full - Math.max(0, gone - aStart));
}

// When the current song's own fade has taken it FADED_DB below its loudness, between `from` and `to`; null without
// Apple's curve or when it has not by then.
function fadedBy(song, from, to) {
  const loudness = loudnessOf(song);
  if (!loudness) return null;
  const { curve, step, loud } = loudness;
  for (let i = Math.max(0, Math.ceil(from / step)); i < curve.length && i * step <= to; i++) {
    if (curve[i] < loud - FADED_DB) return i * step;
  }
  return null;
}

// Dolby Atmos goes out as spatial objects, which only a kernel with the "atmos" feature mixes. Apple's player says
// what a song plays in only once it has started (`atmos`); before that the catalog says whether it has an Atmos
// version, and `atmosPlays` whether such songs were seen to play in it here (unknown counts as yes).
function inAtmos(song, atmosPlays) {
  if (typeof song.atmos === "boolean") return song.atmos;
  return atmosPlays !== false && (song.attributes?.audioTraits ?? []).includes("atmos");
}

// The mix from song `a` into song `b`, Apple's own where one suits them, else a crossfade; or why there is none. A song:
// { duration, analysis, structure, attributes, unknown }, where all but the duration may be missing; `unknown` for a
// catalog song whose entry could not be read, which may follow the other on an album. options: { style, maxSeconds,
// albums, earliest (A's earliest start), can }, the last being what the kernel plays beyond volumes, lows and speed
// (Ampify.automix.state().features).
function planMix(a, b, given) {
  const can = given.can ?? new Set();
  const options = { ...given, can, atmosA: inAtmos(a, given.atmosPlays) };
  if (options.style === "Off") return { kind: "none", why: "off" };
  if (!can.has("atmos")) {
    if (options.atmosA) return { kind: "none", why: "this song plays in Dolby Atmos" };
    if (inAtmos(b, options.atmosPlays)) return { kind: "none", why: "it plays in Dolby Atmos" };
  }
  if (options.albums && sameAlbumInOrder(a, b)) return { kind: "none", why: "the next song of the same album" };
  if (options.albums && (a.unknown || b.unknown)) {
    return { kind: "none", why: "Apple's catalog could not say whether they follow each other on an album" };
  }
  if (noMixGenre(a) || noMixGenre(b)) return { kind: "none", why: "classical music or speech" };
  const onlyFades = options.style === "Crossfade only";
  const mix = onlyFades ? null : appleMix(a, b, options);
  if (mix) return mix;
  const fade = crossfade(a, b, musicalSpan(a), musicalSpan(b), options);
  if (!fade) return { kind: "none", why: "no room for a mix" };
  return { ...fade, why: onlyFades ? "" : crossfadeWhy(a, b) };
}

// Why a crossfade rather than one of Apple's mixes, for the log.
function crossfadeWhy(a, b) {
  return loudnessOf(a) && loudnessOf(b) ? "no room for Apple's mixes" : "Apple gives one of them no loudness curve";
}

// ---- Apple's catalog: who the songs are and their analysis

let tokenPromise = null;

// The token of Apple's web player, as music.apple.com hands it to every visitor. Kept a few days.
async function webToken() {
  const saved = Ampify.storage.get("token", null);
  if (saved && Date.now() - saved.at < TOKEN_MAX_AGE_MS) return saved.value;
  const page = await Ampify.http.get("https://music.apple.com/us/browse");
  const script = /\/assets\/index[~-][\w.-]+\.js/.exec(page.text ?? "");
  if (!script) throw new Error(`Apple's web page has no player script (status ${page.status})`);
  const code = await Ampify.http.get(`https://music.apple.com${script[0]}`);
  const token = /"(eyJ[\w-]+\.[\w-]+\.[\w-]+)"/.exec(code.text ?? "");
  if (!token) throw new Error(`no token in Apple's player script (status ${code.status})`);
  Ampify.storage.set("token", { value: token[1], at: Date.now() });
  return token[1];
}

function token() {
  if (!tokenPromise) tokenPromise = webToken().finally(() => { tokenPromise = null; });
  return tokenPromise;
}

// Apple numbers its stores; the catalog wants their country codes.
const STORES = {
  143441: "us", 143442: "fr", 143443: "de", 143444: "gb", 143445: "at", 143446: "be", 143447: "fi", 143448: "gr",
  143449: "ie", 143450: "it", 143451: "lu", 143452: "nl", 143453: "pt", 143454: "es", 143455: "ca", 143456: "se",
  143457: "no", 143458: "dk", 143459: "ch", 143460: "au", 143461: "nz", 143462: "jp", 143463: "hk", 143464: "sg",
  143465: "cn", 143466: "kr", 143467: "in", 143468: "mx", 143469: "ru", 143470: "tw", 143478: "pl", 143480: "tr",
  143503: "br", 143505: "ar",
};

function storefronts(song) {
  const local = Ampify.storefront ?? (Ampify.locale ?? "").split("-")[1]?.toLowerCase();
  return [...new Set([STORES[song.storefront], local, "us"].filter(Boolean))];
}

const songs = new Map();  // catalog id -> Promise<{ attributes, analysis, structure } | null>

// The song in the first store that has it, or null when none does. Any other answer (no network, a refused token,
// a busy server) throws, so that the song is asked again later instead of staying without its analysis.
async function fetchSong(id, places) {
  for (const place of places) {
    const url = `https://amp-api.music.apple.com/v1/catalog/${place}/songs/${id}` +
      "?include=audio-analysis,flexml-analysis,genres&extend[audio-analysis]=fades,loudnessCurve";
    const headers = { authorization: `Bearer ${await token()}`, origin: "https://music.apple.com" };
    const reply = await Ampify.http.get(url, { headers });
    if (reply.status === 404) continue;
    if (reply.status !== 200) {
      if (reply.status === 401 || reply.status === 403) Ampify.storage.remove("token");
      throw new Error(`Apple's catalog answered ${reply.status}`);
    }
    const item = JSON.parse(reply.text).data?.[0];
    if (!item) continue;
    const part = (name) => item.relationships?.[name]?.data?.[0]?.attributes ?? null;
    // Each genre's id with that of the one it belongs to.
    const genres = item.relationships?.genres?.data?.map(({ id, attributes }) => [id, attributes?.parentId]);
    return { attributes: { ...item.attributes, ...(genres && { genres }) }, analysis: part("audio-analysis"), structure: part("flexml-analysis") };
  }
  return null;
}

// A song's catalog entry, kept on disk once read (Ampify.cache), so that the songs heard before mix without a network
// or when Apple's catalog is slow (issue #15). Only what the plan reads is kept; a new CACHE_FORMAT drops older files.
const CACHE_FORMAT = 1;
const KEPT_ATTRIBUTES = ["name", "albumName", "artistName", "discNumber", "trackNumber", "genreNames", "genres", "audioTraits"];

function cacheKey(id) {
  return `song:${id}`;
}

function keptSong(id) {
  if (typeof Ampify.cache?.get !== "function") return null;
  const kept = Ampify.cache.get(cacheKey(id), null);
  return kept?.format === CACHE_FORMAT && kept.song ? kept.song : null;
}

function keepSong(id, found) {
  // Without its analysis yet (a new release), the song is asked again next time rather than kept short of it.
  if (!found?.analysis || typeof Ampify.cache?.set !== "function") return;
  const attributes = Object.fromEntries(KEPT_ATTRIBUTES.filter((name) => name in found.attributes)
    .map((name) => [name, found.attributes[name]]));
  try {
    Ampify.cache.set(cacheKey(id), { format: CACHE_FORMAT, song: { ...found, attributes } });
  } catch (error) {
    Ampify.log(`A song's analysis could not be kept: ${error.message ?? error}`);
  }
}

// Apple's player numbers a song from the user's own files 0: it has no catalog entry, and the kernel mixes into none.
function fromCatalog(song) {
  return Boolean(song.id) && song.id !== "0";
}

function catalogSong(song) {
  if (!fromCatalog(song)) return Promise.resolve(null);
  if (!songs.has(song.id)) {
    const kept = keptSong(song.id);
    const whole = kept?.attributes?.genres;  // one kept without genres is asked again, and used as it is when that fails
    const fresh = whole ? null : fetchSong(song.id, storefronts(song));
    fresh?.then((found) => keepSong(song.id, found), () => songs.delete(song.id));
    const asked = whole ? Promise.resolve(kept) : fresh.then((found) => (found?.analysis ? found : kept ?? found), (error) => {
      if (kept) return kept;
      throw error;
    });
    songs.set(song.id, asked);
    while (songs.size > 24) songs.delete(songs.keys().next().value);
  }
  return songs.get(song.id);
}

// ---- following the queue

let decidedFor = "";   // current and next song a decision was made for
let decision = null;   // { plan, kind, bars, title, sent, tries }
let retryAt = 0;       // no new decision before this time (Date.now()), after the catalog failed
let failures = { key: "", count: 0 };

// What the next song plays in is known once Apple's player has loaded it, often after the decision: it is made again
// then, so that a guess of Dolby Atmos (inAtmos) does not cost a mix where the song plays in stereo.
// Only what was once known counts: the answer goes back to unknown while Apple's player reloads the song.
const nextAtmos = { name: "", atmos: undefined };
function keyOf(state) {
  if (state.next.name !== nextAtmos.name) Object.assign(nextAtmos, { name: state.next.name, atmos: undefined });
  if (typeof state.next.atmos === "boolean") nextAtmos.atmos = state.next.atmos;
  return `${state.current.name}\n${state.next.name}\n${nextAtmos.atmos}`;
}

// A song moved is decided anew: taken back, there may be room again for a mix it was too late for; moved forward past
// its mix, there may be room for another one before its end. So is the next round of one that repeats, its own next song,
// whose key stays the same.
const MOVED_S = 5;
let lastTime = 0;
function wasMoved(state) {
  if (!(state.current.time > 0)) return false;  // also what the kernel gives while Apple's player has no clock
  const moved = Math.abs(state.current.time - lastTime) > MOVED_S;
  lastTime = state.current.time;
  return moved;
}

function minutes(time) {
  const whole = Math.max(0, Math.round(time));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

// Whether the songs that have a Dolby Atmos version play in it on this PC: learnt from each one Apple's player plays,
// and kept, since the answer only changes with a setting of Apple Music or of Windows.
const atmosVersions = new Map();  // song name -> its catalog entry has a Dolby Atmos version
let atmosPlays;                   // true, false, or null while no such song was seen; undefined until read
let stereoAsked = false;          // Apple's player is asked for the songs' stereo versions

// Songs with a Dolby Atmos version are asked for in stereo, so that they mix too (the "stereo" setting). Asked at
// every look: the kernel acts only on a change, and on a song playing in Dolby Atmos only once a stereo one plays or
// Apple Music starts playing again (a song is never switched under way). An Ampify without it leaves Atmos as it is.
function askStereo() {
  if (typeof Ampify.automix.preferStereo !== "function") return;
  const want = Ampify.config.get("style") !== "Off" && Ampify.config.get("stereo") === true;
  Ampify.automix.preferStereo(want);
  if (want === stereoAsked) return;
  stereoAsked = want;
  Ampify.log(want ? "Songs with a Dolby Atmos version are asked for in stereo, to mix them"
                  : "Dolby Atmos left to Apple Music's choice");
}

function knownAtmosPlays() {
  if (atmosPlays === undefined) atmosPlays = Ampify.storage.get("atmosPlays", null);
  return atmosPlays;
}

// True when the song taught something new. Nothing is learnt while the stereo versions are asked for: what they play
// in then says nothing of what they play in without it.
function learnAtmos(song) {
  if (stereoAsked) return false;
  if (typeof song.atmos !== "boolean" || !atmosVersions.get(song.name) || song.atmos === knownAtmosPlays()) return false;
  atmosPlays = song.atmos;
  Ampify.storage.set("atmosPlays", atmosPlays);
  return true;
}

function options(state) {
  return {
    style: Ampify.config.get("style"),
    maxSeconds: Ampify.config.get("longest"),
    albums: Ampify.config.get("albums"),
    earliest: state.current.time + LATEST_S + 1,
    atmosPlays: knownAtmosPlays(),
    can: new Set(Array.isArray(state.features) ? state.features : []),
  };
}

// Both songs' analysis; a failed request throws so that check() asks again later, until the last try, after which
// the songs are planned without it.
async function analyses(state, key) {
  const results = await Promise.allSettled([catalogSong(state.current), catalogSong(state.next)]);
  const failed = results.find((result) => result.status === "rejected");
  if (failed) {
    if (failures.key !== key) failures = { key, count: 0 };
    if (++failures.count < MAX_FETCH_FAILURES) throw failed.reason;
    Ampify.log(`Apple's analysis could not be read (${failed.reason?.message ?? failed.reason}): mixing without it`);
  }
  return results.map((result) => (result.status === "fulfilled" ? result.value : null));
}

async function decide(state, key) {
  if (state.next.id === "0") {
    Ampify.log("No mix into the next song: it is not from Apple Music's catalog");
    decision = { plan: null };
    return;
  }
  const [infoA, infoB] = await analyses(state, key);
  if (key !== decidedFor) return;  // the queue moved on meanwhile
  const now = Ampify.automix.state();  // the time and lengths as they are after the wait
  if (!now.current || !now.next || keyOf(now) !== key) {
    decidedFor = "";  // the same two songs may be back at the next look
    return;
  }
  const song = (played, info) => ({ id: played.id || played.name, duration: played.duration, analysis: info?.analysis,
                                    structure: info?.structure, attributes: info?.attributes, atmos: played.atmos,
                                    unknown: !info && played.id !== "0" });
  const a = song(now.current, infoA);
  const b = song(now.next, infoB);
  if (atmosVersions.size > 8) atmosVersions.clear();
  for (const [played, info] of [[now.current, infoA], [now.next, infoB]]) {
    atmosVersions.set(played.name, (info?.attributes?.audioTraits ?? []).includes("atmos"));
  }
  learnAtmos(now.current);
  if (!(a.duration > 0) || !(b.duration > 0)) {
    decidedFor = "";  // a length Apple's player does not know yet: decided again at the next look
    return;
  }
  const result = planMix(a, b, options(now));
  const title = infoB?.attributes?.name ?? "the next song";
  if (!result.plan) {
    Ampify.log(`No mix into "${title}": ${result.why}`);
    decision = { plan: null };
    return;
  }
  decision = { ...result, title, plan: { next: now.next.name, ...result.plan }, sent: false, tries: 0 };
}

function check() {
  askStereo();
  const state = Ampify.automix.state();
  if (!state.available || !state.current || !state.next || !state.playing) return;
  if (wasMoved(state)) decidedFor = "";
  if (learnAtmos(state.current)) decidedFor = "";  // what was decided for the next song may no longer hold
  if (ACTIVE.includes(state.mix.phase)) return;
  const key = keyOf(state);
  if (key !== decidedFor) {
    if (Date.now() < retryAt) return;
    decidedFor = key;
    decision = null;
    decide(state, key).catch((error) => {
      Ampify.log(`AutoMix could not plan: ${error.message ?? error}`);
      if (decidedFor === key) decidedFor = "";
      retryAt = Date.now() + RETRY_MS;
    });
    return;
  }
  if (!decision?.plan) return;
  // The kernel takes the song over where its speed starts to move, before the mix itself.
  const lead = (decision.plan.rateFrom ?? decision.plan.keys[0][0]) - state.current.time;
  if (lead > PLAN_AHEAD_S || lead < LATEST_S) return;
  // A pause, a seek or a skip cancels a plan, and the kernel may refuse one for a passing reason: sent again once the
  // song is back before its mix, a few times at most.
  if ((decision.sent && state.mix.phase !== "failed") || decision.tries >= MAX_TRIES) return;
  decision.tries++;
  const result = Ampify.automix.schedule(decision.plan);
  decision.sent = result.ok;
  const kinds = {
    ring: "this song left to ring, the next one starting over it",
    smart: "this song's last section over the start of the next one",
    glide: `${decision.bars} bars from this song's tempo to the next one's, on one beat (${decision.style})`,
  };
  const what = kinds[decision.kind] ?? (decision.why ? `a crossfade (${decision.why})` : "a crossfade");
  Ampify.log(result.ok
    ? `Mix into "${decision.title}" at ${minutes(decision.plan.keys[0][0])}: ${what}, from its ${minutes(decision.plan.bStart)}`
    : `Mix into "${decision.title}" refused: ${result.reason}`);
}

if (typeof Ampify.automix?.state === "function" && Ampify.process === "engine") {
  const timer = setInterval(() => {
    try {
      check();
    } catch (error) {
      Ampify.log(`AutoMix: ${error.message ?? error}`);
    }
  }, CHECK_EVERY_MS);
  Ampify.onStop(() => {
    clearInterval(timer);
    Ampify.automix.cancel("AutoMix was switched off");
  });
}
