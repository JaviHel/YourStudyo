// scales.js: draws the horizontal fretboard and wires the controls. The music math is in scales-math.js.
(function () {
  "use strict";
  const { OPEN, NOTES, SPANISH, INTERVALS, FRETS, SCALES, allBoxes, octaveRun, fingerFor, shapesOnNeck } = ScaleMath;
  const { chips } = UI;
  const $ = (id) => document.getElementById(id);
  const board = $("board");

  // ---- state, restored from localStorage and checked ----
  const saved = YS.load("scales", {}) || {};
  const oneOf = (v, list, fallback) => (list.includes(v) ? v : fallback);
  const state = {
    root: Number.isInteger(saved.root) && saved.root >= 0 && saved.root < 12 ? saved.root : 9, // A
    scale: oneOf(saved.scale, Object.keys(SCALES), "penta_major"),
    position: Number.isInteger(saved.position) && saved.position >= 0 ? saved.position : 0,
    view: oneOf(saved.view, ["posicion", "escala", "todas"], "posicion"),
    range: oneOf(saved.range, ["caja", "octava"], "caja"),
    mode: oneOf(saved.mode, ["dedos", "notas", "intervalos"], "dedos"),
    guide: saved.guide !== false,
  };
  const save = () => YS.save("scales", { version: 1, ...state });

  // What is selected right now: the scale, all its positions, the chosen position, and the notes to highlight.
  function current() {
    const scale = SCALES[state.scale], boxes = allBoxes(state.root, scale);
    const pos = state.position % boxes.length, cells = boxes[pos];
    return { scale, boxes, pos, cells, sel: state.range === "octava" ? octaveRun(cells, state.root) : cells };
  }

  // The notes in the order you would play them: up, then back down (the two ends are not repeated).
  // A pitch that exists on two strings is played once.
  function sequence() {
    const seen = new Set();
    const up = current().sel.slice().sort((a, b) => a.pitch - b.pitch || a.s - b.s).filter((c) => !seen.has(c.pitch) && seen.add(c.pitch));
    return up.concat(up.slice(1, -1).reverse());
  }

  // ---- drawing (geometry in internal units; CSS scales the drawing) ----
  const X0 = 44, COL = 50, Y0 = 56, DY = 30; // nut x, fret width, y of the high e string, string spacing
  const colX = (f) => (f === 0 ? X0 - 22 : X0 + (f - 0.5) * COL);
  const stringY = (s) => Y0 + (5 - s) * DY; // low E at the bottom, like looking down at your guitar

  const SHAPE_COLORS = ["#5aa9e6", "#5ccf8a", "#a78bfa", "#f27ea8", "#46d1d1", "#d9c45a", "#9aa5b1"]; // one color per position

  // A circle cut into equal slices: one color for each position that shares this note.
  function disc(x, y, r, colors) {
    if (colors.length === 1) return `<circle cx="${x}" cy="${y}" r="${r}" fill="${colors[0]}"/>`;
    const point = (deg) => `${(x + r * Math.cos((deg * Math.PI) / 180)).toFixed(1)} ${(y + r * Math.sin((deg * Math.PI) / 180)).toFixed(1)}`;
    return colors.map((c, i) => {
      const a0 = -90 + (360 / colors.length) * i, a1 = a0 + 360 / colors.length;
      return `<path d="M${x} ${y} L${point(a0)} A${r} ${r} 0 0 1 ${point(a1)} Z" fill="${c}"/>`;
    }).join("");
  }

  function draw() {
    const { scale, boxes, pos, cells, sel } = current();
    const fingerOf = fingerFor(cells);
    const key = (s, f) => s + ":" + f;
    const selCells = new Map(sel.map((c) => [key(c.s, c.fret), c])), inBox = new Set(cells.map((c) => key(c.s, c.fret)));
    const top = Y0 - 20, bottom = Y0 + 5 * DY + 20, right = X0 + FRETS * COL;

    let svg = `<rect class="d-board" x="${X0}" y="${top}" width="${FRETS * COL}" height="${bottom - top}" rx="4"/>`;
    [3, 5, 7, 9, 15, 17].filter((f) => f <= FRETS).forEach((f) => { svg += `<circle class="s-inlay" cx="${colX(f)}" cy="${Y0 + 2.5 * DY}" r="6"/>`; });
    svg += `<circle class="s-inlay" cx="${colX(12)}" cy="${Y0 + 1.5 * DY}" r="6"/><circle class="s-inlay" cx="${colX(12)}" cy="${Y0 + 3.5 * DY}" r="6"/>`;
    for (let f = 1; f <= FRETS; f++) svg += `<line class="d-fret" x1="${X0 + f * COL}" y1="${top}" x2="${X0 + f * COL}" y2="${bottom}"/><text class="s-fretno" x="${colX(f)}" y="${top - 8}">${f}</text>`;
    svg += `<line class="d-nut" x1="${X0}" y1="${top}" x2="${X0}" y2="${bottom}"/>`;
    for (let s = 0; s < 6; s++) svg += `<line class="d-string" style="stroke-width:${(2.6 - s * 0.3).toFixed(1)}px" x1="${X0 - 36}" y1="${stringY(s)}" x2="${right}" y2="${stringY(s)}"/>`;

    const layers = { dim: "", on: "" }; // drawn in this order, so the highlighted notes end up on top
    if (state.view === "todas") {
      // Every position at once, each with its own color. A note shared by two positions is split in two colors,
      // and its fingers are shown for both (like 4/2). The white halo marks the position you picked.
      const where = new Map(); // "string:fret" -> the positions that use this note
      shapesOnNeck(boxes).forEach((shape) => {
        const fingers = fingerFor(shape.cells);
        shape.cells.forEach((c) => {
          if (c.fret > FRETS) return;
          const k = key(c.s, c.fret);
          if (!where.has(k)) where.set(k, []);
          where.get(k).push({ pos: shape.pos, finger: fingers(c) });
        });
      });
      where.forEach((list, k) => {
        const [s, f] = k.split(":").map(Number), note = (OPEN[s] + f) % 12, iv = (note - state.root + 12) % 12;
        const x = colX(f), y = stringY(s);
        list.sort((a, b) => a.pos - b.pos);
        const text = state.mode === "dedos" ? list.map((e) => e.finger).join("/") : state.mode === "notas" ? NOTES[note] : INTERVALS[iv];
        layers.on += `<g class="note s-shape" data-k="${k}">`
          + (list.some((e) => e.pos === pos) ? `<circle class="s-halo" cx="${x}" cy="${y}" r="16"/>` : "")
          + disc(x, y, 12, list.map((e) => SHAPE_COLORS[e.pos % SHAPE_COLORS.length]))
          + (iv === 0 ? `<circle class="s-rootring" cx="${x}" cy="${y}" r="12"/>` : "")
          + `<text class="s-t s-t-on" style="font-size:${text.length > 3 ? 7 : 11}px" x="${x}" y="${y}">${text}</text></g>`;
      });
    } else {
      for (let s = 0; s < 6; s++) {
        for (let f = 0; f <= FRETS; f++) {
          const note = (OPEN[s] + f) % 12, iv = (note - state.root + 12) % 12, k = key(s, f);
          const inScale = scale.steps.includes(iv), root = iv === 0 ? " s-root" : "";
          let kind = null, text = "";
          if (selCells.has(k)) {
            kind = "on";
            text = state.mode === "dedos" ? fingerOf(selCells.get(k)) : state.mode === "notas" ? NOTES[note] : INTERVALS[iv];
          } else if (inScale && (state.view === "escala" || (state.range === "octava" && inBox.has(k)))) {
            kind = "dim";
            text = state.mode === "notas" ? NOTES[note] : state.mode === "intervalos" ? INTERVALS[iv] : "";
          }
          if (!kind) continue;
          const x = colX(f), y = stringY(s);
          layers[kind] += `<g class="note s-${kind}${root}" data-k="${k}"><circle cx="${x}" cy="${y}" r="${kind === "on" ? 12 : 10}"/><text class="s-t s-t-${kind}" x="${x}" y="${y}">${text}</text></g>`;
        }
      }
    }
    board.innerHTML = `<svg viewBox="0 0 ${right + 24} ${bottom + 20}" role="img" aria-label="Mástil con la ${SCALES[state.scale].name.toLowerCase()} de ${SPANISH[state.root]}">${svg}${layers.dim}${layers.on}</svg>`;

    const legend = $("legend");
    legend.hidden = state.view !== "todas";
    legend.innerHTML = state.view !== "todas" ? "" : "Posiciones: " + boxes.map((_, i) =>
      `<span class="legend-item${i === pos ? " is-sel" : ""}"><i style="background:${SHAPE_COLORS[i % SHAPE_COLORS.length]}"></i>${i + 1}</span>`).join("");

    const frets = cells.map((c) => c.fret);
    $("scale-title").textContent = `${scale.name} de ${SPANISH[state.root]}`;
    $("scale-sub").textContent = `Posición ${pos + 1} de ${boxes.length}, trastes ${Math.min(...frets)} a ${Math.max(...frets)}` + (state.range === "octava" ? ", una octava" : "");
    $("pos-label").textContent = `${pos + 1} / ${boxes.length}`;
  }

  // Lights one note (the one being played) and turns the previous one off.
  function lightNote(cell) {
    board.querySelectorAll(".s-playing").forEach((g) => g.classList.remove("s-playing"));
    const g = cell && board.querySelector(`[data-k="${cell.s}:${cell.fret}"]`);
    if (g) g.classList.add("s-playing");
  }

  // ---- listen: plays the notes up and down, one per beat at the metronome's tempo ----
  let audio = null, listening = null;

  function pluck(pitch, time, beat, dest) {
    const osc = audio.createOscillator(), gain = audio.createGain(), len = Math.min(beat * 1.5, 1.4);
    osc.type = "triangle";
    osc.frequency.value = 440 * 2 ** ((pitch - 69) / 12);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(0.3, time + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + len);
    osc.connect(gain).connect(dest);
    osc.start(time);
    osc.stop(time + len + 0.05);
  }

  function stopListening() {
    if (!listening) return;
    listening.out.disconnect(); // silences everything that was still scheduled
    listening.timers.forEach(clearTimeout);
    listening = null;
    lightNote(null);
    $("listen").textContent = "Escuchar";
  }

  function listen() {
    if (listening) return stopListening();
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    audio.resume();
    const seq = sequence(), beat = 60 / Metronome.state.bpm, t0 = audio.currentTime + 0.08;
    const out = audio.createGain(), timers = [];
    out.connect(audio.destination);
    seq.forEach((cell, i) => {
      pluck(cell.pitch, t0 + i * beat, beat, out);
      timers.push(setTimeout(() => lightNote(cell), (t0 + i * beat - audio.currentTime) * 1000));
    });
    timers.push(setTimeout(stopListening, (t0 + seq.length * beat - audio.currentTime) * 1000 + 300));
    listening = { out, timers };
    $("listen").textContent = "Detener";
  }

  // ---- controls ----
  function change(patch) {
    stopListening();
    Object.assign(state, patch);
    save();
    draw();
  }

  chips($("roots"), NOTES.map((n, i) => [i, n]), () => state.root, (v) => change({ root: v }));
  chips($("scales"), Object.entries(SCALES).map(([id, s]) => [id, s.name]), () => state.scale, (v) => change({ scale: v }));
  chips($("views"), [["posicion", "Posición"], ["escala", "Escala"], ["todas", "Todas las posiciones"]], () => state.view, (v) => change({ view: v }));
  chips($("ranges"), [["caja", "Caja completa"], ["octava", "Una octava"]], () => state.range, (v) => change({ range: v }));
  chips($("modes"), [["dedos", "Dedos"], ["notas", "Notas"], ["intervalos", "Intervalos"]], () => state.mode, (v) => change({ mode: v }));

  const stepPosition = (dir) => { const n = current().boxes.length; change({ position: (current().pos + dir + n) % n }); };
  $("pos-prev").addEventListener("click", () => stepPosition(-1));
  $("pos-next").addEventListener("click", () => stepPosition(1));
  $("listen").addEventListener("click", listen);

  const guideBtn = $("guide");
  guideBtn.setAttribute("aria-pressed", state.guide);
  guideBtn.addEventListener("click", () => {
    state.guide = !state.guide;
    guideBtn.setAttribute("aria-pressed", state.guide);
    if (!state.guide) lightNote(null);
    save();
  });

  // ---- follow the metronome: each click lights the next note, up and down ----
  let step = 0;
  Metronome.on("beat", (i) => {
    if (i < 0) { step = 0; lightNote(null); return; }
    if (!state.guide) return;
    const seq = sequence();
    lightNote(seq[step % seq.length]);
    step++;
  });
  Metronome.on("change", () => { // "Escuchar" and the metronome would talk over each other, so only one at a time
    const running = Metronome.state.running;
    $("listen").disabled = running;
    if (running) stopListening();
  });

  draw();
  UI.miniMetronome();
})();
