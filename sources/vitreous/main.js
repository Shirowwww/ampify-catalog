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

function markers(timestamps, maximum = 100000) {
    return Array.isArray(timestamps) && timestamps.length <= maximum
        ? [...new Set(timestamps.filter(time => Number.isFinite(time) && time >= 0))].sort((a, b) => a - b)
        : [];
}
function usableGrid(points) {
    if (points.length < 2) return [];
    let valid = 0;
    for (let i = 1; i < points.length; ++i) if (validInterval(points[i] - points[i - 1])) ++valid;
    // Entirely/mostly implausible grids should never obscure the live beat.
    return valid / (points.length - 1) >= 0.5 ? points : [];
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
        const grid = results?.[id]?.beats;
        beats = usableGrid(markers(grid?.beatsInMilliseconds));
        bars = beats.length ? markers(grid?.barsInMilliseconds, 30000) : [];
        if (beats.length) {
            if (gridCache.size >= 8) gridCache.delete(gridCache.keys().next().value);
            gridCache.set(id, { beats, bars });
        }
    } catch {
        // The renderer follows live audio until a usable grid is available.
    }
}

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const get = (key, fallback) => {
    try { return Ampify.config.get(key, fallback); } catch { return fallback; }
};
function number(value, fallback, low, high) {
    if (typeof value !== "number" && !(typeof value === "string" && value.trim())) return fallback;
    const n = Number(value);
    return Number.isFinite(n) ? clamp(n, low, high) : fallback;
}
function settingNumber(key, fallback, low, high) { return number(get(key, fallback), fallback, low, high); }
function settingBool(key, fallback) {
    const v = get(key, fallback);
    return v === true || v === "true" || (v !== false && v !== "false" && fallback);
}
function backdropMode() {
    const value = get("background-mode", "Liquid Pulse");
    return ["Silk Flow", "Contour Flow", "Satin Gradient", "Aurora", "Fluid", "Liquid Pulse", "Still artwork", "Solid ink"].includes(value)
        ? value : "Liquid Pulse";
}
function canPose(mode) {
    return mode === "Liquid Pulse" &&
        !settingBool("reduce-motion", false) && settingBool("moving-artwork", true) &&
        settingNumber("background-opacity", 73, 0, 100) > 0;
}
function beatSource() {
    return "Automatic";
}
let catalogWanted = false;
let currentMode = "";
function cancelCatalog() {
    ++requestId;
    catalogWanted = false;
    catalogId = "";
    beats = [];
    bars = [];
}
function playerState() {
    try { return Ampify.player.state() || {}; } catch { return {}; }
}
function beatReading(source) {
    try { return Ampify.music.beat({ source }); } catch { return null; }
}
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

let catalogDelayMs = referenceCatalogDelayMs;
let observedDelays = [];
let liveAnchor;

function resetFrame() {
    audible = 0; lastFrame = 0; previousMid = 0;
    energy = { bass: 0, rise: 0, sustained: 0 };
}
function observe(frame) {
    if (!frame || typeof frame !== "object") return;
    const now = Date.now();
    if (lastFrame && now - lastFrame > 350) { resetFrame(); rest(); }
    const seconds = lastFrame ? clamp((now - lastFrame) / 1000, 0.01, 0.2) : 0.05;
    const validRms = Number.isFinite(frame.rms) ? clamp(frame.rms, 0, 1) : 0;
    const validPeak = Number.isFinite(frame.peak) ? clamp(frame.peak, 0, 1) : 0;
    const target = clamp((Math.max(validRms, validPeak * 0.23) - 0.00065) / 0.0014, 0, 1);
    const wasAudible = audible >= 0.02;
    audible = target + (audible - target) * Math.exp(-seconds / (target > audible ? 0.020 : 0.12));
    if (audible < 0.02) audible = 0;
    lastFrame = now;
    const bands = Array.isArray(frame.bands) ? frame.bands : [];
    const approach = (previous, next, tau) => next + (previous - next) * Math.exp(-seconds / tau);
    const samples = [0, 1, 2, 4, 5, 6, 7].every(i => Number.isFinite(bands[i]));
    const mid = samples ? (clamp(bands[4], 0, 1) + clamp(bands[5], 0, 1) + clamp(bands[6], 0, 1) + clamp(bands[7], 0, 1)) / 4 : 0;
    const low = samples ? (clamp(bands[0], 0, 1) + clamp(bands[1], 0, 1) + clamp(bands[2], 0, 1)) / 3 : 0;
    const targetRise = samples ? clamp((mid - previousMid) * 3, 0, 1) : 0;
    energy.bass = approach(energy.bass, clamp((low - 0.48) * 1.3, 0, 1), 0.24);
    energy.rise = approach(energy.rise, targetRise, targetRise > energy.rise ? 0.04 : 0.14);
    energy.sustained = approach(energy.sustained, clamp((mid - 0.42) * 0.8, 0, 1), 0.17 + 0.25 * vocalSmoothing);
    previousMid = mid;
    if (wasAudible !== (audible >= 0.02)) tick();
}

function nearestMarker(markers, time) {
    const index = lastMarkerAt(markers, time);
    const before = markers[index] ?? -Infinity;
    const after = markers[index + 1] ?? Infinity;
    return time - before <= after - time ? before : after;
}

function readLive(reading, position) {
    if (reading?.source !== "sound" || !Number.isFinite(reading.bpm) || !(reading.bpm >= 35 && reading.bpm <= 275) ||
        !Number.isFinite(reading.confidence) || reading.confidence < 0.10 || reading.confidence > 1) {
        liveAnchor = undefined;
        return null;
    }
    const period = 60000 / reading.bpm;
    const at = reading.beats?.[0]?.at;
    const last = Number.isFinite(at) ? at : -reading.phase * period;
    if (!Number.isFinite(last) || Math.abs(last) > period * 3 || !Number.isFinite(position)) return null;
    const clock = position + last;
    const index = liveAnchor ? liveAnchor.index + Math.round((clock - liveAnchor.clock) / period) : 0;
    liveAnchor = { clock, index };
    return { period, last, index, bpm: reading.bpm, confidence: reading.confidence };
}

function refineCatalogDelay(live, song, position, rate) {
    if (!live || live.confidence < 0.32 || song?.source !== "song" || !Number.isFinite(song.confidence) || song.confidence < 0.99) {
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
    // Real beat grids have 220ms+ intervals. An invalid dense catalog grid
    // cannot flood the native API (128 poses maximum).
    for (let i = lastMarkerAt(beats, gridPosition) + 1, seen = 0; i < beats.length && seen < 80; ++i, ++seen) {
        const at = (beats[i] - gridPosition) / rate;
        if (at >= poseHorizonMs || times.size >= 120) break;
        if (validInterval(beats[i + 1] - beats[i]) || validInterval(beats[i] - beats[i - 1])) add(at);
    }
    if (live) {
        for (let at = live.last + timingTrimMs; at < poseHorizonMs; at += live.period) {
            add(at);
        }
    }
    return [...times].sort((a, b) => a - b);
}

function rest() {
    if (!resting) { try { Ampify.artwork.rest(); } catch {} }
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
    const mode = backdropMode();
    if (!canPose(mode)) { rest(); return; }
    const state = playerState();
    if (!state.playing) { rest(); return; }
    const id = typeof state.track?.catalogId === "string" ? state.track.catalogId : "";
    const source = beatSource();
    const wantsCatalog = source !== "Live audio" && !!id;
    if (mode !== currentMode || id !== catalogId || wantsCatalog !== catalogWanted) {
        if (currentMode && (mode !== currentMode || id !== catalogId)) resetFrame();
        rest();
        ++requestId;
        currentMode = mode;
        catalogId = id;
        catalogWanted = wantsCatalog;
        if (wantsCatalog) void loadBeats(id);
        else { beats = []; bars = []; }
    }
    // The host may leave its analysis subscription alive until the theme
    // stops. Do not submit neutral pose sequences during silence/stale input.
    if (!Number.isFinite(now) || !lastFrame || now - lastFrame > 350 || audible < 0.02 || !(state.positionMs > 0)) {
        if (lastFrame && now - lastFrame > 350) resetFrame();
        rest();
        return;
    }
    const strength = 1;
    vocalSmoothing = 0.85;
    timingTrimMs = 0;
    const song = source === "Live audio" ? null : beatReading("song");
    const sound = source === "Catalog when available" && song?.source === "song" && beats.length
        ? null : beatReading("sound");
    if ((song?.source === "song" && song.playing === false) || (sound?.source === "sound" && sound.playing === false)) {
        rest();
        return;
    }
    const position = song?.source === "song" && Number.isFinite(song.positionMs) ? song.positionMs
        : sound?.source === "sound" && Number.isFinite(sound.positionMs) ? sound.positionMs : state.positionMs;
    if (!Number.isFinite(position) || position < 0) { rest(); return; }
    let rawRate;
    try { rawRate = Ampify.player.rate?.(); } catch {}
    const rate = number(rawRate, 1, 0.5, 2);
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
    disagreedMs = disagree ? disagreedMs + Math.min(elapsed, 1000) : 0;
    const target = live &&
        (!sample || source === "Live audio" || (source === "Automatic" && disagreedMs >= 1200)) ? 1 : 0;
    if (seek || resting || source === "Live audio") liveWeight = target;
    liveWeight = target + (liveWeight - target) * Math.exp(-Math.min(elapsed, refreshMs) / 180);
    const initialWeight = liveWeight;

    const amplitude = clamp(audible, 0, 1.5);
    const poses = [];
    for (const at of poseTimes(source === "Live audio" ? Infinity : gridPosition, live, rate, 12)) {
        if (at === 0 && !seek && !resting) continue;
        const grid = source === "Live audio" ? null : coverMotionAt(gridPosition + at * rate);
        const heard = soundMotionAt(live, at, grid);
        const weight = target + (initialWeight - target) * Math.exp(-at / 180);
        const blend = i => (grid || neutral)[i] * (1 - weight) + heard[i] * weight;
        const accent = amplitude * blend(0);
        const strum = energy.rise * 0.7;
        const drift = energy.sustained * 0.42;
        // Long, low-amplitude sway with restrained zoom on a hit. The
        // pose API changes only geometry; no animated opacity/filter.
        const p = (position + at * rate) / 1000;
        const swell = energy.bass * amplitude;
        poses.push({
            at,
            scale: 1 + clamp(accent * 0.023 + swell * 0.012, 0, 0.045),
            x: clamp(amplitude * (0.62 * Math.sin(p * 0.21) + blend(1) * 0.26 + strum * 0.12), -1, 1) * 21,
            y: clamp(amplitude * (0.62 * Math.cos(p * 0.17 + 0.7) + blend(2) * 0.21 - drift * 0.12), -1, 1) * 14,
            rotate: clamp(amplitude * (0.48 * Math.sin(p * 0.14) + blend(3) * 0.27), -1, 1) * 0.60,
            easing: "linear"
        });
    }
    if (!poses.length || !poses.every(p => [p.at,p.scale,p.x,p.y,p.rotate].every(Number.isFinite))) return;
    try {
        if (Ampify.artwork.play(poses)) resting = false;
    } catch { rest(); }
}

Ampify.ready.then(() => {
    if (!Ampify.artwork?.play || !Ampify.music?.beat || !Ampify.audio?.onFrame) return;
    let timer, unsubscribe;
    let period = 0, sampling = false, registered = false, stopped = false, listenerVersion = 0;
    function cadence(next) {
        if (period === next) return;
        if (timer !== undefined) clearInterval(timer);
        period = next;
        timer = next ? setInterval(update, next) : undefined;
    }
    function acquireFrames() {
        if (sampling) return;
        sampling = true;
        // 1.8.11 returns Boolean, accumulating callbacks until theme
        // teardown; it cannot be unsubscribed. Register at most ONCE for
        // that host. A newer host may return a true disposer.
        if (registered) return;
        registered = true;
        try {
            const myVersion = ++listenerVersion;
            const lease = Ampify.audio.onFrame(frame => {
                if (sampling && !stopped && myVersion === listenerVersion) observe(frame);
            });
            unsubscribe = typeof lease === "function" ? lease : undefined;
        } catch { sampling = false; }
    }
    function releaseFrames() {
        if (!sampling) return;
        sampling = false;
        if (typeof unsubscribe === "function") {
            try { unsubscribe(); registered = false; ++listenerVersion; } catch { /* retain the gate */ }
        }
        unsubscribe = undefined;
        resetFrame();
    }
    function update() {
        if (stopped) return;
        const playing = !!playerState().playing;
        const mode = backdropMode();
        if (!playing || !canPose(mode)) {
            releaseFrames();
            rest();
            if (catalogWanted || catalogId) cancelCatalog();
            currentMode = "";
            // Only a light settings check while playing in a dormant mode;
            // no analysis, beat lookups, or pose submissions.
            cadence(playing ? 2000 : 0);
            return;
        }
        acquireFrames();
        cadence(refreshMs);
        tick();
    }
    function onTrackChange() {
        if (stopped) return;
        // Local songs can have no catalog ID. A real track event always
        // clears the previous song’s amplitude and gesture; valid same-ID
        // catalog data can stay cached.
        resetFrame();
        rest();
        update();
    }
    Ampify.player.on("statechange", update);
    Ampify.player.on("trackchange", onTrackChange);
    update();
    Ampify.onStop(() => {
        stopped = true;
        cancelCatalog();
        cadence(0);
        Ampify.player.off("statechange", update);
        Ampify.player.off("trackchange", onTrackChange);
        releaseFrames();
        rest();
    });
});
