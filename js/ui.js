// ui.js: small pieces shared by the chords page and the scales page.
const UI = (() => {
  "use strict";
  const $ = (id) => document.getElementById(id);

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

  // The mini metronome panel (same markup on both pages): tempo, start/stop, time signature.
  // Beat circles are switched off here (the pages light up their own notes). To bring them back:
  //   const dots = $("m-beats");  M.on("beat", (i) => [...dots.children].forEach((d, j) => d.classList.toggle("on", j === i)));
  function miniMetronome() {
    const M = Metronome;
    const refreshSig = chips($("m-timesig"), M.BEAT_OPTIONS.map((n) => [n, n + "/4"]), () => M.state.beats, (n) => M.setBeats(n));

    function render() {
      const s = M.state;
      $("m-bpm").textContent = s.bpm;
      $("m-slider").value = s.bpm;
      $("m-toggle").textContent = s.running ? "Detener" : "Iniciar";
      $("m-toggle").classList.toggle("running", s.running);
      $("m-toggle").setAttribute("aria-pressed", s.running);
      refreshSig();
    }

    M.on("change", render);
    $("m-toggle").addEventListener("click", M.toggle);
    $("m-down").addEventListener("click", () => M.setBpm(M.state.bpm - 1));
    $("m-up").addEventListener("click", () => M.setBpm(M.state.bpm + 1));
    $("m-slider").addEventListener("input", () => M.setBpm(Number($("m-slider").value))); // drag to change the tempo fast
    document.addEventListener("keydown", (e) => {
      if (e.code === "Space" && !/^(BUTTON|SELECT|INPUT|TEXTAREA)$/.test(e.target.tagName)) {
        e.preventDefault();
        M.toggle();
      }
    });
    render();
  }

  return { chips, miniMetronome };
})();
