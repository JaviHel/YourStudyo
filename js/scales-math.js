// scales-math.js: the music behind the scales page. No drawing here.
// Idea: a scale is a FORMULA (half-steps above the root). Positions ("boxes") are COMPUTED from it,
// so adding a new scale later means adding one line to SCALES.
const ScaleMath = (() => {
  "use strict";

  const OPEN = [40, 45, 50, 55, 59, 64]; // MIDI pitch of each open string, low E to high e (E2 A2 D3 G3 B3 E4)
  const NOTES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
  const SPANISH = ["Do", "Do#", "Re", "Re#", "Mi", "Fa", "Fa#", "Sol", "Sol#", "La", "La#", "Si"];
  const INTERVALS = ["R", "b2", "2", "b3", "3", "4", "b5", "5", "b6", "6", "b7", "7"]; // by half-steps above the root
  const FRETS = 17;

  // steps: half-steps above the root. perString: how many notes of the scale a position uses on each string.
  // Later: modes, harmonic minor, melodic minor are 7-note scales (perString: 3), just more lines here.
  const SCALES = {
    penta_major: { name: "Pentatónica mayor", steps: [0, 2, 4, 7, 9], perString: 2 },
    penta_minor: { name: "Pentatónica menor", steps: [0, 3, 5, 7, 10], perString: 2 },
    // triads (3 notes) will go here too
  };

  const mod12 = (n) => ((n % 12) + 12) % 12;

  // Every pitch of the scale, from low to high (MIDI numbers, so C = 0 when you take mod 12).
  function scalePitches(root, steps) {
    const out = [];
    for (let p = 28; p <= 100; p++) if (steps.includes(mod12(p - root))) out.push(p);
    return out;
  }

  // A position ("box"): start on a scale note of the low E string, then keep taking the next notes of the scale,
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

  // All the positions along the neck, from the lowest to the highest. A pentatonic has 5.
  function allBoxes(root, scale) {
    const pitches = scalePitches(root, scale.steps), n = scale.steps.length, boxes = [];
    pitches.forEach((p, i) => {
      if (p - OPEN[0] < 0 || p - OPEN[0] > 11) return; // one start per scale note in the first 12 frets
      const cells = buildBox(pitches, i, scale.perString) || buildBox(pitches, i + n, scale.perString); // too low? one octave up
      if (cells) boxes.push(cells);
    });
    const low = (b) => Math.min(...b.map((c) => c.fret));
    return boxes.sort((a, b) => low(a) - low(b) || a[0].pitch - b[0].pitch);
  }

  // One octave inside a box: from its lowest root note up to the next root.
  function octaveRun(cells, root) {
    const first = cells.find((c) => mod12(c.pitch) === root);
    if (!first) return [];
    return cells.filter((c) => c.pitch >= first.pitch && c.pitch <= first.pitch + 12);
  }

  // One finger per fret: the index finger sits on the first fret of the box (one fret higher when the box is 5 frets wide).
  function fingerFor(cells) {
    const frets = cells.map((c) => c.fret).filter((f) => f > 0);
    const lo = Math.min(...frets), hi = Math.max(...frets);
    const anchor = hi - lo + 1 > 4 ? lo + 1 : lo;
    return (fret) => (fret === 0 ? 0 : Math.min(4, Math.max(1, fret - anchor + 1)));
  }

  return { OPEN, NOTES, SPANISH, INTERVALS, FRETS, SCALES, mod12, allBoxes, octaveRun, fingerFor };
})();
