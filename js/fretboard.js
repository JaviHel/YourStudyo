// fretboard.js: draws a chord diagram from the data in chords.js, plus the mini metronome.
(function () {
  "use strict";

  // ---- music math: notes are numbers 0-11 (C = 0), compared with mod 12 ----
  const TUNING = [4, 9, 2, 7, 11, 4]; // E A D G B E, low to high
  const NOTES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
  const INTERVALS = ["R", "b2", "2", "b3", "3", "4", "b5", "5", "b6", "6", "b7", "7"]; // by half-steps above the root
  const MODES = { dedos: "Dedos", notas: "Notas", intervalos: "Intervalos" };

  // ---- strumming patterns: 2 slots per beat (eighth notes), one saved pattern per time signature ----
  const STROKES = ["d", "u", "-"]; // down, up, silence
  const SYMBOL = { d: "↓", u: "↑", "-": "−" };
  const DESC = { d: "abajo", u: "arriba", "-": "silencio" };
  const counts = (beats) => Array.from({ length: beats * 2 }, (_, i) => (i % 2 === 0 ? String(i / 2 + 1) : "y")); // 4/4: 1 y 2 y 3 y 4 y
  const validPattern = (p, beats) => Array.isArray(p) && p.length === beats * 2 && p.every((v) => STROKES.includes(v));
  const defaultPattern = (beats) => beats === 4
    ? ["d", "-", "d", "u", "-", "u", "d", "u"]
    : Array.from({ length: beats * 2 }, (_, i) => (i % 2 === 0 ? "d" : i % 4 === 3 ? "u" : "-"));

  // ---- chord progression: one chord per bar, "-" is a silent bar ----
  const PROG_LEN = 8; // eight bars
  const shortName = (name) => name.split(" (")[0]; // "Dm (Re Menor)" -> "Dm"
  const CYCLE = ["-", ...CHORDS.map((c) => c.name)]; // the order the clicks walk through
  const defaultProgression = () => ["C", "Am", "F", "G", "C", "Am", "F", "G"].map((x) => (CHORDS.find((c) => shortName(c.name) === x) || { name: "-" }).name);

  // ---- diagram geometry (internal units; CSS scales the whole drawing) ----
  const FRETS = 4, X0 = 15, DX = 18, NUT_Y = 25, DY = 30;

  const $ = (id) => document.getElementById(id);
  const saved = YS.load("fretboard", {}) || {};
  const patterns = saved.patterns && typeof saved.patterns === "object" ? { ...saved.patterns } : {};
  if (!patterns[4] && validPattern(saved.pattern, 4)) patterns[4] = saved.pattern;
  const state = {
    chord: CHORDS.some((c) => c.name === saved.chord) ? saved.chord : CHORDS[0].name,
    mode: Object.keys(MODES).includes(saved.mode) ? saved.mode : "dedos",
    patterns,
    progression: Array.isArray(saved.progression) // an older, shorter save keeps its chords and gets silent bars after them
      ? Array.from({ length: PROG_LEN }, (_, i) => (CYCLE.includes(saved.progression[i]) ? saved.progression[i] : "-"))
      : defaultProgression(),
  };
  const save = () => YS.save("fretboard", { version: 1, ...state });

  // Typo check for hand-written data: each fretted string needs exactly one finger, the others none.
  CHORDS.forEach((chord) => {
    for (let i = 0; i < 6; i++) {
      const top = chord.grid[0][i];
      const fingers = chord.grid.slice(1).filter((row) => row[i] > 0).length;
      const ok = top === "-" ? fingers === 1 : (top === "x" || top === "o") && fingers === 0;
      if (!ok) console.warn(`chords.js: check string ${i + 1} of ${chord.name}`);
    }
  });

  function labelFor(finger, note, interval) {
    if (state.mode === "dedos") return finger || "";
    return state.mode === "notas" ? NOTES[note] : INTERVALS[interval];
  }

  function drawChord() {
    const chord = CHORDS.find((c) => c.name === state.chord);
    const rootNote = NOTES.indexOf(chord.root);
    const intervalOf = (note) => (note - rootNote + 12) % 12; // half-steps above the root
    const x = (i) => X0 + DX * i;
    let s = `<rect class="d-board" x="5" y="25" width="110" height="${FRETS * DY}" rx="4"/>`;

    for (let k = 1; k <= FRETS; k++) s += `<line class="d-fret" x1="15" y1="${NUT_Y + DY * k}" x2="105" y2="${NUT_Y + DY * k}"/>`;
    s += chord.startFret === 1
      ? `<line class="d-nut" x1="13" y1="25" x2="107" y2="25"/>`
      : `<line class="d-fret" x1="15" y1="25" x2="105" y2="25"/><text class="d-fretno" x="137" y="45">${chord.startFret}fr</text>`;
    for (let i = 0; i < 6; i++) s += `<line class="d-string" x1="${x(i)}" y1="25" x2="${x(i)}" y2="${NUT_Y + DY * FRETS}"/>`;

    for (let i = 0; i < 6; i++) { // above the nut: muted (X) or open (ring)
      const top = chord.grid[0][i];
      if (top === "x") s += `<g class="d-x"><line x1="${x(i) - 4}" y1="8" x2="${x(i) + 4}" y2="16"/><line x1="${x(i) + 4}" y1="8" x2="${x(i) - 4}" y2="16"/></g>`;
      if (top === "o") {
        const iv = intervalOf(TUNING[i]), root = iv === 0 ? " root" : "";
        s += `<circle class="d-ring${root}" cx="${x(i)}" cy="12" r="6.5"/>`;
        if (state.mode !== "dedos") s += `<text class="d-open${root}" x="${x(i)}" y="12">${labelFor(0, TUNING[i], iv)}</text>`;
      }
    }

    for (let r = 1; r <= FRETS; r++) { // dots: note = (open string + fret) mod 12
      const row = chord.grid[r];
      if (!row) continue;
      row.forEach((finger, i) => {
        if (!(finger > 0)) return;
        const note = (TUNING[i] + chord.startFret + r - 1) % 12, iv = intervalOf(note);
        const cy = NUT_Y + DY * (r - 1) + DY / 2;
        s += `<circle class="${iv === 0 ? "d-root" : "d-dot"}" cx="${x(i)}" cy="${cy}" r="8"/>`;
        s += `<text class="d-text" x="${x(i)}" y="${cy}">${labelFor(finger, note, iv)}</text>`;
      });
    }
    $("diagram").innerHTML = `<svg viewBox="0 0 140 ${NUT_Y + DY * FRETS + 5}" role="img" aria-label="Diagrama del acorde ${chord.name}">${s}</svg>`;
    $("chord-title").textContent = chord.name;
  }

  // Row of toggle buttons. Returns a function that re-highlights the active one.
  function chips(box, items, current, pick) {
    items.forEach(([key, label]) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "chip";
      b.textContent = label;
      b.addEventListener("click", () => { pick(key); refresh(); });
      box.appendChild(b);
    });
    const refresh = () => [...box.children].forEach((b, i) => b.setAttribute("aria-pressed", items[i][0] === current()));
    refresh();
    return refresh;
  }

  const refreshChords = chips($("chords"), CHORDS.map((c) => [c.name, c.name]), () => state.chord, (k) => { state.chord = k; save(); drawChord(); });
  function stepChord(dir) { // the arrow buttons under the diagram: one chord at a time, wrapping around
    const at = CHORDS.findIndex((c) => c.name === state.chord);
    state.chord = CHORDS[(at + dir + CHORDS.length) % CHORDS.length].name;
    save();
    drawChord();
    refreshChords();
  }
  $("chord-prev").addEventListener("click", () => stepChord(-1));
  $("chord-next").addEventListener("click", () => stepChord(1));
  chips($("modes"), Object.entries(MODES), () => state.mode, (k) => { state.mode = k; save(); drawChord(); });
  drawChord();

  // ---- strumming pattern editor: the slots follow the metronome's time signature ----
  const strum = $("strum");
  const beatsNow = () => Metronome.state.beats;

  function patternFor(beats) {
    if (!validPattern(state.patterns[beats], beats)) state.patterns[beats] = defaultPattern(beats);
    return state.patterns[beats];
  }

  function renderStrum() {
    const pattern = patternFor(beatsNow()), labels = counts(beatsNow());
    [...strum.querySelectorAll(".slot-btn")].forEach((b, i) => {
      b.textContent = SYMBOL[pattern[i]];
      b.dataset.v = pattern[i];
      b.setAttribute("aria-label", `Casilla ${i + 1} (${labels[i]}): ${DESC[pattern[i]]}`);
    });
  }

  function buildStrum() {
    const labels = counts(beatsNow());
    strum.style.setProperty("--slots", labels.length);
    strum.innerHTML = "";
    labels.forEach((label, i) => {
      const slot = document.createElement("div");
      slot.className = "slot" + (i % 2 === 0 ? " on-beat" : "");
      slot.innerHTML = `<span class="slot-count">${label}</span><button type="button" class="slot-btn"></button>`;
      slot.querySelector("button").addEventListener("click", () => { // each click: down, then up, then silence
        const pattern = patternFor(beatsNow());
        pattern[i] = STROKES[(STROKES.indexOf(pattern[i]) + 1) % STROKES.length];
        save();
        renderStrum();
      });
      strum.appendChild(slot);
    });
    renderStrum();
  }

  // The random pattern keeps the hand moving: down on the numbers, up on the "y". Each slot is strummed or skipped.
  $("strum-random").addEventListener("click", () => {
    const n = beatsNow();
    state.patterns[n] = counts(n).map((_, i) => (i === 0 || Math.random() > 0.3 ? (i % 2 === 0 ? "d" : "u") : "-"));
    save();
    renderStrum();
  });
  $("strum-clear").addEventListener("click", () => {
    const n = beatsNow();
    state.patterns[n] = counts(n).map(() => "-");
    save();
    renderStrum();
  });

  let strumBeats = beatsNow();
  Metronome.on("change", () => { if (strumBeats !== beatsNow()) { strumBeats = beatsNow(); buildStrum(); } });
  buildStrum();

  // The numbered boxes light up on each metronome beat (the engine announces beat 0, 1, 2 ...).
  Metronome.on("beat", (i) => [...strum.children].forEach((slot, j) => slot.classList.toggle("playing", i >= 0 && j === i * 2)));

  // ---- chord progression editor: left click = next chord in the list, right click = previous ----
  const prog = $("prog");
  prog.style.setProperty("--slots", PROG_LEN);

  function renderProg() {
    [...prog.querySelectorAll(".slot-btn")].forEach((b, i) => {
      const v = state.progression[i];
      b.textContent = v === "-" ? "−" : shortName(v);
      b.dataset.v = v === "-" ? "-" : "chord";
      b.setAttribute("aria-label", `Compás ${i + 1}: ${v === "-" ? "silencio" : v}`);
    });
  }

  state.progression.forEach((_, i) => {
    const slot = document.createElement("div");
    slot.className = "slot";
    slot.innerHTML = `<span class="slot-count">Compás ${i + 1}</span><button type="button" class="slot-btn"></button>`;
    const step = (dir) => {
      const at = CYCLE.indexOf(state.progression[i]);
      state.progression[i] = CYCLE[(at + dir + CYCLE.length) % CYCLE.length];
      save();
      renderProg();
    };
    const button = slot.querySelector("button");
    button.addEventListener("click", (e) => step(e.shiftKey ? -1 : 1)); // Shift + click goes back too, for keyboards
    button.addEventListener("contextmenu", (e) => { e.preventDefault(); step(-1); });
    prog.appendChild(slot);
  });

  $("prog-random").addEventListener("click", () => {
    const names = CHORDS.map((c) => c.name), next = [];
    for (let i = 0; i < PROG_LEN; i++) { // any chord from the list, but never the same one twice in a row
      let pick;
      do { pick = names[Math.floor(Math.random() * names.length)]; } while (names.length > 1 && pick === next[i - 1]);
      next.push(pick);
    }
    state.progression = next;
    save();
    renderProg();
  });
  $("prog-clear").addEventListener("click", () => {
    state.progression = state.progression.map(() => "-");
    save();
    renderProg();
  });
  renderProg();

  // ---- mini metronome: same engine as the metronome page, fewer controls ----
  const M = Metronome;
  // const dots = $("m-beats"); // beat circles switched off: the strumming pattern lights up instead
  const refreshSig = chips($("m-timesig"), M.BEAT_OPTIONS.map((n) => [n, n + "/4"]), () => M.state.beats, (n) => M.setBeats(n));

  function renderMetronome() {
    const s = M.state;
    $("m-bpm").textContent = s.bpm;
    $("m-toggle").textContent = s.running ? "Detener" : "Iniciar";
    $("m-toggle").classList.toggle("running", s.running);
    $("m-toggle").setAttribute("aria-pressed", s.running);
    $("m-slider").value = s.bpm;
    // if (dots.children.length !== s.beats) {
    //   dots.innerHTML = "";
    //   for (let i = 0; i < s.beats; i++) dots.insertAdjacentHTML("beforeend", `<span class="beat${i === 0 ? " accent" : ""}"></span>`);
    // }
    refreshSig();
  }

  M.on("change", renderMetronome);
  // M.on("beat", (i) => [...dots.children].forEach((d, j) => d.classList.toggle("on", j === i)));
  $("m-slider").addEventListener("input", () => M.setBpm(Number($("m-slider").value))); // drag to change the tempo fast
  $("m-toggle").addEventListener("click", M.toggle);
  $("m-down").addEventListener("click", () => M.setBpm(M.state.bpm - 1));
  $("m-up").addEventListener("click", () => M.setBpm(M.state.bpm + 1));
  document.addEventListener("keydown", (e) => {
    if (e.code === "Space" && !/^(BUTTON|SELECT|INPUT|TEXTAREA)$/.test(e.target.tagName)) {
      e.preventDefault();
      M.toggle();
    }
  });
  renderMetronome();
})();
