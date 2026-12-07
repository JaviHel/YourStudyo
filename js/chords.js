// chords.js: the chord library. Edit it by hand.
// grid[0] is the nut row, one entry per string from low E to high e: "x" = muted, "o" = open, "-" = fretted.
// grid[1..4] are frets startFret .. startFret+3. A number is the finger (1 index, 2 middle, 3 ring, 4 pinky), 0 = nothing.
// Rows at the end that would be all zeros can be left out. Notes and intervals are NOT stored: they are computed.
const CHORDS = [
//  { name: "C",  root: "C", startFret: 1, grid: [["x","-","-","o","-","o"], [0,0,0,0,1,0], [0,0,2,0,0,0], [0,3,0,0,0,0]] },
//  { name: "D",  root: "D", startFret: 1, grid: [["x","x","o","-","-","-"], [0,0,0,0,0,0], [0,0,0,1,0,2], [0,0,0,0,3,0]] },
//  { name: "E",  root: "E", startFret: 1, grid: [["o","-","-","-","o","o"], [0,0,0,1,0,0], [0,2,3,0,0,0]] },
//  { name: "G",  root: "G", startFret: 1, grid: [["-","-","o","o","o","-"], [0,0,0,0,0,0], [0,1,0,0,0,0], [2,0,0,0,0,3]] },
//  { name: "A",  root: "A", startFret: 1, grid: [["x","o","-","-","-","o"], [0,0,0,0,0,0], [0,0,1,2,3,0]] },
  { name: "Am", root: "A", startFret: 1, grid: [["x","o","-","-","-","o"], [0,0,0,0,1,0], [0,0,2,3,0,0]] },
//  { name: "Dm", root: "D", startFret: 1, grid: [["x","x","o","-","-","-"], [0,0,0,0,0,1], [0,0,0,2,0,0], [0,0,0,0,3,0]] },
  { name: "Em", root: "E", startFret: 1, grid: [["o","-","-","o","o","o"], [0,0,0,0,0,0], [0,2,3,0,0,0]] },
//  { name: "A7", root: "A", startFret: 1, grid: [["x","o","-","o","-","o"], [0,0,0,0,0,0], [0,0,1,0,2,0]] },
//  { name: "D7", root: "D", startFret: 1, grid: [["x","x","o","-","-","-"], [0,0,0,0,1,0], [0,0,0,2,0,3]] },
//  { name: "E7", root: "E", startFret: 1, grid: [["o","-","o","-","o","o"], [0,0,0,1,0,0], [0,2,0,0,0,0]] },
//  { name: "G7", root: "G", startFret: 1, grid: [["-","-","o","o","o","-"], [0,0,0,0,0,1], [0,2,0,0,0,0], [3,0,0,0,0,0]] },
];
