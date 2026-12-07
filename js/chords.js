// chords.js: the chord library. Edit it by hand.
// name is what the screen shows. grid[0] is the nut row, one entry per string from low E to high e:
// "x" = muted, "o" = open, "-" = fretted.
// grid[1..4] are frets startFret .. startFret+3. A number is the finger (1 index, 2 middle, 3 ring, 4 pinky), 0 = nothing.
// Rows at the end that would be all zeros can be left out. Notes and intervals are NOT stored: they are computed.
const CHORDS = [
  // Chords of the C major scale
  { name: "C (Do Mayor)",  root: "C", startFret: 1, grid: [["x","-","-","o","-","o"], [0,0,0,0,1,0], [0,0,2,0,0,0], [0,3,0,0,0,0]] },
  { name: "Dm (Re Menor)", root: "D", startFret: 1, grid: [["x","x","o","-","-","-"], [0,0,0,0,0,1], [0,0,0,2,0,0], [0,0,0,0,3,0]] },
  { name: "Em (Mi Menor)", root: "E", startFret: 1, grid: [["o","-","-","o","o","o"], [0,0,0,0,0,0], [0,2,3,0,0,0]] },
  // Simple 4-string F: the index finger presses the two thin strings at fret 1
  { name: "F (Fa Mayor)",  root: "F", startFret: 1, grid: [["x","x","-","-","-","-"], [0,0,0,0,1,1], [0,0,0,2,0,0], [0,0,3,0,0,0]] },
  { name: "G (Sol Mayor)", root: "G", startFret: 1, grid: [["-","-","o","o","o","-"], [0,0,0,0,0,0], [0,1,0,0,0,0], [2,0,0,0,0,3]] },
  { name: "Am (La Menor)", root: "A", startFret: 1, grid: [["x","o","-","-","-","o"], [0,0,0,0,1,0], [0,0,2,3,0,0]] },

  /* Not in the C scale, switched off for now. Move one above this comment to switch it back on.
  { name: "D (Re Mayor)",   root: "D", startFret: 1, grid: [["x","x","o","-","-","-"], [0,0,0,0,0,0], [0,0,0,1,0,2], [0,0,0,0,3,0]] },
  { name: "E (Mi Mayor)",   root: "E", startFret: 1, grid: [["o","-","-","-","o","o"], [0,0,0,1,0,0], [0,2,3,0,0,0]] },
  { name: "A (La Mayor)",   root: "A", startFret: 1, grid: [["x","o","-","-","-","o"], [0,0,0,0,0,0], [0,0,1,2,3,0]] },
  { name: "A7 (La 7)",      root: "A", startFret: 1, grid: [["x","o","-","o","-","o"], [0,0,0,0,0,0], [0,0,1,0,2,0]] },
  { name: "D7 (Re 7)",      root: "D", startFret: 1, grid: [["x","x","o","-","-","-"], [0,0,0,0,1,0], [0,0,0,2,0,3]] },
  { name: "E7 (Mi 7)",      root: "E", startFret: 1, grid: [["o","-","o","-","o","o"], [0,0,0,1,0,0], [0,2,0,0,0,0]] },
  { name: "G7 (Sol 7)",     root: "G", startFret: 1, grid: [["-","-","o","o","o","-"], [0,0,0,0,0,1], [0,2,0,0,0,0], [3,0,0,0,0,0]] },
  */
];
