// AutoMix: each song flows into the next, as in a DJ set. Apple's own analysis of both songs (beats, bars, phrases,
// key, loudness, fades, vocals: the analysis Apple's AutoMix uses) picks where the next song comes in, at which bar of
// it, and how long the two play together. The kernel (Ampify.automix) brings the current song to the next one's tempo
// at its own pitch, keeps the two in step with a second player, sets both volumes, hands the bass from one to the
// other and filters both. Songs of one album that follow each other and classical music keep Apple's gapless playback.
// Songs that share a tempo mix as a DJ does, on the bar where the current song's phrase ends. With a kernel that has
// the crossover, both play at full volume while a falling cutoff hands the current song's sound to the next one's
// from the top down, its bass last, as Apple's AutoMix does; otherwise the next song's intro rises under the current
// song's last bars without its bass and drops in full, bass and all, on that bar, the current one gone within a bar.
// A song that stops on a hit is heard to its end, then the next one comes in at once, after a breath, or with the
// styles in a short crossfade under its last ring; a soft ending (a ballad, an acoustic or ambient end) is left to
// breathe the same way. Of songs that cannot share a tempo, the current one leaves on an echo at the end of a phrase,
// the next landing on the bar; a crossfade is left for songs without bars and for songs that fade out by themselves.
// A song that stops on a hit and shares the next one's tempo may loop one of its last bars while the next one comes
// in on the beat.

const CHECK_EVERY_MS = 1000;
const PLAN_AHEAD_S = 45;          // a plan is handed to the kernel once its mix is this close
const LATEST_S = 14;              // closer than this, the next song cannot be put in step in time
const MAX_TRIES = 3;               // a plan cancelled by a pause or a seek is sent again this many times at most
const RETRY_MS = 15000;            // Apple's catalog failed: asked again this much later...
const MAX_FETCH_FAILURES = 3;      // ...this many times, then the songs are planned without its analysis
const MAX_STRETCH = 0.08;         // the current song plays this much faster or slower at most to share a tempo
const NO_STRETCH = 0.002;         // tempos this close are left alone: the bars drift 20 ms at most over a long mix
const SHORT_ABOVE = 0.05;         // past this much stretch, or when the keys clash, a short mix
const SHORT_BARS = 4;
const MAX_BEAT_GAP_S = 0.025;     // two beats further apart than this are heard as two hits: the mix is not on the beat
const MS_SLACK_S = 0.002;         // Apple's times are rounded to the millisecond
const RAMP_S = 8;                 // the current song reaches its new speed over this long, before the mix
const MIN_RAMP_S = 4;
const END_ROOM_S = 0.4;           // the kernel wants 0.3 s of the current song after a mix...
const ATMOS_ROOM_S = 1.8;         // ...this much more after a song in Dolby Atmos, whose sound stops with it...
const STRETCH_ROOM_S = 0.3;       // ...and this much more after a stretched one
const DROP_DB = 4;                // the next song is in full where Apple's loudness curve comes this close to its
const DROP_HOLD_S = 3;            // loudness and stays there this long: the bar it drops on in a mix on the beat
const BUILD_BELOW_DB = 6;         // under the current song's last bars, the next song's music this far below its level
const MIN_BUILD_GAIN = 0.5;       // (a quiet intro is left as it is)...
const BUILD_PUSH = 1.25;          // ...a little louder by the drop,
const BUILD_MUFFLE = 0.5;         // muffled (2.8 kHz) as it comes in and open by the drop
const DROP_THIN = 0.6;            // the current song thins out to 300 Hz as it leaves after the drop
// The crossover, with a kernel that has it ("crossover" in its features): both songs at full volume, the next one
// through a high-pass and the current one through a low-pass at one cutoff, which comes down from the top to the
// bass evenly in Hz along the square of the time, as Apple's "filter high to low" does: the next song's highs come
// in first, its mids and its bass only near the end. The current song, muffled down to its bass by then, is cut
// within CROSS_CUT_S as the next one's bass lands on the bar.
const CROSS_TOP_HZ = 16000;
const CROSS_BASS_HZ = 150;
const CROSS_CUT_S = 0.3;
const CROSS_IN_BEATS = 2;         // the next song's rise to full volume, its very top only, at the crossover's start
const THIN_HZ = [2, 16000];      // the kernel's ranges (mix_deck.cpp): the next song's high-pass at 0 and at 1...
const MUFFLE_HZ = [20000, 30];    // ...and the current song's low-pass
const MAX_SWEEP_KEYS = 48;        // of the kernel's 64
const CROSS_HAND_S = 1.5;         // the crossover's last seconds, where the voices change hands...
const MAX_HAND_SINGING_S = 1;     // ...two singers at once longer than this there are heard as a clash
// The current song's singer turned down as it leaves (the kernel's "voice-out"), when sung over this share of the mix
// or more: over this part of the mix, down to this much of the voice.
const VOICE_OUT_SUNG = 0.1;
const VOICE_OUT_PART = 1 / 3;
const VOICE_OUT_KEEP = 0.3;
const HAND_STEP_S = 0.05;
const PHRASE_SCORE = 600;         // Apple's structure scores every beat: a phrase starts where it gives this or more
const NO_MELODY = 0.25;           // two songs under this melodicness have no keys to clash
const CROSSFADE_S = 6;
const MIN_CROSSFADE_S = 3;
const MAX_CROSSFADE_S = 12;
const OWN_FADE_S = 4;             // a song quiet for this long at its end fades out by itself; less is a last note dying
const SWAP_IN_S = 0.06;          // in a swap on a bar, the next song's intro needs at least this long to come in...
const SWAP_AHEAD_S = 0.02;        // ...and it is in full this long before the bar, so its first beat is heard whole
const SWAP_INTRO_GAIN = 0.6;      // the next song's intro, under the current song's last bar
const SWAP_OUT_GAIN = 0.7;        // the current song as the next one's first bar lands, then it fades out
const SWAP_TAIL_BARS = 0.75;      // the current song's fade after the bar: three quarters of a bar...
const MIN_SWAP_TAIL_S = 1;        // ...within these bounds (half a bar, 0.75 s to silence, was heard as a cut)
const MAX_SWAP_TAIL_S = 2;
const TAIL_STEP_S = 0.25;
const OVER_FADE_GAIN = 0.7;       // the next song's volume once the current one starts fading out by itself
const FADED_DB = 8;               // a song fading out by itself is as good as gone this far below its loudness (12 left
                                  // a second of near silence, 24/11)...
const QUIET_INTRO_S = 2;          // ...where a next song in full this long after its first sound brings its drop in
const QUIET_BELOW_DB = 18;        // this far below the song's loudness: silence or a fade, not the music
const FADE_SWEEP = 0.4;           // in a crossfade the next song comes in muffled (4 kHz), the current one leaves thin
                                  // (125 Hz)...
const ECHO_SWEEP = 0.6;           // ...and the current song thins out to 300 Hz over the bar it leaves on, in an echo
const ECHO_FEEDBACK = 0.5;        // each repeat of an echo half the one before
const ECHO_LEVEL = 1;             // with the styles, its first repeat against what was thrown (24/11: the kernel's own
                                  // 0.7 hid under the drop, 1.3 at 60 % a repeat was too loud and rang too long)
const ECHO_PEEK = [0.3, 0.5, 0.65]; // the next song creeping in, thin: its volume at the last bar, the half and the end
const ECHO_CREEP_S = 4.5;         // over two bars at most this long, else over the last one
const ECHO_MUFFLE = 0.25;         // the current song darkens to about 7 kHz over its last half bar, its echo still bright
const ECHO_RISE_MUFFLE = 0.5;     // without the crossover's filters, the next song creeps in muffled (about 2.8 kHz)
const ECHO_DELAY = [0.3, 0.8];    // seconds between repeats: a beat of the current song, doubled or halved into this
// A song that goes from its music to silence within one step of Apple's loudness curve stops on a hit, which rings on
// a little past where its loudness drops. Most songs end on a fade of one to four seconds instead (seen on Apple's
// French chart, 18/11/2026): a pause after each would sound like no AutoMix at all.
const ABRUPT_S = 0.6;
const HIT_RING_S = 0.3;
const COLD_BREATH_S = 0.12;       // after a hit, a next song that starts strong comes in after this...
const NATURAL_BREATH_S = 0.6;     // ...after this otherwise
const CUT_MARGIN_S = 0.1;         // a song left to its end still leaves Apple's player this much of it
const MIN_TRIM_S = 0.3;           // less silence than this to take away: Apple's gapless playback does as well
// A next song much louder at its start than the soft end it follows came in as a jump (24/11, 19 dB): it comes in
// muffled and low, and rises to full.
const NATURAL_JUMP_DB = 6;
const NATURAL_IN_GAIN = 0.3;
const NATURAL_IN_MUFFLE = 0.5;    // its low-pass at about 3 kHz, opening as it rises...
const NATURAL_IN_S = 1.5;         // ...over this long
const LEVEL_SPAN_S = 2;           // the seconds either side of the jump that are measured
// With the styles every natural end joins the next song in a short crossfade ("could have had a little crossfade",
// 24/11): the next song from its first sound, under the current song's last ring, muffled a little, in full after...
const JOIN_OVERLAP_S = 0.5;       // ...starting this long before that ring ends...
const JOIN_S = 1;                 // ...over this long (NATURAL_IN_S and NATURAL_IN_MUFFLE for a much louder next song)
const JOIN_MUFFLE = 0.3;          // its low-pass at about 6 kHz at first
const LOOP_ROOM_S = 1.1;          // the kernel wants the bar looped to end a second before the song does
const MAX_LOOP_BARS = 4;          // a bar played more often than this gets old
const LOOP_CANDIDATES = 4;        // the bar looped is one of the song's last four that can be
const LOOP_VOCALS = 0.2;          // and is sung over less than this, or the singer stutters
const MIN_LOOP_S = 0.2;           // the kernel's shortest loop (kMinLoopSeconds): a roll starts on a beat this long
const ROLL_BACK_BARS = 8;         // past a sung or fading last bar, a roll takes one up to this many bars earlier...
// ...skipping no more singing than this share of what it skips. Rolls that cut a verse's last lines off (14 and 26 s
// before the song's end) were heard as too early on 24/11; one that skipped an instrumental end was better than the
// crossfade. A quieter outro may go whole.
const SKIP_VOCALS = 0.25;
// Bars counted in seconds too: eight bars of a 60 bpm ballad are half a minute, and rolls 30 to 40 s before the end
// skipped a last chorus in full (08/12, 142 of 8 500 pairs). The roll goes back this far at most...
const ROLL_BACK_S = 16;
// ...and a mix ends on the phrase before the song's last bar (up to four bars earlier) only this close to it.
const PHRASE_BACK_S = 8;
// A soft end of a song: Apple finds hardly any beat there, and little energy or mostly acoustic instruments (a ballad,
// an acoustic or ambient outro). Apple scores most rap 0.1 to 0.4 for its beat: low alone, it is not soft.
const SOFT_DANCEABILITY = 0.2;
const SOFT_ENERGY = 0.3;
const SOFT_ACOUSTIC = 0.7;
// With a kernel that has the gate and the roll (its "gate" and "roll" features), each pair of songs gets a style of
// its own, always the same for that pair, so that a playlist does not mix the same way twice in a row. The styles
// least like a crossfade come up most.
//   stabs: the next song comes in as stabs on its beats, half a beat each, over the current song played whole, which
//     dips a little under each; without its bass and muffled, it opens up until it drops in full on the bar.
//   drop: the same without the stabs, the next song rising to 0.8 under the current one.
//   crossover: both at full volume, a falling cutoff handing one to the other from the top down.
//   roll: the current song's last bar rolled faster and faster (a beat, again, half beats, quarter beats), its bass
//     gone and thinning out, and the next song lands on the bar: no beat of the two heard together, any tempos.
//   echo: the current song leaves on an echo of its last beat (the old way, for songs that cannot share a tempo).
const BEAT_STYLES = [["stabs", 3], ["drop", 1], ["crossover", 1], ["roll", 1]];
// Keys that clash are heard as wrong notes where both songs play: no crossover, the style that holds both longest in
// full, and more rolls, which have no overlap at all.
const CLASH_STYLES = [["stabs", 2], ["drop", 1], ["roll", 2]];
const FREE_STYLES = [["roll", 9], ["echo", 1]]; // the echo dies away like a fade: one pair in ten
// "Like Apple": what the planner of macOS 27 answers, read from its plans and its log for 715 pairs of songs and about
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
const IN_LEVEL = 0.8;             // the next song under the current one, until the drop (Songate's tuning, by ear)
const LP_FROM_HZ = 1000;          // its low-pass at first, opening to 20 kHz by the drop
const LOW_PASS_HZ = [20000, 400]; // the kernel's low-pass of the next song (bFilter), at 0 and at 1
const BRIDGE_SHARE = 0.25;        // the current song's bass goes this share of the build before the drop, on a bar,
const BASS_CUT_S = 0.03;          // within this: a bridge without bass that the drop fills
const EXIT_POWER = 5;             // after the drop the current song goes along a cosine to this power: mostly gone in
const EXIT_BARS = 1;              // half a bar, all in one
const STAB_ON = 0.5;              // a stab lasts half a beat...
const STAB_DUCK = 0.3;            // ...and the current song dips this much under it
const STAB_SINGING = 0.3;         // a next song sung over more of its build than this is not chopped into stabs
const STAB_FILL_DB = 8;           // nor over a current song this far under its level in two gaps in a row
// Half a beat of the next song, then half a beat without it, is a chop on a fast beat and "sound, nothing, sound,
// nothing" on a slow one (rap at 65 bpm, 15/12): stabs only on a beat this short (110 bpm and up), and never on rap.
const STAB_BEAT_S = 0.55;
const RAP_GENRE = /hip[\s-]?hop|\brap\b/i;
const ROLL_SWEEP = 0.45;          // the rolled bar thins out to about 160 Hz (A's high-pass) by the drop...
const ROLL_SWEEP_MID = 0.25;      // ...from the loop's start, 60 Hz or so once the quarter beats come (older kernels)
// With the crossover's filters the roll darkens instead, its bass kept: thinned, it fell 15 dB in its last second
// (24/11, n-1), and the next song, silent until the drop, never plays a second bass line under it.
const ROLL_MUFFLE = 0.45;         // A's low-pass at about 1 kHz by the drop...
const ROLL_MUFFLE_MID = 0.25;     // ...from the loop's start, about 7 kHz once the quarter beats come
const SLOW_BEAT_S = 0.75;         // a beat this long (80 bpm or slower) rolls on half beats, over half a bar
const PEEK_GAIN = 0.5;            // "a bit of the next song before the transition" (24/11): a roll lets it creep in
const PEEK_THIN = 0.6;            // over the last two beats, up to this volume, through a high-pass at about 450 Hz,
                                  // as an echo does (ECHO_PEEK)
const ROLL_ECHO_FEEDBACK = 0.4;   // the roll's last beat rings on under the drop, each repeat 40 % of the one before
const TOKEN_MAX_AGE_MS = 5 * 24 * 3600 * 1000;
const NO_MIX_GENRES = ["Classical", "Opera", "Spoken Word", "Audiobooks", "Comedy"];
const ACTIVE = ["waiting", "preparing", "aligning", "ready", "taking over", "mixing", "recovering"];

// ---- the plan: pure functions of Apple's analysis (tools/test_automix.mjs runs them)

function median(values) {
  if (!values.length) return NaN;
  const sorted = [...values].sort((x, y) => x - y);
  return sorted[Math.floor(sorted.length / 2)];
}

// Apple's times in seconds, each one later than the one before: a time given twice or going back made a bar of no
// length, whose echo delay was doubled for ever.
function seconds(list) {
  const times = [];
  for (const value of Array.isArray(list) ? list : []) {
    if (Number.isFinite(value) && !(value / 1000 <= times.at(-1))) times.push(value / 1000);
  }
  return times;
}

function barsOf(song) {
  return seconds(song.analysis?.beats?.barsInMilliseconds);
}

function beatsOf(song) {
  const beats = seconds(song.analysis?.beats?.beatsInMilliseconds);
  return beats.length ? beats : barsOf(song);
}

function nearestIn(sorted, x) {
  let lo = 0;
  let hi = sorted.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (sorted[mid] < x) lo = mid;
    else hi = mid;
  }
  return Math.abs(sorted[lo] - x) <= Math.abs(sorted[hi] - x) ? sorted[lo] : sorted[hi];
}

// The widest gap between the two songs' beats over a mix, in seconds as heard: A plays from aStart at `rate`, B from
// bStart at its own speed, for `length` seconds. The sparser pulse is laid on the denser one (70 bpm on 140).
function worstBeatGap(beatsA, beatsB, aStart, rate, bStart, length) {
  const heardA = beatsA.map((t) => (t - aStart) / rate);
  const heardB = beatsB.map((t) => t - bStart);
  // A beat on the mix's very edge counts: Apple's millisecond times may put it a hair outside.
  const within = (list) => list.filter((u) => u >= -MS_SLACK_S && u <= length + MS_SLACK_S);
  const [sparse, dense] = within(heardA).length <= within(heardB).length ? [heardA, heardB] : [heardB, heardA];
  const laid = within(sparse);
  if (laid.length < 2 || dense.length < 2) return Infinity;
  return Math.max(...laid.map((u) => Math.abs(nearestIn(dense, u) - u)));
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

// How much of [from, to] the singer fills, 0 to 1.
function vocalShare(song, from, to) {
  if (!(to > from)) return 0;
  let sung = 0;
  for (const [x, y] of sungSpans(song)) sung += Math.max(0, Math.min(to, y) - Math.max(from, x));
  return sung / (to - from);
}

// Seconds, as heard, both singers sing over the last CROSS_HAND_S before a fit's drop: where a crossover hands the
// mids, and the voices with them, from one song to the other.
function handover(a, b, fit) {
  const [spansA, spansB] = [sungSpans(a), sungSpans(b)];
  const sings = (spans, t) => spans.some(([x, y]) => x <= t && t < y);
  let both = 0;
  for (let u = 0; u < CROSS_HAND_S; u += HAND_STEP_S) {
    if (sings(spansA, fit.aEnd - u * fit.rate) && sings(spansB, fit.bDrop - u)) both += HAND_STEP_S;
  }
  return both;
}

// Whether a song's `part` ("beginning" or "ending") is soft; unknown is not.
function soft(song, part) {
  const value = (name) => {
    const given = song.analysis?.[name]?.[part] ?? song.analysis?.[name]?.main;
    return Number.isFinite(given) ? given : NaN;  // null < 0.2 is true: a value Apple left out would read as soft
  };
  if (!(value("danceability") < SOFT_DANCEABILITY)) return false;
  return value("energy") < SOFT_ENERGY || value("acousticness") > SOFT_ACOUSTIC;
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

// How loud a song plays from `from` to `to`, in dB against its loudness; 0 without Apple's curve.
function levelOver(song, from, to) {
  const loudness = loudnessOf(song);
  if (!loudness) return 0;
  const { curve, step, loud } = loudness;
  const first = Math.max(0, Math.floor(from / step));
  return median(curve.slice(first, Math.max(first + 1, Math.ceil(to / step)))) - loud;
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

// Keys agree when they are the same, relative (A minor and C major) or a fifth apart in the same mode. Unknown keys
// and two songs with little melody never clash.
function keysClash(a, b) {
  const part = (song, name, which) => song.analysis?.[name]?.[which] ?? song.analysis?.[name]?.main;
  const x = camelot(part(a, "key", "ending"));
  const y = camelot(part(b, "key", "beginning"));
  if (!x || !y) return false;
  if ((part(a, "melodicness", "ending") ?? 1) < NO_MELODY && (part(b, "melodicness", "beginning") ?? 1) < NO_MELODY) {
    return false;
  }
  const steps = Math.min((x.number - y.number + 12) % 12, (y.number - x.number + 12) % 12);
  return !(steps === 0 || (steps === 1 && x.minor === y.minor));
}

// The bars on which a phrase of the song starts, from Apple's structure; empty without it.
function phraseBars(song, bars) {
  const events = song.structure?.videoEvents;
  if (!Array.isArray(events?.score) || !Array.isArray(events?.timeInSeconds)) return [];
  const found = [];
  events.score.forEach((score, i) => {
    if (!(score >= PHRASE_SCORE)) return;
    const bar = bars.findIndex((time) => Math.abs(time - events.timeInSeconds[i]) < 0.1);
    if (bar >= 0 && !found.includes(bar)) found.push(bar);
  });
  return found.sort((x, y) => x - y);
}

// The bar a mix ends on, from the last one it may (`last`): the end of the phrase before it, when that is fewer than
// four bars and PHRASE_BACK_S earlier, else `last` itself.
function phraseLast(song, bars, last) {
  const phraseEnd = phraseBars(song, bars).filter((index) => index <= last).at(-1);
  if (phraseEnd === undefined || last - phraseEnd >= 4 || bars[last] - bars[phraseEnd] > PHRASE_BACK_S) return last;
  return phraseEnd;
}

// The volumes and the lows of a mix on the beat, as [time, A, B, A's lows, B's lows], in A's time, A playing at
// `rate`: within a beat of the mix's start the next song is up at `gain` without its bass, under the current song in
// full; it rises a little until the drop, where over the last half beat the basses change hands and the next song is
// in full, its downbeat whole; the current song, from 0.7 there and without its bass, is gone at `end`. With
// `filtered`, two more numbers, how far each song is filtered: the next one comes in muffled and opens up by the drop,
// the current one thins out as it leaves.
function dropKeys(aStart, dropAt, end, beat, gain, rate, filtered) {
  const ahead = SWAP_AHEAD_S * rate;
  const room = (dropAt - aStart) / 4;
  const rise = Math.min(beat, room);
  const hand = Math.min(beat / 2, room);
  const keys = [
    [aStart, 1, 0, 1, 0, 0, BUILD_MUFFLE],
    [aStart + rise, 1, gain, 1, 0, 0, BUILD_MUFFLE],
    [dropAt - ahead - hand, 1, Math.min(1, gain * BUILD_PUSH), 1, 0, 0, BUILD_MUFFLE / 4],
    [dropAt - ahead, SWAP_OUT_GAIN, 1, 0, 1, 0, 0],
    [end, 0, 1, 0, 1, DROP_THIN, 0],
  ];
  return filtered ? keys : keys.map((key) => key.slice(0, 5));
}

// How far a crossover filter (THIN_HZ or MUFFLE_HZ) is set for a cutoff of `hz`.
function amountFor(hz, [open, shut]) {
  return Math.min(1, Math.max(0, Math.log(hz / open) / Math.log(shut / open)));
}

// The keys of a crossover, in A's time, A playing at `rate`: [time, A, B, A's lows, B's lows, A's high-pass, B's
// low-pass, A's low-pass, B's high-pass]. The next song rises to full volume over CROSS_IN_BEATS (at full within
// half a beat, its highs were heard as the new song coming in too soon, 24/11), only its very top heard; the cutoff
// comes down on every beat or so, and from CROSS_CUT_S before the bar the current song, muffled to its bass, goes as
// the next one's high-pass opens: whole, bass included, on the bar.
function crossoverKeys(aStart, dropAt, beat, rate) {
  const end = dropAt - SWAP_AHEAD_S * rate;
  const swept = end - CROSS_CUT_S * rate;
  const up = Math.min(CROSS_IN_BEATS * beat, (swept - aStart) / 3);
  const cutoff = (t) => CROSS_TOP_HZ - (CROSS_TOP_HZ - CROSS_BASS_HZ) * ((t - aStart) / (swept - aStart)) ** 2;
  const key = (t, hz) => [t, 1, 1, 1, 1, 0, 0, amountFor(hz, MUFFLE_HZ), amountFor(hz, THIN_HZ)];
  const keys = [[aStart, 1, 0, 1, 1, 0, 0, 0, 1], key(aStart + up, cutoff(aStart + up))];
  const step = beat * Math.ceil((swept - aStart) / (beat * MAX_SWEEP_KEYS));
  for (let t = aStart + up + step; t < swept - step / 2; t += step) keys.push(key(t, cutoff(t)));
  keys.push(key(swept, CROSS_BASS_HZ), [end, 0, 1, 1, 1, 0, 0, amountFor(CROSS_BASS_HZ, MUFFLE_HZ), 0]);
  return keys;
}

// How far the kernel's low-pass of the next song (bFilter) is set for a cutoff of `hz`.
function lowPassAmount(hz) {
  const [open, shut] = LOW_PASS_HZ;
  return Math.min(1, Math.max(0, Math.log(open / hz) / Math.log(open / shut)));
}

// The current song's way out after a drop, as heard: a bar, within a second and two and a half.
function exitTail(bar) {
  return Math.min(Math.max(bar * EXIT_BARS, 1), 2.5);
}

// The keys of a drop with a kernel that has the gate, as Songate's trained Automix plays one (V1.2.0, tuned by ear):
// [time, A, B, A's lows, B's lows, A's high-pass, B's low-pass], in A's time. The next song comes in without its bass,
// under a low-pass from LP_FROM_HZ that opens by the drop, rising to IN_LEVEL, or `gated` at full level, the gate
// chopping it into stabs. The current song plays whole until a bar BRIDGE_SHARE of the build before the drop, where
// its bass goes at once (a bridge without bass); on the drop the next song's bass comes in at once and the current
// song goes out over `exit` seconds of its time along a steep cosine.
function buildKeys(aStart, drop, bar, exit, rate, gated) {
  const bars = Math.max(1, Math.round((drop - aStart) / bar));
  const bridge = Math.max(0.5, Math.min(Math.max(1, Math.round(bars * BRIDGE_SHARE)), bars / 2));
  const ahead = SWAP_AHEAD_S * rate;  // whole a hair before the bar, so that the drop's first beat is
  const full = drop - ahead;
  const cutAt = full - bridge * bar;
  const lp = lowPassAmount(LP_FROM_HZ);
  const muffled = (t) => lp * Math.max(0, 1 - (t - aStart) / (full - aStart));
  const level = (t) => {
    if (gated) return 1;
    if (t <= cutAt) return IN_LEVEL * Math.sin(Math.min(1, (t - aStart) / (cutAt - aStart)) * Math.PI / 2);
    return IN_LEVEL + (1 - IN_LEVEL) * (t - cutAt) / (full - cutAt);
  };
  const key = (t, a, aLow, bLow) => [t, a, level(t), aLow, bLow, 0, muffled(t)];
  const keys = [[aStart, 1, 0, 1, 0, 0, lp]];
  keys.push(gated ? key(aStart + 0.002, 1, 1, 0) : key((aStart + cutAt) / 2, 1, 1, 0));
  keys.push(key(cutAt - BASS_CUT_S, 1, 1, 0), key(cutAt, 1, 0, 0), key(full - BASS_CUT_S, 1, 0, 0));
  keys.push([full, 1, 1, 0, 1, 0, 0]);
  for (const share of [0.25, 0.5]) keys.push([full + share * exit, Math.cos(share * Math.PI / 2) ** EXIT_POWER, 1, 0, 1, 0, 0]);
  keys.push([full + exit, 0, 1, 0, 1, 0, 0]);
  return keys;
}

// Whether stabs would chop the next song's singer mid-word: sung over more of its build than STAB_SINGING.
function choppedSinger(b, fit, style) {
  return style === "stabs" && vocalShare(b, fit.bStart, fit.bDrop) > STAB_SINGING;
}

// Whether stabs suit the pair: a beat heard short enough to chop (`beat` seconds of A's time at `rate`), no rap.
function quickStabs(a, b, beat, rate) {
  const rap = (song) => hasGenre(song, (genre) => RAP_GENRE.test(genre));
  return beat / rate <= STAB_BEAT_S && !rap(a) && !rap(b);
}

// Whether stabs would leave holes: the current song fills the gaps between them, and where it falls quiet (a break of
// its beat, 11 dB down in a rap song, 15/12) a stab, nothing, a stab, nothing is heard. `loop`: A's bar played over
// and over from its `from`, the gaps past it falling in that bar.
function hollowStabs(a, grids, fit, style, loop = null) {
  if (style !== "stabs") return false;
  const gate = stabsOf(grids, fit, barLength(grids.barsA, fit.aEnd) / 4);
  if (!gate) return false;
  const inSong = (t) => (loop && t >= loop.from ? loop.from + ((t - loop.from) % loop.length) : t);
  let quiet = 0;
  for (let i = 0; i < gate.beats.length; i++) {
    const gap = inSong((gate.beats[i] + gate.on + (gate.beats[i + 1] ?? gate.until)) / 2);
    quiet = levelOver(a, gap, gap) < -STAB_FILL_DB ? quiet + 1 : 0;
    if (quiet >= 2) return true;
  }
  return false;
}

// The next song's beats over its build, laid on the current song's time, each a stab until the drop.
function stabsOf(grids, fit, beat) {
  const until = fit.aEnd - SWAP_AHEAD_S * fit.rate;
  const beats = grids.beatsB.map((t) => fit.aStart + (t - fit.bStart) * fit.rate)
    .filter((t) => t >= fit.aStart - MS_SLACK_S && t < until - beat * STAB_ON)
    .map((t) => Math.max(t, fit.aStart));
  return beats.length ? { beats, on: beat * STAB_ON, duck: STAB_DUCK, until } : null;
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

// The styles in the order a pair tries them: drawn by their weights, the same order for the same pair. Only the
// styles the kernel can play; `prefer` (tests) first.
function styleOrder(a, b, weighted, options) {
  const pair = `${a.id ?? a.attributes?.name ?? ""}|${b.id ?? b.attributes?.name ?? ""}`;
  const drawn = weighted.filter(([name]) => canPlay(name, options.can)).map(([name, weight]) => {
    const u = (pairHash(`${pair}|${name}`) + 0.5) / 4294967296;
    return { name, rank: -Math.log(u) / weight };
  });
  drawn.sort((x, y) => x.rank - y.rank);
  const names = drawn.map((style) => style.name);
  if (options.prefer && names.includes(options.prefer)) return [options.prefer, ...names.filter((n) => n !== options.prefer)];
  return names;
}

function canPlay(style, can) {
  if (style === "stabs") return can.has("gate");
  if (style === "roll") return can.has("roll") && can.has("loop");
  if (style === "crossover") return can.has("crossover");
  if (style === "echo") return can.has("echo");
  return true;
}

// The current song's last bar rolled into the next song's drop, as a DJ rolls a loop: its first beat twice, then its
// first half beat twice, then its first quarter beat four times, darkening from the start, bass and all (darkRoll),
// and the next song lands in full on the bar, where the current one stops, the roll's last beat ringing on over the
// drop as an echo. A slow song rolls the second half of its bar
// on half beats (rollUnit). No beat of the two is heard together, so any tempos roll. The bar rolled is the one that
// ends the current song's phrase (or its last before its own end, or before its fade when it fades out by itself), or
// one a little earlier (rollBar); the next song drops where its music is in full when that is within its first
// quarter, else on its first bar a bar in.
function rollMix(a, b, spanA, spanB, options) {
  const barsA = barsOf(a);
  const barsB = barsOf(b);
  if (beatless(barsA, barsB)) return null;
  const latest = Math.min(spanA.end, a.duration - endRoom(options), a.duration - LOOP_ROOM_S);
  let last = barsA.findLastIndex((time) => time <= latest);
  last = phraseLast(a, barsA, last);
  const at = rollBar(a, barsA, last, options.earliest);
  if (at < 1) return null;
  const { from, unit } = rolled(barsA, at);
  const drop = barsA[at];
  const span = drop - from;
  const firstB = barsB.findIndex((time) => time >= spanB.start - 0.05);
  if (firstB < 0) return null;
  const full = fullFrom(b);
  const fullBar = barAtFull(barsB, full);
  const entries = [fullBar, ...barsB.keys()].filter((i) => i >= firstB && barsB[i] >= span && barsB[i] <= b.duration / 4);
  if (!entries.length) return null;
  const entry = barsB[entries[0]];
  const cut = drop - SWAP_AHEAD_S;
  const rolls = [[from + 2 * unit, unit / 2], [from + 3 * unit, unit / 4]];
  const keys = options.can.has("crossover") ? darkRoll(from, rolls, cut) : thinRoll(from, rolls, cut);
  const loop = { from, length: unit, rolls };
  // A cut straight into the drop was heard as too raw (24/11): the quarter beats ring on, a beat apart.
  const echo = options.can.has("echo") ? { from: cut - unit, to: cut, delay: unit, feedback: ROLL_ECHO_FEEDBACK } : null;
  const plan = { bStart: entry - span, keys, loop, ...(echo ? { echo } : {}) };
  return { kind: "roll", bars: 1, style: "roll", plan };
}

// The index of the bar where a song is first in full (`full`, from fullFrom), half a bar early at most.
function barAtFull(bars, full) {
  return bars.findIndex((time) => time >= full - barLength(bars, full) / 2);
}

// A roll's keys with the crossover's filters, [time, A, B, A's lows, B's lows, A's high-pass, B's low-pass, A's
// low-pass, B's high-pass]: the roll darkens from its start, bass and all, while the next song creeps in thin from the
// half beats, then cuts in whole on the drop.
function darkRoll(from, rolls, cut) {
  const [halves, quarters] = [rolls[0][0], rolls[1][0]];
  const muffle = ROLL_MUFFLE_MID * (halves - from) / (quarters - from);  // A's low-pass, on its way down
  const peek = PEEK_GAIN * (quarters - halves) / (cut - SWAP_AHEAD_S - halves);
  return [
    [from, 1, 0, 1, 0, 0, 0, 0, PEEK_THIN],
    [halves, 1, 0, 1, 0, 0, 0, muffle, PEEK_THIN],
    [quarters, 1, peek, 1, 0, 0, 0, ROLL_MUFFLE_MID, PEEK_THIN],
    [cut - SWAP_AHEAD_S, 1, PEEK_GAIN, 1, 0, 0, 0, ROLL_MUFFLE, PEEK_THIN],
    [cut, 0, 1, 1, 1, 0, 0, ROLL_MUFFLE, 0],
  ];
}

// The same for a kernel without them: thinning out, its bass gone with the quarter beats, not before (a rap song is
// mostly its bass: two seconds without it were heard as a hole, 12 to 18 dB down in the 24/11 series).
function thinRoll(from, rolls, cut) {
  const bassOut = rolls[1][0];
  return [
    [from, 1, 0, 1, 1, 0, 0],
    [bassOut, 1, 0, 1, 1, ROLL_SWEEP_MID, 0],
    [bassOut + BASS_CUT_S, 1, 0, 0, 1, ROLL_SWEEP_MID, 0],
    [cut - SWAP_AHEAD_S, 1, 0, 0, 1, ROLL_SWEEP, 0],
    [cut, 0, 1, 0, 1, ROLL_SWEEP, 0],
  ];
}

// What of the bar before `bars[at]` a roll plays: from its first beat, a beat at a time, or for a slow song (a beat
// of SLOW_BEAT_S or more, a whole bar rolled lasting four seconds and more) from its third, half a beat at a time.
function rolled(bars, at) {
  const beat = (bars[at] - bars[at - 1]) / 4;
  const unit = beat >= SLOW_BEAT_S ? beat / 2 : beat;
  return { from: bars[at] - 4 * unit, unit };
}

// The bar a roll lands on (the index of the bar after the one rolled), -1 when none fits: the current song's `last`,
// else, when that one is sung or already fading (an outro), the latest up to ROLL_BACK_BARS earlier that ends one of
// its phrases, else any of them, as a DJ rolls out before the end: what it skips is an instrumental end or a quieter
// outro, never the singer's last lines (SKIP_VOCALS). What is rolled is unsung on its first turn, the only part heard
// again, and in full; a turn no shorter than the kernel's shortest loop.
function rollBar(a, bars, last, earliest) {
  const skips = (k) => vocalShare(a, bars[k], bars[last]) < SKIP_VOCALS || levelOver(a, bars[k], bars[last]) < -DROP_DB;
  const near = (k) => k >= 1 && k < last && last - k <= ROLL_BACK_BARS && bars[last] - bars[k] <= ROLL_BACK_S && skips(k);
  const latestFirst = (list) => list.filter(near).reverse();
  const tries = [last, ...latestFirst(phraseBars(a, bars)), ...latestFirst([...bars.keys()])];
  const found = tries.find((k) => {
    if (!(k >= 1)) return false;
    const { from, unit } = rolled(bars, k);
    return unit >= MIN_LOOP_S && from > earliest && vocalShare(a, from, from + unit) < LOOP_VOCALS &&
      levelOver(a, from, bars[k]) >= -DROP_DB;
  });
  return found ?? -1;
}

// The mix in the style the pair draws among those on the beat (stabs, drop, crossover, roll), with a kernel that has
// the gate; null when none fits.
function beatStyled(a, b, spanA, spanB, options) {
  const order = styleOrder(a, b, keysClash(a, b) ? CLASH_STYLES : BEAT_STYLES, options);
  const roll = order.indexOf("roll");
  for (let i = 0; i < order.length; i++) {
    if (i === roll) continue;
    const mix = beatMix(a, b, spanA, spanB, options, order[i]);
    if (!mix) continue;
    // The roll needs no common tempo: among these only for songs that share one, when the pair drew it first.
    return (roll >= 0 && roll < i && rollMix(a, b, spanA, spanB, options)) || mix;
  }
  return null;
}

// "Like Apple": its Smart Cross-Fade where both songs allow it, else its Dead-Air Removal.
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
// The longest mix does not bound it either. An ending
// that is soon silent goes into a reverb, with a kernel that has it ("reverb"; stereo only).
function smartMix(a, b, options) {
  const [curveA, curveB] = [loudnessOf(a)?.curve, loudnessOf(b)?.curve];
  const [partsA, partsB] = [sectionsOf(a), sectionsOf(b)];
  if (!curveA || !curveB || !partsA || !partsB || [a, b].some((song) => genreRule(song) === "out")) return null;
  const ending = fallStart(a, partsA, curveA);
  if (!ending) return null;
  const { at, soundS } = ending;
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

// The current song left to ring under the next one (RING_DB). The longest mix does not bound it: one of the two is all
// but silent. Null without Apple's loudness curves or the room.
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

// Then among those that need no common tempo (roll, echo).
function freeStyled(a, b, spanA, spanB, options) {
  for (const style of styleOrder(a, b, FREE_STYLES, options)) {
    const mix = style === "roll" ? rollMix(a, b, spanA, spanB, options) : echoSwap(a, b, spanA, spanB, options);
    if (mix) return mix;
  }
  return null;
}

// The next song's volume under the current song's last bars, from its bar `from` to its bar `to`: its music there
// BUILD_BELOW_DB below its own level, so that it rises behind the current song; a quiet intro is left as it is.
function buildGain(song, from, to) {
  return Math.min(1, Math.max(MIN_BUILD_GAIN, 10 ** ((-BUILD_BELOW_DB - levelOver(song, from, to)) / 20)));
}

// The next song's bars a mix on the beat may drop it on, best first: the phrase where its music is in full (`full`),
// then the two phrases after it. Without Apple's structure a phrase starts on every fourth bar.
function dropBars(song, bars, first, full) {
  const starts = phraseBars(song, bars).filter((bar) => bar >= first);
  if (!starts.length) {
    for (let bar = Math.ceil(first / 4) * 4; bar < bars.length; bar += 4) starts.push(bar);
  }
  const at = starts.findIndex((bar) => bars[bar] >= full - barLength(bars, full) / 2);
  return at < 0 ? [] : starts.slice(at, at + 3);
}

// The current song's fade after a swap or a drop, as heard: three quarters of a bar within MIN and MAX_SWAP_TAIL_S.
function swapTail(bar) {
  return Math.min(Math.max(bar * SWAP_TAIL_BARS, MIN_SWAP_TAIL_S), MAX_SWAP_TAIL_S);
}

// A's bars and beats with its bar `i` played over and over after its first pass, for `turns` more bars.
function loopedGrid(bars, beats, i, turns) {
  const from = bars[i];
  const length = bars[i + 1] - from;
  const loopBars = bars.slice(0, i + 1);
  for (let k = 1; k <= turns; k++) loopBars.push(from + k * length);
  const inLoop = beats.filter((t) => t >= from && t < from + length);
  const loopBeats = beats.filter((t) => t < from);
  for (let k = 0; k <= turns; k++) loopBeats.push(...inLoop.map((t) => t + k * length));
  return { bars: loopBars, beats: loopBeats, from, length };
}

function sameAlbumInOrder(a, b) {
  const x = a.attributes ?? {};
  const y = b.attributes ?? {};
  return Boolean(x.albumName) && x.albumName === y.albumName && x.artistName === y.artistName &&
    (y.discNumber ?? 1) === (x.discNumber ?? 1) && y.trackNumber === (x.trackNumber ?? -1) + 1;
}

function hasGenre(song, matches) {
  return (song.attributes?.genreNames ?? []).some(matches);
}

function noMixGenre(song) {
  return hasGenre(song, (genre) => NO_MIX_GENRES.includes(genre));
}

// Seconds of the current song a mix must leave after it: the kernel's second player, ahead of what is heard, is paused
// that long before the song's end, and the stretch of a song played at another speed reads a little further. In Dolby
// Atmos it cannot be paused, and the mix must be over before it reaches the end.
function endRoom(options, rate = 1) {
  return END_ROOM_S + (options.atmosA ? ATMOS_ROOM_S : 0) + (rate === 1 ? 0 : STRETCH_ROOM_S);
}

// Why two songs cannot be put together on their bars, or "" when they can. A part with little beat still has Apple's
// bars, and the beats a mix lays together must fall together (worstBeatGap): it mixes as well.
function beatless(barsA, barsB) {
  return barsA.length < 8 || barsB.length < 8 ? "Apple gives one of them no bars" : "";
}

// Bars a beat mix lasts, by style, from the longest to the shortest tried.
function barChoices(style) {
  if (style === "Long blends") return [16, 8, 4];
  if (style === "Short blends") return [4, 2];
  return [8, 4, 2];
}

// A mix on the beat, as a DJ plays one: the current song, brought to the next one's tempo, plays on in full to the end
// of a phrase; under its last bars the next song's intro rises without its bass, and on the bar that ends the phrase
// it drops in full, bass and all, on one of its own phrases, the one where its music is in full when it can. Null
// when the songs cannot share a tempo.
function beatMix(a, b, spanA, spanB, options, style) {
  const barsA = barsOf(a);
  const barsB = barsOf(b);
  if (beatless(barsA, barsB)) return null;
  const match = tempoMatch(barLength(barsA, spanA.end), barLength(barsB, spanB.start));
  if (!(Math.abs(match.rate - 1) <= MAX_STRETCH)) return null;
  const rate = Math.abs(match.rate - 1) > NO_STRETCH ? match.rate : 1;
  // Without a style (a kernel without the gate), the crossover when the kernel has it, else the drop it always took.
  const crossover = style ? style === "crossover" : options.can.has("crossover");
  const styled = style === "stabs" || style === "drop";
  const barA = barLength(barsA, spanA.end);
  if (style === "stabs" && !quickStabs(a, b, barA / 4, rate)) return null;
  const tail = crossover ? 0 : styled ? exitTail(barA) : swapTail(barA);  // the crossover is over on the bar
  const latest = Math.min(spanA.end, a.duration - endRoom(options, rate) - tail * (1 + MAX_STRETCH));
  let last = barsA.length - 1;
  while (last > 0 && barsA[last] > latest) last--;
  last = phraseLast(a, barsA, last);
  const first = barsB.findIndex((t) => t >= spanB.start - 0.05);
  if (first < 0) return null;
  const full = fullFrom(b);
  const drops = dropBars(b, barsB, first, full);
  const choices = barChoices(options.style);
  const short = Math.abs(rate - 1) > SHORT_ABOVE || keysClash(a, b);
  const counts = short && choices.some((count) => count <= SHORT_BARS)
    ? choices.filter((count) => count <= SHORT_BARS) : choices;
  const grids = { barsA, barsB, beatsA: beatsOf(a), beatsB: beatsOf(b), span: match.span };
  const name = style ?? (crossover ? "crossover" : "drop");
  const shape = { tail, filtered: options.can.has("filter"), crossover, style: name, styled };
  const tries = fitOrder(counts, drops, full > barsB[first] + barLength(barsB, barsB[first]) / 2);
  const plain = (() => {
    let clashing = null;  // the best crossover whose singers meet as it hands over, kept if no other fits
    for (const [count, drop] of tries) {
      const from = last - count;
      if (from < 0) continue;
      const fit = beatFit(a, grids, from, last, drop, { ...options, tail });
      if (!fit) continue;
      // Two singers at once for long sounds like a clash: then only the shortest mix.
      const sings = vocalShare(a, fit.aStart, fit.aEnd) > 0.4;
      const clash = sings && vocalShare(b, fit.bStart, fit.bDrop) > 0.4;
      if (clash && count > 2 && counts.includes(2)) continue;
      if (choppedSinger(b, fit, style) || hollowStabs(a, grids, fit, style)) continue;
      const mix = { kind: "beat", bars: count, plan: dropPlan(b, fit, grids, shape), sings, style: name };
      if (!crossover || handover(a, b, fit) <= MAX_HAND_SINGING_S) return mix;
      clashing ??= mix;
    }
    return clashing;
  })();
  // A song that stops on a hit and would be mixed over its singer, shorter than the style wants or not at all, loops
  // a bar without its singer instead, when that gives a longer mix or one without the singer.
  if (options.can.has("loop") && spanA.silent - spanA.end < ABRUPT_S && (!plain || plain.sings || plain.bars < counts[0])) {
    const looped = loopMix(a, b, grids, tries, options, shape);
    if (looped && (!plain || plain.sings || looped.bars > plain.bars)) return looped;
  }
  return plain;
}

// The [bars, drop] a mix on the beat tries, best first. A next song whose music arrives in full after a quieter intro
// drops there, over as many bars as fit; one in full from its start takes the longest mix, on whichever phrase.
function fitOrder(counts, drops, intro) {
  return intro ? drops.flatMap((drop) => counts.map((count) => [count, drop]))
    : counts.flatMap((count) => drops.map((drop) => [count, drop]));
}

// The plan of a mix on the beat from its fit: the keys of the drop, or of the crossover with a kernel that has it,
// and the speed when the current song changes it.
function dropPlan(b, fit, grids, { filtered, crossover, style, styled }) {
  const beat = barLength(grids.barsA, fit.aEnd) / 4;
  const gain = buildGain(b, fit.bStart, fit.bDrop);
  const gate = style === "stabs" ? stabsOf(grids, fit, beat) : null;
  let keys;
  if (crossover) keys = crossoverKeys(fit.aStart, fit.aEnd, beat, fit.rate);
  else if (styled) keys = buildKeys(fit.aStart, fit.aEnd, beat * 4, fit.tail * fit.rate, fit.rate, Boolean(gate));
  else keys = dropKeys(fit.aStart, fit.aEnd, fit.aEnd + fit.tail * fit.rate, beat, gain, fit.rate, filtered);
  return {
    bStart: fit.bStart,
    keys,
    ...(fit.rate !== 1 ? { rate: fit.rate, rateFrom: fit.aStart - fit.ramp } : {}),
    ...(gate ? { gate } : {}),
  };
}

// Apple's measure looping, for a current song that stops on a hit: one of its last bars that the kernel can loop, one
// without its singer, plays over and over while the next song comes in on the beat. The next song's first bars ride
// on that groove rather than on the current song's last phrase, and the hit that would stop it dead never comes. A's
// time runs on through the loop: the keys and the speed are those of the bar looped. Null when no such bar fits.
function loopMix(a, b, grids, tries, options, shape) {
  const { barsA, beatsA } = grids;
  const candidates = [];
  for (let k = barsA.length - 2; k >= 1 && candidates.length < LOOP_CANDIDATES; k--) {
    if (barsA[k + 1] + LOOP_ROOM_S <= a.duration) candidates.push(k);
  }
  const i = candidates.find((k) => vocalShare(a, barsA[k], barsA[k + 1]) < LOOP_VOCALS);
  if (i === undefined) return null;
  for (const [count, drop] of tries.filter(([bars]) => bars <= MAX_LOOP_BARS)) {
    // One turn more than the mix's bars: the current song fades out over it after the drop.
    const looped = loopedGrid(barsA, beatsA, i, count + 1);
    const loopGrids = { ...grids, barsA: looped.bars, beatsA: looped.beats };
    const fit = beatFit(a, loopGrids, i, i + count, drop, { ...options, looped: true, tail: shape.tail });
    // The kernel lets go of the second player once it holds the bar: the room it wants is after the first key.
    if (!fit || a.duration - fit.aStart < endRoom(options, fit.rate) || choppedSinger(b, fit, shape.style) ||
        hollowStabs(a, loopGrids, fit, shape.style, looped)) continue;
    const plan = { ...dropPlan(b, fit, loopGrids, shape), loop: { from: looped.from, length: looped.length } };
    return { kind: "loop", bars: count, plan, style: shape.style };
  }
  return null;
}

// The current song's bars `from` to `last` laid on the next song's bars that end on bar `drop`, the next song then
// going on alone after `options.tail` seconds: the speed is the one at which those very bars of A last as long as B's
// (Apple's tempo moves along a song, so the tempo near either end misled the mix), lined up on the middle bar, and
// kept only when every beat of the mix falls with one of the other song's.
function beatFit(a, grids, from, last, drop, options) {
  const { barsA, barsB, beatsA, beatsB, span } = grids;
  const count = last - from;
  const middle = count / 2;
  const across = middle * span;
  const entry = drop - count * span;
  if (!Number.isInteger(across) || entry < 0 || drop >= barsB.length) return null;
  const aStart = barsA[from];
  const aEnd = barsA[last];
  const fitted = (aEnd - aStart) / (barsB[drop] - barsB[entry]);
  if (!(Math.abs(fitted - 1) <= MAX_STRETCH)) return null;
  const rate = Math.abs(fitted - 1) > NO_STRETCH ? fitted : 1;
  if (Math.abs(rate - 1) > SHORT_ABOVE && count > SHORT_BARS) return null;  // every style tries four bars or fewer
  const build = (aEnd - aStart) / rate;
  const ramp = rate !== 1 ? Math.min(RAMP_S, aStart - options.earliest) : 0;
  if (build + options.tail > options.maxSeconds || aStart < options.earliest || (rate !== 1 && ramp < MIN_RAMP_S)) {
    return null;
  }
  // Slowed down, the current song is heard later and later behind the kernel's second player.
  const behind = options.atmosA && rate < 1 ? (1 - rate) * (ramp + build + options.tail) : 0;
  if ((!options.looped || options.atmosA) &&
      aEnd + options.tail * rate + behind > a.duration - endRoom(options, rate)) return null;
  // Apple's times are whole milliseconds: a next song that comes in on its very first bar may land a hair before 0.
  const lined = barsB[entry + across] - (barsA[from + middle] - aStart) / rate;
  if (lined < -MS_SLACK_S) return null;
  const bStart = Math.max(0, lined);
  const gap = (length) => worstBeatGap(beatsA, beatsB, aStart, rate, bStart, length);
  if (gap(build) > MAX_BEAT_GAP_S) return null;
  // Past the drop the current song's beats may drift from the next song's (the speed was fitted to the bars before
  // it): then it fades out sooner, never within less than MIN_SWAP_TAIL_S.
  let tail = options.tail;
  while (tail > MIN_SWAP_TAIL_S && gap(build + tail) > MAX_BEAT_GAP_S) tail = Math.max(MIN_SWAP_TAIL_S, tail - TAIL_STEP_S);
  if (gap(build + tail) > MAX_BEAT_GAP_S) return null;
  return { aStart, aEnd, rate, ramp, tail, bStart, bDrop: bStart + build };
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
  return { kind: "crossfade", bars: 0, plan: { bStart, keys } };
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

// The bar of the next song a mix lands on: where its music is first in full (its drop) when that is within its first
// quarter, else `first`.
function dropBar(song, bars, first) {
  const full = fullFrom(song);
  const at = barAtFull(bars, full);
  return at >= first && bars[at] <= song.duration / 4 ? at : first;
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

// Seconds between an echo's repeats: a beat of the current song, doubled or halved until it is neither a stutter
// nor a lag.
function echoDelay(beat) {
  let delay = beat;
  while (delay < ECHO_DELAY[0]) delay *= 2;
  while (delay > ECHO_DELAY[1]) delay /= 2;
  return delay;
}

// An echo out, for songs with a beat that cannot share a tempo, as a DJ leaves a song at the end of a phrase: the
// current song plays whole up to there, thinning out over its last bar; its last beat goes into an echo, and on the
// bar the next song's first bar lands in full as the current one stops, its echo ringing on over the next song's
// first bars, each repeat half the one before and thinner. A next song whose first bar comes too soon after its start
// to be started unheard a beat before it takes the current song's first beat of the next bar instead, the current
// song fading out over half of it. Null when the current song fades out by itself (a crossfade follows its fade).
function echoSwap(a, b, spanA, spanB, options) {
  const barsA = barsOf(a);
  const barsB = barsOf(b);
  if (beatless(barsA, barsB) || spanA.silent - spanA.end >= OWN_FADE_S) return null;
  const bar = barLength(barsA, spanA.end);
  // The current song may go on half a beat past the bar.
  let last = barsA.findLastIndex((time) => time <= Math.min(spanA.end, a.duration - endRoom(options) - ECHO_DELAY[1] / 2));
  last = phraseLast(a, barsA, last);
  const first = barsB.findIndex((time) => time >= spanB.start - 0.05);
  if (last < 0 || first < 0) return null;
  const swapAt = barsA[last];
  if (options.can.has("gate")) return smoothEcho(a, b, barsA, barsB, last, first, options);
  const entry = barsB[first];
  const lead = Math.min(bar, entry);  // the next song plays unheard before the bar it lands on, from its start at most
  const aStart = swapAt - lead;
  if (!(aStart > options.earliest) || !(entry + bar < b.duration)) return null;
  const sweep = options.can.has("filter") ? ECHO_SWEEP : 0;
  const delay = echoDelay(bar / 4);
  const plan = (keys, echo) => ({ bStart: entry - lead, keys, echo: { ...echo, delay, feedback: ECHO_FEEDBACK } });
  if (lead >= delay + 2 * SWAP_AHEAD_S) {
    // The echo takes the beat before the bar, so that its first repeat lands on the bar as the song stops; the next
    // song is in full a little before the bar, so its first beat is heard whole.
    const cut = swapAt - SWAP_AHEAD_S;
    const keys = [[aStart, 1, 0, 1, 0, 0, 0], [cut - SWAP_AHEAD_S, 1, 0, 1, 0, sweep, 0], [cut, 0, 1, 0, 1, sweep, 0]];
    return { kind: "echo", bars: 0, plan: plan(keys, { from: swapAt - delay, to: cut }) };
  }
  const full = Math.max(aStart + SWAP_AHEAD_S, swapAt - SWAP_AHEAD_S);
  const gone = swapAt + delay / 2;
  const keys = [[aStart, 1, 0, 1, 0, 0, 0], [full, 1, 1, 0, 1, sweep / 2, 0], [gone, 0, 1, 0, 1, sweep, 0]];
  return { kind: "echo", bars: 0, plan: plan(keys, { from: aStart, to: gone }) };
}

// With the styles the echo out goes as a roll does (n5-4, 24/11: "let it come in lightly a little before, filtered,
// then the drop right as the transition is full"): over the current song's last two bars the next one creeps in thin
// and without its bass, heard from the last one on (n6-1: "it comes in a bit too late"), while the current one
// darkens a little over the half bar, bass and all; its last two beats go into an echo on the next song's beats,
// louder than the kernel's own (n6-1: "you don't hear the echo enough"), and on the bar the current one stops and the
// next one is in full on its drop. Without the crossover's filters the next one creeps in muffled. Null when too
// little comes before that drop.
function smoothEcho(a, b, barsA, barsB, last, first, options) {
  const swapAt = barsA[last];
  const delay = echoDelay(barLength(barsB, barsB[first]) / 4);
  const lastBar = barLength(barsA, swapAt);
  const need = Math.max(lastBar / 2, 2 * delay) + 2 * SWAP_AHEAD_S;  // the least of the next song before its drop
  const dropAt = dropBar(b, barsB, first);
  const at = barsB.findIndex((time, i) => i >= dropAt && time >= need && time <= b.duration / 4);
  if (at < 0) return null;
  const drop = barsB[at];
  // From the current song's bar two before the last, or the last when two are long, as far back as the next song has
  // room.
  const aStart = [last - 2, last - 1]
    .filter((i) => i >= 0 && (i === last - 1 || swapAt - barsA[i] <= ECHO_CREEP_S))
    .map((i) => Math.max(barsA[i], swapAt - drop))
    .find((time) => swapAt - time >= need && time > options.earliest);
  if (aStart === undefined || !(drop + lastBar < b.duration)) return null;
  const [dark, cut] = [swapAt - lastBar / 2, swapAt - SWAP_AHEAD_S];
  // Each step of the rise a quarter bar at least after where it starts (no jump of the volume), in time order even
  // when the bar before the last is a short one.
  const rise = [[barsA[last - 1], ECHO_PEEK[0]], [dark, ECHO_PEEK[1]], [cut - SWAP_AHEAD_S, ECHO_PEEK[2]]]
    .filter(([time], i, steps) => time - aStart >= lastBar / 4 && steps.slice(i + 1).every(([later]) => later > time));
  const thin = options.can.has("crossover");
  const muffle = (time) => (time >= dark ? ECHO_MUFFLE * (time - dark) / (cut - SWAP_AHEAD_S - dark) : 0);
  const keys = [
    thin ? [aStart, 1, 0, 1, 0, 0, 0, 0, PEEK_THIN] : [aStart, 1, 0, 1, 0, 0, ECHO_RISE_MUFFLE],
    ...rise.map(([time, gain]) =>
      thin ? [time, 1, gain, 1, 0, 0, 0, muffle(time), PEEK_THIN] : [time, 1, gain, 1, 0, 0, ECHO_RISE_MUFFLE]),
    thin ? [cut, 0, 1, 1, 1, 0, 0, ECHO_MUFFLE, 0] : [cut, 0, 1, 1, 1, 0, 0],
  ];
  const echo = { from: swapAt - 2 * delay, to: cut, delay, feedback: ECHO_FEEDBACK, level: ECHO_LEVEL };
  return { kind: "echo", bars: 0, plan: { bStart: Math.max(0, drop - (swapAt - aStart)), keys, echo } };
}

// The current song to its very end, then the next one from its first sound after a breath, Apple's player alone
// moving from one to the other with the silences between them cut short: for a song that stops on a hit, its own
// end, and for a soft ending (a ballad, an acoustic or ambient outro), left to breathe down to its last sound. A cold
// cut from a hit into a next song that starts strong, a breath otherwise. Null for another song that fades, or when
// there is too little silence to take away for this to differ from Apple's gapless playback.
function naturalEnd(a, b, spanA, spanB, options) {
  const abrupt = spanA.silent - spanA.end < ABRUPT_S;
  const gentle = soft(a, "ending");
  if (!options.can.has("cut") || !(abrupt || gentle)) return null;
  const breath = abrupt && !gentle && spanB.start - spanB.sound < ABRUPT_S ? COLD_BREATH_S : NATURAL_BREATH_S;
  const ended = Math.min(spanA.silent + HIT_RING_S, a.duration - CUT_MARGIN_S);
  const ownSilence = Math.min(breath, spanB.sound);  // what of the breath is the next song's own silence
  const at = Math.min(ended + breath - ownSilence, a.duration - CUT_MARGIN_S);
  const bStart = spanB.sound - ownSilence;
  if (!(at > options.earliest) || a.duration - at + bStart < MIN_TRIM_S) return null;
  const joined = softJoin(a, b, spanA, spanB, ended, options);
  if (joined) return { kind: "natural", bars: 0, plan: joined, joined: true, soft: gentle };
  const keys = risingIn(a, b, spanA, bStart, at, options) ?? [[at, 1, 0], [at, 0, 1]];
  return { kind: "natural", bars: 0, plan: { bStart, keys }, cold: breath === COLD_BREATH_S, soft: gentle };
}

// How much louder the next song plays from `bStart` than the current one's last seconds, in dB.
function levelJump(a, b, spanA, bStart) {
  return levelOver(b, bStart, bStart + LEVEL_SPAN_S) - levelOver(a, spanA.end - LEVEL_SPAN_S, spanA.end);
}

// With the styles a natural end joins the next song in a short crossfade over its last ring: the next song from its
// first sound, muffled a little, in full JOIN_S later (NATURAL_IN_S and more muffled when it is NATURAL_JUMP_DB
// louder) as the current one fades out. Null without the filters or the room the kernel wants after the mix.
function softJoin(a, b, spanA, spanB, ended, options) {
  if (!options.can.has("gate") || !options.can.has("filter")) return null;
  const bStart = spanB.sound;
  const jump = levelJump(a, b, spanA, bStart);
  const [length, muffle] = jump >= NATURAL_JUMP_DB ? [NATURAL_IN_S, NATURAL_IN_MUFFLE] : [JOIN_S, JOIN_MUFFLE];
  const at = Math.min(ended - JOIN_OVERLAP_S, a.duration - endRoom(options) - length);
  if (!(at > options.earliest)) return null;
  return { bStart, keys: [[at, 1, 0, 1, 1, 0, muffle], [at + length, 0, 1, 1, 1, 0, 0]] };
}

// After the end, a next song NATURAL_JUMP_DB louder at its start than the current song's last seconds comes in
// muffled and low and rises to full over NATURAL_IN_S, the current song silent by then; null for the cut, when it is
// not that much louder, without the filters, or without the room the kernel wants after the mix.
function risingIn(a, b, spanA, bStart, at, options) {
  if (!options.can.has("filter") || a.duration - (at + NATURAL_IN_S) < endRoom(options)) return null;
  const jump = levelJump(a, b, spanA, bStart);
  if (!(jump >= NATURAL_JUMP_DB)) return null;
  return [
    [at, 1, 0, 1, 1, 0, 0],
    [at + SWAP_AHEAD_S, 0, NATURAL_IN_GAIN, 1, 1, 0, NATURAL_IN_MUFFLE],
    [at + NATURAL_IN_S, 0, 1, 1, 1, 0, 0],
  ];
}

// A swap on a bar, for songs with a beat that cannot share a tempo. The current song plays whole, bass included, up
// to the end of a phrase; under its last bar the next song's intro rises without its bass; on that bar's end the
// basses change hands and the next song's first bar lands in full, while the current song fades out, bassless, over
// three quarters of a bar, so that nothing stops dead. Null when the current song fades out by itself (a crossfade follows that
// fade) or the next song has nothing before its first bar to come in from.
function barSwap(a, b, spanA, spanB, options) {
  const barsA = barsOf(a);
  const barsB = barsOf(b);
  if (beatless(barsA, barsB) || spanA.silent - spanA.end >= OWN_FADE_S) return null;
  const bar = barLength(barsA, spanA.end);
  const tail = swapTail(bar);
  const latest = Math.min(spanA.end, a.duration - endRoom(options)) - tail;
  let last = barsA.findLastIndex((time) => time <= latest);
  last = phraseLast(a, barsA, last);
  const first = barsB.findIndex((time) => time >= spanB.start - 0.05);
  if (last < 0 || first < 0) return null;
  const swapAt = barsA[last];
  const entry = barsB[first];
  const lead = Math.min(bar, entry);
  const aStart = swapAt - lead;
  if (lead < SWAP_IN_S + 2 * SWAP_AHEAD_S || !(aStart > options.earliest) || !(entry + tail < b.duration)) return null;
  const handOver = Math.min(bar / 8, lead / 2);  // the basses change hands over the last half beat
  const intro = lead - handOver > SWAP_IN_S ? [[swapAt - handOver, 1, SWAP_INTRO_GAIN, 1, 0]] : [];
  const keys = [
    [aStart, 1, 0, 1, 0],
    ...intro,
    [swapAt - SWAP_AHEAD_S, SWAP_OUT_GAIN, 1, 0, 1],
    [swapAt + tail, 0, 1, 0, 1],
  ];
  return { kind: "swap", bars: 0, plan: { bStart: entry - lead, keys } };
}

// The mix from song `a` into song `b`, or why there is none. A song: { duration, analysis, structure, attributes },
// where all but the duration may be missing. options: { style, maxSeconds, albums, earliest (A's earliest start) }.
// Dolby Atmos goes out as spatial objects, which only a kernel with the "atmos" feature mixes. Apple's player says
// what a song plays in only once it has started (`atmos`); before that the catalog says whether it has an Atmos
// version, and `atmosPlays` whether such songs were seen to play in it here (unknown counts as yes).
function inAtmos(song, atmosPlays) {
  if (typeof song.atmos === "boolean") return song.atmos;
  return atmosPlays !== false && (song.attributes?.audioTraits ?? []).includes("atmos");
}

// `options.can` holds what the kernel can play beyond volumes, lows and speed (Ampify.automix.state().features): an
// older one gets the plans it always took.
function planMix(a, b, given) {
  const options = { ...given, can: given.can ?? new Set() };
  return withVoiceOut(a, chooseMix(a, b, options), options);
}

// The current song's singer turned down over the first third of the mix, as Apple Music does on the iPhone, when that
// singer still sings there: with a kernel that has it ("voice-out"). Sing's light filter does it on a stereo stream,
// so a song in Dolby Atmos is left as it is.
function withVoiceOut(a, mix, options) {
  const keys = mix.plan?.keys;
  if (["ring", "smart", "glide"].includes(mix.kind)) return mix;  // Apple turns no singer down in these
  if (!options.can.has("voice-out") || !keys || keys.length < 2 || inAtmos(a, options.atmosPlays)) return mix;
  const from = keys[0][0];
  const to = keys[keys.length - 1][0];
  if (!(to > from) || vocalShare(a, from, to) < VOICE_OUT_SUNG) return mix;
  const voiceOut = { from, to: from + (to - from) * VOICE_OUT_PART, keep: VOICE_OUT_KEEP };
  return { ...mix, plan: { ...mix.plan, voiceOut } };
}

function chooseMix(a, b, options) {
  if (options.style === "Off") return { kind: "none", why: "off" };
  const atmosA = inAtmos(a, options.atmosPlays);
  if (!options.can.has("atmos")) {
    if (atmosA) return { kind: "none", why: "this song plays in Dolby Atmos" };
    if (inAtmos(b, options.atmosPlays)) return { kind: "none", why: "it plays in Dolby Atmos" };
  }
  // Armed for the next song, Apple's player stops a song in Dolby Atmos at once: the kernel carries it before, and
  // cannot cut on the plan's beat.
  if (atmosA) {
    options.can = new Set([...options.can].filter((feature) => feature !== "cut"));
    options.atmosA = true;
  }
  if (options.albums && sameAlbumInOrder(a, b)) return { kind: "none", why: "the next song of the same album" };
  if (noMixGenre(a) || noMixGenre(b)) return { kind: "none", why: "classical music or speech" };
  const spanA = musicalSpan(a);
  const spanB = musicalSpan(b);
  const gentle = soft(a, "ending");
  if (options.style !== "Crossfade only") {
    const mix = shapedMix(a, b, spanA, spanB, options, gentle);
    if (mix) return mix;
  }
  const fade = crossfade(a, b, spanA, spanB, options);
  if (!fade) return { kind: "none", why: "no room for a mix" };
  return { ...fade, why: crossfadeWhy(a, b, spanA, options, gentle) };
}

// The mix other than a crossfade, or null. A soft ending breathes before the next song (or fades as Apple's player
// would when it has no silence to breathe in); otherwise a mix on the beat, a hit's own end when none follows it, and
// for two songs that cannot share a tempo an echo out, the next landing on the bar.
function shapedMix(a, b, spanA, spanB, options, gentle) {
  if (options.style === "Like Apple") return appleMix(a, b, options);
  const ending = naturalEnd(a, b, spanA, spanB, options);
  if (gentle) return ending;
  if (options.can.has("gate")) {
    // A song that stops on a hit and no mix on the beat: its own end, else the styles that need no common tempo.
    const beat = beatStyled(a, b, spanA, spanB, options);
    if (beat || ending) return beat ?? ending;
    return freeStyled(a, b, spanA, spanB, options);
  }
  const beat = beatMix(a, b, spanA, spanB, options);
  if (beat || ending) return beat ?? ending;
  return options.can.has("echo") ? echoSwap(a, b, spanA, spanB, options) : barSwap(a, b, spanA, spanB, options);
}

// Why a crossfade rather than a mix on the beat, for the log: the first thing in the way.
function crossfadeWhy(a, b, spanA, options, gentle) {
  if (options.style === "Crossfade only") return "";
  if (gentle) return "this song ends softly";
  const ownFade = spanA.silent - spanA.end >= OWN_FADE_S ? "this song fades out by itself" : "";
  return beatless(barsOf(a), barsOf(b)) || ownFade || "no room for a swap on a bar";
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
  const local = (Ampify.locale ?? "").split("-")[1]?.toLowerCase();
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

// A song that repeats is its own next song, so the key stays the same round after round: back near its start, it has
// started over, and the next round is decided anew.
const STARTED_OVER_S = 5;
let lastTime = 0;
function startedOver(state) {
  const back = state.current.name === state.next.name && state.current.time < lastTime - STARTED_OVER_S;
  lastTime = state.current.time;
  return back;
}

function minutes(time) {
  const whole = Math.max(0, Math.round(time));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

// How a song left to its own end goes into the next one, for the log.
function endingNote(decision) {
  if (decision.joined) {
    return decision.soft ? "this song left to end softly, the next one crossfading in under its last sound"
                         : "this song to its last hit, the next one crossfading in under its ring";
  }
  if (decision.soft) return "this song left to end softly, then a breath";
  return decision.cold ? "this song to its last hit, then a cold cut" : "this song to its last hit, then a breath";
}

function speedNote(rate) {
  if (!rate || rate === 1) return "";
  return `, this song ${Math.abs((rate - 1) * 100).toFixed(1)} % ${rate > 1 ? "faster" : "slower"}`;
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
  if (!now.current || !now.next || keyOf(now) !== key) return;
  const song = (played, info) => ({ id: played.id || played.name, duration: played.duration, analysis: info?.analysis,
                                    structure: info?.structure, attributes: info?.attributes, atmos: played.atmos });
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
  if (startedOver(state)) decidedFor = "";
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
  const through = { crossover: ", through the crossover", stabs: ", the next song in stabs until its drop",
                    drop: ", the next song dropping in full" }[decision.style] ?? "";
  const kinds = {
    beat: `${decision.bars} bars on the beat${through}${speedNote(decision.plan.rate)}`,
    loop: `${decision.bars} bars on the beat over this song's last bar, looped${through}${speedNote(decision.plan.rate)}`,
    roll: "this song's last bar rolled into the next song's drop",
    swap: "a swap on a bar",
    echo: "an echo out on a bar",
    natural: endingNote(decision),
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
