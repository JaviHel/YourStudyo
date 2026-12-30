// scales-math.js: the music behind the scales page. No drawing here.
// Idea: a scale is a FORMULA (half-steps above the root), and every position is COMPUTED, never typed in.
// Everything is built on the five boxes of the pentatonic:
//   - the pentatonic makes its own five boxes (two notes per string),
//   - a triad is a pentatonic box with the extra notes removed (major: no 2nd and 6th, minor: no 4th and b7),
//   - a 7-note scale is a pentatonic box plus the notes the pentatonic lacks (major: the 4th and 7th), inside the same frets
//     and also one fret below the box (so the hand can reach back, like the F on fret 1 in position 2 of C major),
//   - (harmonic and melodic minor, switched off for now: the natural minor with the 6th and/or 7th raised a half-step on the same string.)
//   No pitch is ever repeated inside a position: a note one fret below the box is left out when the same note is already inside it.
// So position 1, 2, 3, 4, 5 always sit on the same frets for a scale and its pentatonic.
const ScaleMath = (() => {
  "use strict";

  const OPEN = [40, 45, 50, 55, 59, 64]; // MIDI pitch of each open string, low E to high e (E2 A2 D3 G3 B3 E4)
  const NOTES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
  const SPANISH = ["Do", "Do#", "Re", "Re#", "Mi", "Fa", "Fa#", "Sol", "Sol#", "La", "La#", "Si"];
  const INTERVALS = ["R", "b2", "2", "b3", "3", "4", "b5", "5", "b6", "6", "b7", "7"]; // by half-steps above the root
  const FRETS = 17;

  // steps: half-steps above the root. A scale with "base" takes its positions from that pentatonic.
  // perString only matters for the pentatonics themselves (they build the boxes).
  const SCALES = {
    penta_major: { name: "Pentatónica mayor", steps: [0, 2, 4, 7, 9], perString: 2 },
    penta_minor: { name: "Pentatónica menor", steps: [0, 3, 5, 7, 10], perString: 2 },
    triad_major: { name: "Tríada mayor", steps: [0, 4, 7], base: "penta_major" },
    triad_minor: { name: "Tríada menor", steps: [0, 3, 7], base: "penta_minor" },
    major: { name: "Escala mayor", steps: [0, 2, 4, 5, 7, 9, 11], base: "penta_major" },
    minor: { name: "Escala menor", steps: [0, 2, 3, 5, 7, 8, 10], base: "penta_minor" },
    // Harmonic and melodic minor are switched off until the main scales are ready (uncomment these two lines and the
    // "from" block in allBoxes below). They use the natural minor shapes, with notes raised a half-step on the same string.
    // harmonic_minor: { name: "Menor armónica", steps: [0, 2, 3, 5, 7, 8, 11], from: "minor", raise: [10] },       // b7 -> 7
    // melodic_minor: { name: "Menor melódica", steps: [0, 2, 3, 5, 7, 9, 11], from: "minor", raise: [8, 10] },     // b6 -> 6, b7 -> 7
    // the modes of these scales can be added here later: same notes, different root
  };

  const mod12 = (n) => ((n % 12) + 12) % 12;

  // The fretted frets of a position (open strings left out): the hand sits on these. Used for the fingering.
  const spanOf = (cells) => {
    const f = cells.map((c) => c.fret).filter((x) => x > 0);
    return { lo: Math.min(...f), hi: Math.max(...f) };
  };

  // Every pitch of the scale, from low to high (MIDI numbers, so C = 0 when you take mod 12).
  function scalePitches(root, steps) {
    const out = [];
    for (let p = 28; p <= 100; p++) if (steps.includes(mod12(p - root))) out.push(p);
    return out;
  }

  // A pentatonic box: start on a scale note of the low E string, then keep taking the next notes of the scale,
  // perString on each string. Returns null when a string cannot play its first note (it would be below the open string).
  function buildBox(pitches, start, perString) {
    const cells = [];
    let k = start;
    for (let s = 0; s < 6; s++) {
      if (pitches[k] < OPEN[s]) return null;
      for (let j = 0; j < perString; j++, k++) cells.push({ s, fret: pitches[k] - OPEN[s], pitch: pitches[k] });
    }
    return cells;
  }

  // The five boxes of a pentatonic, from the lowest on the neck to the highest.
  function pentatonicBoxes(root, scale) {
    const pitches = scalePitches(root, scale.steps), n = scale.steps.length, boxes = [];
    pitches.forEach((p, i) => {
      if (p - OPEN[0] < 0 || p - OPEN[0] > 11) return; // one start per scale note in the first 12 frets
      const cells = buildBox(pitches, i, scale.perString) || buildBox(pitches, i + n, scale.perString); // too low? one octave up
      if (cells) { cells.span = spanOf(cells); boxes.push(cells); }
    });
    const low = (b) => Math.min(...b.map((c) => c.fret));
    return boxes.sort((a, b) => low(a) - low(b) || a[0].pitch - b[0].pitch);
  }

  // Triads and 7-note scales: same five positions as their pentatonic, same frets.
  function derivedBoxes(root, scale) {
    const base = SCALES[scale.base];
    const isSubset = scale.steps.every((st) => base.steps.includes(st)); // a triad only has notes the pentatonic already has
    return pentatonicBoxes(root, base).map((box) => {
      const frets = box.map((c) => c.fret), lo = Math.min(...frets), hi = Math.max(...frets);
      let cells;
      if (isSubset) {
        cells = box.filter((c) => scale.steps.includes(mod12(c.pitch - root))); // remove the extra notes
      } else {
        cells = []; // add the scale notes inside the box's frets...
        const taken = new Set();
        for (let s = 0; s < 6; s++) {
          for (let f = lo; f <= hi; f++) {
            const pitch = OPEN[s] + f;
            if (scale.steps.includes(mod12(pitch - root))) { cells.push({ s, fret: f, pitch }); taken.add(pitch); }
          }
        }
        if (lo > 0) { // ...plus the notes the pentatonic lacks one fret below the box, unless that same note is already in the position
          for (let s = 0; s < 6; s++) {
            const pitch = OPEN[s] + lo - 1, degree = mod12(pitch - root);
            if (scale.steps.includes(degree) && !base.steps.includes(degree) && !taken.has(pitch)) cells.push({ s, fret: lo - 1, pitch });
          }
          cells.sort((a, b) => a.s - b.s || a.fret - b.fret);
        }
      }
      cells.span = box.span; // the hand stays where the pentatonic box puts it
      return cells;
    });
  }

  // All the positions along the neck, from the lowest to the highest. Always 5.
  function allBoxes(root, scale) {
    // (switched off with harmonic and melodic minor)
    // if (scale.from) { // same shapes as another scale, with some notes raised a half-step on their own string
    //   return allBoxes(root, SCALES[scale.from]).map((cells) => {
    //     const raised = cells.map((c) => (scale.raise.includes(mod12(c.pitch - root)) ? { ...c, fret: c.fret + 1, pitch: c.pitch + 1 } : c));
    //     raised.span = cells.span;
    //     return raised;
    //   });
    // }
    return scale.base ? derivedBoxes(root, scale) : pentatonicBoxes(root, scale);
  }

  // One octave inside a position: from its lowest root note up to the next root.
  function octaveRun(cells, root) {
    const roots = cells.filter((c) => mod12(c.pitch) === root);
    if (!roots.length) return [];
    const first = roots.reduce((a, c) => (c.pitch < a.pitch ? c : a));
    return cells.filter((c) => c.pitch >= first.pitch && c.pitch <= first.pitch + 12);
  }

  // Fingering (an estimate): one finger per fret, the index finger on the first fret of the position (one fret higher when the
  // position is 5 frets wide). If that gives two notes of one string the same finger (a note one fret below the box), that string
  // restarts with the index finger on its lowest note. Returns a function that takes a cell (0 = open string).
  function fingerFor(cells) {
    const { lo, hi } = cells.span;
    const anchor = hi - lo + 1 > 4 ? lo + 1 : lo;
    const global = (fret) => Math.min(4, Math.max(1, fret - anchor + 1));
    const finger = new Map();
    for (let s = 0; s < 6; s++) {
      const row = cells.filter((c) => c.s === s && c.fret > 0).sort((a, b) => a.fret - b.fret);
      const byGlobal = row.map((c) => global(c.fret));
      const clash = byGlobal.some((f, i) => i > 0 && f <= byGlobal[i - 1]);
      row.forEach((c, i) => finger.set(s + ":" + c.fret, clash ? Math.min(4, 1 + c.fret - row[0].fret) : byGlobal[i]));
    }
    return (c) => (c.fret === 0 ? 0 : finger.get(c.s + ":" + c.fret) ?? global(c.fret));
  }

  // Every position repeats 12 frets higher (or lower): all the copies that fit on the neck, for the "all positions" view.
  function shapesOnNeck(boxes) {
    const out = [];
    boxes.forEach((cells, pos) => {
      out.push({ pos, cells });
      const shift = (d) => {
        const moved = cells.map((c) => ({ ...c, fret: c.fret + d, pitch: c.pitch + d }));
        moved.span = { lo: cells.span.lo + d, hi: cells.span.hi + d };
        return moved;
      };
      if (Math.max(...cells.map((c) => c.fret)) + 12 <= FRETS) out.push({ pos, cells: shift(12) });
      if (Math.min(...cells.map((c) => c.fret)) - 12 >= 0) out.push({ pos, cells: shift(-12) });
    });
    return out;
  }

  return { OPEN, NOTES, SPANISH, INTERVALS, FRETS, SCALES, mod12, allBoxes, octaveRun, fingerFor, shapesOnNeck };
})();
