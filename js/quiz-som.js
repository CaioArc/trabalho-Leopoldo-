/* Som do quiz: beat alegre (sintetizado) se acertar mais da metade; trompete de falha se for mal. */
(function () {
  "use strict";
  const FAIL_SRC = "assets/audio/falha-trompete.mp3";
  let ctx = null, master = null, timers = [], failAudio = null;

  function stop() {
    timers.forEach(clearTimeout);
    timers = [];
    if (master && ctx) {
      try {
        master.gain.cancelScheduledValues(ctx.currentTime);
        master.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.05);
      } catch (e) {}
    }
    if (failAudio) { failAudio.pause(); failAudio.currentTime = 0; }
  }

  function noiseBuffer() {
    const len = ctx.sampleRate * 0.25;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  function tone(freq, t, dur, type, vol) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.02);
  }

  function kick(t) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    g.gain.setValueAtTime(0.9, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + 0.25);
  }

  function noiseHit(t, dur, vol, hp, buf) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = buf; f.type = "highpass"; f.frequency.value = hp;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(master);
    s.start(t); s.stop(t + dur + 0.02);
  }

  function playBeat() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!ctx) ctx = new AC();
    if (ctx.state === "suspended") ctx.resume();
    master = ctx.createGain();
    master.gain.value = 0.4;
    master.connect(ctx.destination);

    const bpm = 120, beat = 60 / bpm, t0 = ctx.currentTime + 0.08;
    const noise = noiseBuffer();
    // Dó maior: C-G-Am-F (baixo) e arpejos alegres da pentatônica
    const bass = [65.41, 98.0, 110.0, 87.31];
    const arp = [
      [523.25, 659.25, 783.99, 659.25],
      [587.33, 783.99, 987.77, 783.99],
      [659.25, 880.0, 1046.5, 880.0],
      [523.25, 698.46, 880.0, 698.46]
    ];
    const bars = 4;
    for (let b = 0; b < bars; b++) {
      for (let i = 0; i < 4; i++) {
        const t = t0 + (b * 4 + i) * beat;
        kick(t);
        if (i === 1 || i === 3) noiseHit(t, 0.15, 0.5, 1500, noise);        // caixa
        noiseHit(t + beat / 2, 0.05, 0.22, 7000, noise);                    // chimbal
        tone(bass[b], t, beat * 0.9, "triangle", 0.45);                     // baixo
        tone(arp[b][i], t, beat * 0.45, "square", 0.12);                    // melodia
        tone(arp[b][(i + 2) % 4], t + beat / 2, beat * 0.35, "square", 0.08);
      }
    }
    const end = t0 + bars * 4 * beat;
    master.gain.setValueAtTime(0.4, end - 0.4);
    master.gain.linearRampToValueAtTime(0.0001, end);
    timers.push(setTimeout(stop, (end - ctx.currentTime) * 1000 + 100));
  }

  function playFail() {
    if (!failAudio) { failAudio = new Audio(FAIL_SRC); failAudio.preload = "auto"; }
    failAudio.currentTime = 0;
    failAudio.volume = 0.9;
    const p = failAudio.play();
    if (p && p.catch) p.catch(() => {});
  }

  // correct = acertos, total = numero de questoes. Mais da metade => beat alegre.
  window.quizSom = function (correct, total) {
    stop();
    if (correct * 2 > total) playBeat();
    else playFail();
  };
  window.quizSom.stop = stop;

  const again = document.getElementById("btnNewQuiz");
  if (again) again.addEventListener("click", stop);
})();
