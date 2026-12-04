/* Ondas sonoras animadas da aba MIDI: ideal (matemática) e real (AnalyserNode). */
(function () {
  "use strict";
  const big = document.getElementById("waveShape");
  const select = document.getElementById("midiInstrument");
  if (!big || !select) return;

  const INFO = {
    square: {
      nome: "Onda quadrada", cor: "#00c8ff",
      desc: "Pula de repente entre dois níveis, sem passar pelo meio. Soa \"oca\" e retrô, o som clássico dos videogames 8 bits (chiptune). Tem só harmônicos ímpares."
    },
    triangle: {
      nome: "Onda triangular", cor: "#9257ff",
      desc: "Sobe e desce em linhas retas, como um zigue-zague. Soa suave, parecida com uma flauta, porque tem poucos harmônicos."
    },
    sine: {
      nome: "Onda senoidal", cor: "#d946ef",
      desc: "A onda pura: curva lisa, sem harmônicos. Soa limpa e macia, como um diapasão. É a base de todos os outros sons."
    },
    sawtooth: {
      nome: "Onda dente de serra", cor: "#ffb020",
      desc: "Sobe devagar e despenca de uma vez. Soa brilhante e \"zumbida\" porque tem todos os harmônicos. Lembra cordas e metais sintéticos."
    }
  };

  const ctx = big.getContext("2d");
  const nameEl = document.getElementById("waveName");
  const descEl = document.getElementById("waveDesc");
  const modeEl = document.getElementById("waveMode");
  const cyclesIn = document.getElementById("waveCycles");
  const cyclesLabel = document.getElementById("waveCyclesLabel");
  const speedIn = document.getElementById("waveSpeed");
  const speedLabel = document.getElementById("waveSpeedLabel");
  const toggleBtn = document.getElementById("waveToggle");
  const liveBtn = document.getElementById("waveLive");
  const volIn = document.getElementById("midiVolume");
  const picks = Array.from(document.querySelectorAll(".wave-picker [data-wave]"));

  let type = INFO[select.value] ? select.value : "square";
  let running = true, wantLive = false;
  let analyser = null, buf = null;
  let phase = 0, last = performance.now();

  function shape(t, p) {
    p = p - Math.floor(p);
    if (t === "square") return p < 0.5 ? 1 : -1;
    if (t === "triangle") return 1 - 4 * Math.abs(p - 0.5);
    if (t === "sawtooth") return 2 * p - 1;
    return Math.sin(p * Math.PI * 2);
  }

  function grid(c, w, h) {
    c.fillStyle = "#0a1422";
    c.fillRect(0, 0, w, h);
    c.strokeStyle = "rgba(255,255,255,0.06)";
    c.lineWidth = 1;
    for (let i = 1; i < 8; i++) {
      c.beginPath(); c.moveTo((w / 8) * i, 0); c.lineTo((w / 8) * i, h); c.stroke();
    }
    c.strokeStyle = "rgba(255,255,255,0.18)";
    c.beginPath(); c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.stroke();
  }

  function drawIdeal(c, w, h, t, cycles, ph, amp, lw, glow, rich) {
    const color = INFO[t].cor, mid = h / 2, A = (h / 2 - 10) * amp;
    const y = (x) => mid - shape(t, (x / w) * cycles - ph) * A;
    if (rich) {
      // preenchimento suave sob a curva
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, color + "55");
      g.addColorStop(0.5, color + "08");
      g.addColorStop(1, color + "55");
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(0, mid);
      for (let x = 0; x <= w; x++) c.lineTo(x, y(x));
      c.lineTo(w, mid);
      c.closePath();
      c.fill();
    }
    c.lineJoin = "round";
    c.lineWidth = lw;
    c.strokeStyle = color;
    c.shadowColor = color;
    c.shadowBlur = glow;
    c.beginPath();
    for (let x = 0; x <= w; x++) { if (x === 0) c.moveTo(x, y(x)); else c.lineTo(x, y(x)); }
    c.stroke();
    c.shadowBlur = 0;
    if (rich) {
      // bolinha "surfando" na onda para evidenciar o movimento
      const x0 = w * 0.18, y0 = y(x0);
      c.strokeStyle = "rgba(255,255,255,0.25)";
      c.setLineDash([4, 6]);
      c.lineWidth = 1;
      c.beginPath(); c.moveTo(x0, 0); c.lineTo(x0, h); c.stroke();
      c.setLineDash([]);
      c.fillStyle = "#fff";
      c.shadowColor = color; c.shadowBlur = 16;
      c.beginPath(); c.arc(x0, y0, 7, 0, Math.PI * 2); c.fill();
      c.shadowBlur = 0;
    }
  }

  function drawLive(c, w, h) {
    grid(c, w, h);
    if (!analyser) {
      c.fillStyle = "#aab6c8";
      c.font = "18px sans-serif";
      c.textAlign = "center";
      c.fillText("Toque o MIDI para ver o sinal real que o navegador está gerando.", w / 2, h / 2 - 6);
      c.textAlign = "start";
      return;
    }
    analyser.getByteTimeDomainData(buf);
    const n = 700;
    // auto-escala: o sinal real e fraco, entao amplia ate ocupar a tela
    let peak = 1;
    for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(buf[i] - 128));
    const gain = Math.min(12, (h / 2 - 8) / ((peak / 128) * (h / 2 - 6)));
    c.strokeStyle = "#7CFFB2";
    c.shadowColor = "#7CFFB2";
    c.shadowBlur = 8;
    c.lineWidth = 2;
    c.beginPath();
    for (let i = 0; i < n; i++) {
      const x = (i / (n - 1)) * w;
      const y = h / 2 - ((buf[i] - 128) / 128) * (h / 2 - 6) * gain;
      if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.stroke();
    c.shadowBlur = 0;
  }

  function amplitude() {
    const v = volIn ? Number(volIn.value) : 0.8;
    return 0.4 + 0.55 * v;
  }

  function render(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const visible = big.offsetParent !== null;
    if (visible) {
      if (running) phase += dt * Number(speedIn.value) * 0.9;
      const showLive = wantLive;
      if (showLive) {
        drawLive(ctx, big.width, big.height);
      } else {
        grid(ctx, big.width, big.height);
        // linha-guia de um ciclo
        drawIdeal(ctx, big.width, big.height, type, Number(cyclesIn.value), phase, amplitude() + 0.05 * Math.sin(phase * 5), 4, 14, true);
      }
      picks.forEach((b) => {
        const t = b.dataset.wave, c = b.firstElementChild.getContext("2d");
        const w = b.firstElementChild.width, h = b.firstElementChild.height;
        c.fillStyle = "#0a1422"; c.fillRect(0, 0, w, h);
        drawIdeal(c, w, h, t, 2, phase, 0.8, 2, 0, false);
      });
    }
    requestAnimationFrame(render);
  }

  function setType(t, fromSelect) {
    if (!INFO[t]) return;
    type = t;
    nameEl.textContent = INFO[t].nome;
    descEl.textContent = INFO[t].desc;
    picks.forEach((b) => {
      const on = b.dataset.wave === t;
      b.setAttribute("aria-checked", String(on));
      b.classList.toggle("is-active", on);
      b.tabIndex = on ? 0 : -1;
    });
    if (!fromSelect) {
      select.value = t;
      select.dispatchEvent(new Event("change", { bubbles: true }));
    }
  }

  function setMode() {
    modeEl.textContent = wantLive ? (analyser ? "Sinal real" : "Aguardando MIDI") : "Forma ideal";
    liveBtn.setAttribute("aria-pressed", String(wantLive));
    liveBtn.textContent = wantLive ? "Voltar à forma ideal" : "Ver sinal real (ao tocar)";
  }

  picks.forEach((b, i) => {
    b.addEventListener("click", () => setType(b.dataset.wave, false));
    b.addEventListener("keydown", (e) => {
      let n = null;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") n = (i + 1) % picks.length;
      if (e.key === "ArrowLeft" || e.key === "ArrowUp") n = (i - 1 + picks.length) % picks.length;
      if (n === null) return;
      e.preventDefault();
      picks[n].focus();
      setType(picks[n].dataset.wave, false);
    });
  });
  select.addEventListener("change", () => setType(select.value, true));
  cyclesIn.addEventListener("input", () => { cyclesLabel.textContent = cyclesIn.value; });
  speedIn.addEventListener("input", () => { speedLabel.textContent = speedIn.value + "x"; });
  toggleBtn.addEventListener("click", () => {
    running = !running;
    toggleBtn.textContent = running ? "Pausar animação" : "Continuar animação";
  });
  liveBtn.addEventListener("click", () => { wantLive = !wantLive; setMode(); });

  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    running = false;
    toggleBtn.textContent = "Continuar animação";
  }

  window.midiOndas = {
    attach(actx, master) {
      try {
        analyser = actx.createAnalyser();
        analyser.fftSize = 2048;
        analyser.smoothingTimeConstant = 0;
        buf = new Uint8Array(analyser.fftSize);
        master.connect(analyser);
      } catch (e) { analyser = null; }
      setMode();
    },
    detach() { analyser = null; setMode(); }
  };

  setType(type, true);
  setMode();
  requestAnimationFrame(render);
})();
