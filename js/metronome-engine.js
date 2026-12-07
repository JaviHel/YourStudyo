// metronome-engine.js: the metronome's brain. It knows nothing about buttons or pages.
// Pages talk to it with: start, stop, toggle, setBpm, setBeats, setVolume, state, and on("beat" | "change", fn).
// Timing idea: a ticker wakes up every 25 ms (it may be late, that's fine). Each time, we look at the
// audio clock and book every click that falls in the next 100 ms at its exact time.
const Metronome = (() => {
  "use strict";

  const KEY = "metronome";
  const BPM_MIN = 30, BPM_MAX = 240, DEFAULT_BPM = 100;
  // const BEAT_OPTIONS = [2, 3, 4, 5, 6]; // 2/4, 5/4 and 6/4 are switched off for now
  const BEAT_OPTIONS = [3, 4];
  const TICK_MS = 25, AHEAD_S = 0.1;
  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

  // ---- settings (restored from localStorage, never trusted blindly) ----
  const saved = YS.load(KEY, {}) || {};
  const bpm0 = Number(saved.bpm), vol0 = Number(saved.volume);
  const state = {
    bpm: Number.isFinite(bpm0) ? clamp(Math.round(bpm0), BPM_MIN, BPM_MAX) : DEFAULT_BPM,
    beats: BEAT_OPTIONS.includes(saved.beats) ? saved.beats : 4,
    volume: Number.isFinite(vol0) ? clamp(vol0, 0, 100) : 70,
  };
  const save = () => YS.save(KEY, { version: 1, ...state });

  // ---- tiny event system: pages subscribe, the engine announces ----
  const listeners = { beat: [], change: [] };
  const emit = (type, arg) => listeners[type].forEach((fn) => fn(arg));

  // ---- audio ----
  let ctx = null, running = false, nextTime = 0, beatIndex = 0, queue = [];

  function click(time, accent) {
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    const peak = Math.max((state.volume / 100) ** 2 * 0.8, 0.0001);
    osc.frequency.value = accent ? 1200 : 800;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(peak, time + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.05);
    osc.connect(gain).connect(ctx.destination);
    osc.start(time);
    osc.stop(time + 0.06);
  }

  function schedule() {
    if (!running) return;
    while (nextTime < ctx.currentTime + AHEAD_S) {
      click(nextTime, beatIndex === 0);
      queue.push({ time: nextTime, beat: beatIndex });
      if (queue.length > 64) queue.shift(); // the screen can't consume it while the tab is hidden
      nextTime += 60 / state.bpm; // read every time, so tempo changes apply to the next click
      beatIndex = (beatIndex + 1) % state.beats;
    }
  }

  // The ticker runs in a Web Worker because browsers slow down timers in background tabs.
  const ticker = (() => {
    let worker = null, interval = null;
    try {
      const code = "let t;onmessage=e=>{clearInterval(t);if(e.data===1)t=setInterval(()=>postMessage(0)," + TICK_MS + ")}";
      worker = new Worker(URL.createObjectURL(new Blob([code], { type: "text/javascript" })));
      worker.onmessage = schedule;
      worker.onerror = () => { worker = null; if (running) start(); };
    } catch (e) { worker = null; }
    function start() {
      stop();
      if (worker) worker.postMessage(1); else interval = setInterval(schedule, TICK_MS);
    }
    function stop() {
      clearInterval(interval); interval = null;
      if (worker) worker.postMessage(0);
    }
    return { start, stop };
  })();

  // Tells the pages which beat is sounding right now (matched against the audio clock).
  function announceBeats() {
    if (!running) return;
    while (queue.length && queue[0].time <= ctx.currentTime) emit("beat", queue.shift().beat);
    requestAnimationFrame(announceBeats);
  }

  // ---- actions ----
  function start() {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); // must be created from a click
    ctx.resume();
    running = true;
    beatIndex = 0;
    queue = [];
    nextTime = ctx.currentTime + 0.06;
    schedule();
    ticker.start();
    requestAnimationFrame(announceBeats);
    emit("change");
  }

  function stop() {
    running = false;
    ticker.stop();
    queue = [];
    emit("beat", -1);
    emit("change");
  }

  function setBpm(value) {
    state.bpm = clamp(Math.round(value), BPM_MIN, BPM_MAX);
    save();
    emit("change");
  }

  function setBeats(n) {
    if (!BEAT_OPTIONS.includes(n)) return;
    state.beats = n;
    beatIndex %= n;
    save();
    emit("change");
  }

  function setVolume(v) {
    state.volume = clamp(Number(v) || 0, 0, 100);
    save();
  }

  return {
    BPM_MIN, BPM_MAX, BEAT_OPTIONS,
    get state() { return { ...state, running }; },
    start, stop, toggle: () => (running ? stop() : start()),
    setBpm, setBeats, setVolume,
    on: (type, fn) => listeners[type].push(fn),
  };
})();
