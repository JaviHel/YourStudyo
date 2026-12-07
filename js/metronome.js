// metronome.js: the screen for the full metronome page. The brain is in metronome-engine.js.
(function () {
  "use strict";
  const M = Metronome;
  const $ = (id) => document.getElementById(id);
  const el = {
    bpmValue: $("bpm-value"), slider: $("bpm-slider"), down: $("bpm-down"), up: $("bpm-up"),
    beats: $("beats"), toggle: $("toggle"), beatsSelect: $("beats-select"), volume: $("volume"),
  };

  function buildBeats(n) {
    el.beats.innerHTML = "";
    for (let i = 0; i < n; i++) {
      const dot = document.createElement("span");
      dot.className = "beat" + (i === 0 ? " accent" : "");
      el.beats.appendChild(dot);
    }
  }

  function render() {
    const s = M.state;
    el.bpmValue.textContent = s.bpm;
    el.slider.value = s.bpm;
    el.beatsSelect.value = s.beats;
    el.volume.value = s.volume;
    el.toggle.textContent = s.running ? "Detener" : "Iniciar";
    el.toggle.classList.toggle("running", s.running);
    el.toggle.setAttribute("aria-pressed", s.running);
    if (el.beats.children.length !== s.beats) buildBeats(s.beats);
  }

  M.on("change", render);
  M.on("beat", (i) => [...el.beats.children].forEach((dot, j) => dot.classList.toggle("on", j === i)));

  el.toggle.addEventListener("click", M.toggle);
  el.slider.addEventListener("input", () => M.setBpm(Number(el.slider.value)));
  el.down.addEventListener("click", () => M.setBpm(M.state.bpm - 1));
  el.up.addEventListener("click", () => M.setBpm(M.state.bpm + 1));
  el.volume.addEventListener("input", () => M.setVolume(el.volume.value));
  el.beatsSelect.addEventListener("change", () => M.setBeats(Number(el.beatsSelect.value)));
  document.addEventListener("keydown", (e) => {
    if (e.code === "Space" && !/^(BUTTON|SELECT|INPUT|TEXTAREA)$/.test(e.target.tagName)) {
      e.preventDefault();
      M.toggle();
    }
  });

  render();
})();
