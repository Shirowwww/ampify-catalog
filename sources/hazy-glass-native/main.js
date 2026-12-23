// Theme script for the stock Ampify 1.8.8 artwork compositor. The playback position and beat grid are both in milliseconds.
let catalogId = "";
let beats = [];
let bars = [];
let requestId = 0;
const referenceCatalogDelayMs = 125;  // Patched output alignment plus the measured pose handoff on this setup.
const refreshMs = 220;
const poseHorizonMs = 500;
const gridCache = new Map();
let timingTrimMs = 0;


function lastMarkerAt(markers, position) {
    let low = 0;
    let high = markers.length;
    while (low < high) {
        const mid = Math.floor((low + high) / 2);
        if (markers[mid] <= position) low = mid + 1;
        else high = mid;
    }
    return low - 1;
}

function gesture(kind, beat) {
    const swing = Math.sin(beat * Math.PI / 2);
    const arc = Math.cos(beat * Math.PI / 2);
    switch (kind) {
        // From a wide lateral arc to a vertical rise and a diagonal figure eight.
        case 0: return [swing, 0.35 * arc, 0.6 * swing];
        case 1: return [0.32 * Math.sin(beat * Math.PI / 3), arc, -0.72 * swing];
        default: return [0.76 * swing, 0.67 * Math.sin(beat * Math.PI), 0.72 * arc];
    }
}

function validInterval(ms) {
    return ms >= 220 && ms <= 1500;
}

function beatAccent(delta, release) {
    if (!Number.isFinite(delta) || delta < -36 || delta >= release) return 0;
    return (1 + Math.cos(Math.PI * delta / (delta < 0 ? 36 : release))) / 2;
}

function coverMotionAt(position) {
    const index = lastMarkerAt(beats, position);
    if (index < 0) return null;
    const currentGap = beats[index + 1] - beats[index];
    const previousGap = beats[index] - beats[index - 1];
    const interval = Number.isFinite(currentGap) ? currentGap : previousGap;
    if (!validInterval(interval)) return null;
    const elapsed = position - beats[index];
    if (elapsed > interval) return null;
    const phase = Math.min(1, elapsed / interval);
    const beat = index + phase;
    const previousInterval = validInterval(previousGap) ? previousGap : interval;
    const easedPhase = phase * phase * (3 - 2 * phase);
    const localInterval = previousInterval + (interval - previousInterval) * easedPhase;
    const tempo = Math.max(0, Math.min(1, (850 - localInterval) / 500));
    const release = Math.max(95, Math.min(interval * 0.43, 245));
    const hit = Math.max(beatAccent(elapsed, release), beatAccent(elapsed - interval, release));
    const barIndex = lastMarkerAt(bars, position);
    const barLength = bars[barIndex + 1] - bars[barIndex] || bars[barIndex] - bars[barIndex - 1];
    const barPhase = barIndex >= 0 && barLength > 0 ? Math.min(1, (position - bars[barIndex]) / barLength) : 0;
    const phrase = barIndex >= 0 ? barIndex / 2 + barPhase / 2 : beat / 8;
    const shape = Math.floor(phrase);
    const blend = (1 - Math.cos(Math.PI * (phrase - shape))) / 2;
    const from = gesture(shape % 3, beat);
    const to = gesture((shape + 1) % 3, beat);
    const [sway, lift, tilt] = from.map((axis, i) => axis + (to[i] - axis) * blend);
    const barHit = Math.max(beatAccent(position - bars[barIndex], release),
                            beatAccent(position - bars[barIndex + 1], release));
    const travel = 0.35 + tempo * 0.24 + hit * 0.19 + barHit * 0.16;
    return [
        hit * (0.30 + tempo * 0.27) + barHit * 0.22,
        sway * travel,
        lift * travel,
        tilt * travel,
        60000 / interval
    ];
}

function markers(timestamps) {
    return Array.isArray(timestamps)
        ? [...new Set(timestamps.filter(time => Number.isFinite(time) && time >= 0))].sort((a, b) => a - b)
        : [];
}

async function loadBeats(id) {
    const currentRequest = ++requestId;
    beats = [];
    bars = [];
    if (!id) return;
    if (gridCache.has(id)) {
        ({ beats, bars } = gridCache.get(id));
        return;
    }
    try {
        const results = await Ampify.music.analysis([id]);
        if (currentRequest !== requestId) return;
        const grid = results[id]?.beats;
        beats = markers(grid?.beatsInMilliseconds);
        bars = markers(grid?.barsInMilliseconds);
        if (beats.length) {
            if (gridCache.size >= 8) gridCache.delete(gridCache.keys().next().value);
            gridCache.set(id, { beats, bars });
        }
    } catch {
        // The renderer follows live audio until a usable grid is available.
    }
}

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const get = (key, fallback) => Ampify.config.get(key, fallback);
const neutral = [0, 0, 0, 0];
let audible = 0;
let lastFrame = 0;
let energy = { bass: 0, rise: 0, sustained: 0 };
let previousMid = 0;
let vocalSmoothing = 0.85;
let liveWeight = 0;
let disagreedMs = 0;
let previousReading;
let resting = true;
let lastDiagnostic = "";
let catalogDelayMs = referenceCatalogDelayMs;
let observedDelays = [];
let liveAnchor;

function observe({ rms, peak, bands }) {
    const now = Date.now();
    const seconds = lastFrame ? clamp((now - lastFrame) / 1000, 0.01, 0.2) : 0.05;
    const wasAudible = audible >= 0.02;
    const signal = Math.max(rms || 0, (peak || 0) * 0.23);
    const target = clamp((signal - 0.00065) / 0.0014, 0, 1);
    audible = target + (audible - target) * Math.exp(-seconds / (target > audible ? 0.020 : 0.034));
    if (audible < 0.02) audible = 0;
    lastFrame = now;
    if (wasAudible !== (audible >= 0.02)) tick();
    if (!bands || bands.length < 8) return;
    const mid = (bands[4] + bands[5] + bands[6] + bands[7]) / 4;
    const low = (bands[0] + bands[1] + bands[2]) / 3;
    const smooth = vocalSmoothing;
    const targetRise = Math.max(0, mid - previousMid) * 3;
    const approach = (previous, next, tau) => next + (previous - next) * Math.exp(-seconds / tau);
    energy.bass = approach(energy.bass, clamp((low - 0.48) * 1.3, 0, 1), 0.24);
    energy.rise = approach(energy.rise, targetRise, targetRise > energy.rise ? 0.04 : 0.14);
    energy.sustained = approach(energy.sustained, clamp((mid - 0.42) * 0.8, 0, 1), 0.17 + 0.25 * smooth);
    previousMid = mid;
}

function nearestMarker(markers, time) {
    const index = lastMarkerAt(markers, time);
    const before = markers[index] ?? -Infinity;
    const after = markers[index + 1] ?? Infinity;
    return time - before <= after - time ? before : after;
}

function readLive(reading, position) {
    if (reading?.source !== "sound" || !(reading.bpm >= 35 && reading.bpm <= 275) ||
        reading.confidence < 0.10) {
        liveAnchor = undefined;
        return null;
    }
    const period = 60000 / reading.bpm;
    const at = reading.beats?.[0]?.at;
    const last = Number.isFinite(at) ? at : -reading.phase * period;
    if (!Number.isFinite(last)) return null;
    const clock = position + last;
    const index = liveAnchor ? liveAnchor.index + Math.round((clock - liveAnchor.clock) / period) : 0;
    liveAnchor = { clock, index };
    return { period, last, index, bpm: reading.bpm, confidence: reading.confidence };
}

function refineCatalogDelay(live, song, position, rate) {
    if (!live || live.confidence < 0.32 || song?.source !== "song" || song.confidence < 0.99) {
        observedDelays = [];
        return;
    }
    const heardPosition = position + live.last * rate;
    const marker = nearestMarker(beats, heardPosition - catalogDelayMs * rate);
    const delay = (heardPosition - marker) / rate;
    if (!Number.isFinite(delay) || Math.abs(delay - referenceCatalogDelayMs) > 32) {
        observedDelays = [];
        return;
    }
    // A bass pattern can hit off-beat. Only consistent readings may adjust the reference alignment.
    if (observedDelays.at(-1)?.beat === marker) return;
    observedDelays.push({ beat: marker, delay });
    if (observedDelays.length > 5) observedDelays.shift();
    if (observedDelays.length < 5) return;
    const sorted = observedDelays.map(value => value.delay).sort((a, b) => a - b);
    if (sorted[4] - sorted[0] > 26) return;
    catalogDelayMs += clamp(sorted[2] - catalogDelayMs, -3, 3);
}

function soundMotionAt(live, ahead, grid) {
    if (!live) return neutral;
    const delta = (ahead - live.last - timingTrimMs) / live.period;
    const localBeat = Math.round(delta);
    const phase = (delta - localBeat) * live.period;
    const width = phase < 0 ? 40 : Math.min(200, live.period * 0.4);
    const hit = Math.abs(phase) < width ? 0.42 * (1 + Math.cos(Math.PI * phase / width)) : 0;
    if (grid) return [hit, grid[1], grid[2] - hit * 0.17, grid[3]];
    const direction = (live.index + localBeat) % 2 ? -1 : 1;
    return [hit, hit * direction, -hit * 0.48, hit * direction * 0.66];
}

function poseTimes(gridPosition, live, rate, step) {
    const times = new Set([0, poseHorizonMs]);
    const add = at => {
        at = Math.round(at);
        if (at > 0 && at < poseHorizonMs) times.add(at);
    };
    for (let at = step; at < poseHorizonMs; at += step) add(at);
    for (let i = lastMarkerAt(beats, gridPosition) + 1; i < beats.length; ++i) {
        const at = (beats[i] - gridPosition) / rate;
        if (at >= poseHorizonMs) break;
        add(at);
    }
    if (live) {
        for (let at = live.last + timingTrimMs; at < poseHorizonMs; at += live.period) {
            add(at);
        }
    }
    return [...times].sort((a, b) => a - b);
}

function rest() {
    if (!resting) Ampify.artwork.rest();
    resting = true;
    previousReading = undefined;
    liveWeight = 0;
    disagreedMs = 0;
    catalogDelayMs = referenceCatalogDelayMs;
    observedDelays = [];
    liveAnchor = undefined;
}

function tick() {
    const now = Date.now();
    if (!get("moving-artwork", true) || get("motion-strength", 100) <= 0) {
        rest();
        return;
    }
    const state = Ampify.player.state();
    if (!state.playing) {
        rest();
        return;
    }
    const id = state.track?.catalogId || "";
    if (id !== catalogId) {
        rest();
        catalogId = id;
        void loadBeats(id);
    }
    const strength = get("motion-strength", 100) / 100;
    vocalSmoothing = get("vocal-smoothing", 85) / 100;
    timingTrimMs = clamp(get("timing-trim", 0), -100, 20);
    const source = get("sync-source", "Automatic");
    const song = source === "Live audio" ? null : Ampify.music.beat({ source: "song" });
    const sound = source === "Catalog when available" && song?.source === "song" && beats.length
        ? null : Ampify.music.beat({ source: "sound" });
    if ((song?.source === "song" && !song.playing) || (sound?.source === "sound" && !sound.playing)) {
        rest();
        return;
    }
    const position = song?.source === "song" ? song.positionMs
        : sound?.source === "sound" ? sound.positionMs : state.positionMs;
    if (!Number.isFinite(position)) {
        rest();
        return;
    }
    const rate = clamp(Ampify.player.rate?.() || 1, 0.5, 2);
    const elapsed = previousReading ? Math.max(0, now - previousReading.now) : 0;
    const seek = previousReading && Math.abs(position - previousReading.position - elapsed * rate) > 230;
    if (seek) rest();
    previousReading = { now, position };

    const live = readLive(sound, position / rate);
    if (source === "Automatic" && !seek) refineCatalogDelay(live, song, position, rate);
    const gridPosition = position - (catalogDelayMs + timingTrimMs) * rate;
    const sample = source === "Live audio" ? null : coverMotionAt(gridPosition);
    const ratio = sample && live ? sample[4] * rate / live.bpm : 1;
    const normalizedRatio = ratio > 1.6 ? ratio / 2 : ratio < 0.63 ? ratio * 2 : ratio;
    const disagree = live?.confidence >= 0.22 && Math.abs(normalizedRatio - 1) > 0.12;
    disagreedMs = disagree ? disagreedMs + elapsed : 0;
    const target = live &&
        (!sample || source === "Live audio" || (source === "Automatic" && disagreedMs >= 1200)) ? 1 : 0;
    if (seek || resting || source === "Live audio") liveWeight = target;
    liveWeight = target + (liveWeight - target) * Math.exp(-Math.min(elapsed, refreshMs) / 180);
    const initialWeight = liveWeight;

    const amplitude = position > 0 && now - lastFrame < 150 ? audible * strength : 0;
    const instruments = get("instrument-motion", true);
    const extras = get("extra-artwork-effects", false);
    const pulses = get("beat-pulses", true);
    if (get("runtime-logging", false)) {
        const diagnostic = JSON.stringify({ source, strength, timingTrimMs, instruments, extras, pulses });
        if (diagnostic !== lastDiagnostic) {
            lastDiagnostic = diagnostic;
            Ampify.log("Beat Sync settings applied " + diagnostic);
        }
    } else {
        lastDiagnostic = "";
    }
    const step = get("motion-quality", "Smooth") === "Balanced" ? 32 : 12;
    const poses = [];
    for (const at of poseTimes(source === "Live audio" ? Infinity : gridPosition, live, rate, step)) {
        if (at === 0 && !seek && !resting && amplitude > 0) continue;
        const grid = source === "Live audio" ? null : coverMotionAt(gridPosition + at * rate);
        const heard = soundMotionAt(live, at, grid);
        const weight = target + (initialWeight - target) * Math.exp(-at / 180);
        const blend = i => (grid || neutral)[i] * (1 - weight) + heard[i] * weight;
        const accent = pulses ? amplitude * blend(0) : 0;
        const strum = instruments || extras ? energy.rise * 0.7 : 0;
        const drift = instruments || extras ? energy.sustained * 0.42 : 0;
        poses.push({
            at,
            scale: 1 + (accent * 0.048 + (instruments || extras ? energy.bass * amplitude * 0.036 : 0)) / 1.15,
            x: clamp(amplitude * (blend(1) + strum), -1, 1) * 54.6,
            y: clamp(amplitude * (blend(2) - drift - (extras ? accent * 0.20 : 0)), -1, 1) * 36,
            rotate: clamp(amplitude * (blend(3) + strum * 0.52), -1, 1) * 2,
            easing: "linear"
        });
    }
    if (Ampify.artwork.play(poses)) {
        resting = false;
    }
}

Ampify.ready.then(() => {
    if (!Ampify.artwork?.play || !Ampify.music?.beat) return;
    const unsubscribe = Ampify.audio.onFrame(observe);
    const timer = setInterval(tick, refreshMs);
    Ampify.player.on("statechange", tick);
    Ampify.player.on("trackchange", tick);
    tick();
    Ampify.onStop(() => {
        ++requestId;
        clearInterval(timer);
        Ampify.player.off("statechange", tick);
        Ampify.player.off("trackchange", tick);
        if (typeof unsubscribe === "function") unsubscribe();
        rest();
    });
});
