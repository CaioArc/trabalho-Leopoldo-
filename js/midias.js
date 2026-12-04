(function () {
  "use strict";
  const $ = (s) => document.querySelector(s);

  function downloadBlob(blob, name) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function formatTime(sec) {
    if (!isFinite(sec) || sec < 0) sec = 0;
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return m + ":" + String(s).padStart(2, "0");
  }

  // a/b: zoom comparado matricial x vetorial
  const slider = $("#zoomSlider"), val = $("#zoomValue");
  if (slider) {
    const imgs = document.querySelectorAll(".zoom-view img");
    const apply = () => {
      const z = Number(slider.value);
      imgs.forEach((i) => { i.style.width = z * 100 + "%"; });
      if (val) val.textContent = z + "x";
    };
    slider.addEventListener("input", apply);
    apply();
  }

  function initAudio() {
    const audio = $("#labAudio"), canvas = $("#waveCanvas");
    const playBtn = $("#btnAudioPlay"), timeEl = $("#audioTime");
    const volume = $("#audioVolume"), hint = $("#waveHint");
    if (!audio || !canvas) return;

    const ctx = canvas.getContext("2d");
    let peaks = null;

    function drawWave(progress) {
      const w = canvas.width, h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "#0a1422";
      ctx.fillRect(0, 0, w, h);
      if (!peaks) {
        if (hint) {
          ctx.fillStyle = "#aab6c8";
          ctx.font = "13px sans-serif";
          ctx.fillText(hint.textContent, 14, h / 2 - 10);
        }
        return;
      }
      ctx.strokeStyle = "rgba(0, 200, 255, 0.14)";
      ctx.beginPath();
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.stroke();
      const barW = w / peaks.length;
      const played = Math.floor(progress * peaks.length);
      for (let i = 0; i < peaks.length; i++) {
        const amp = Math.max(1, peaks[i] * (h * 0.46));
        const y = h / 2 - amp;
        ctx.fillStyle = i <= played ? "#00c8ff" : "rgba(0, 200, 255, 0.35)";
        ctx.fillRect(i * barW, y, Math.max(1, barW - 0.6), amp * 2);
      }
      if (progress > 0) {
        ctx.fillStyle = "#ff4d6d";
        ctx.fillRect(Math.min(w - 1, progress * w), 0, 2, h);
      }
    }

    async function loadWave() {
      if (hint) hint.textContent = "Carregando forma de onda...";
      try {
        const res = await fetch(audio.getAttribute("src"));
        if (!res.ok) throw new Error("HTTP " + res.status);
        const buf = await res.arrayBuffer();
        const AC = window.AudioContext || window.webkitAudioContext;
        const actx = new AC();
        const decoded = await actx.decodeAudioData(buf.slice(0));
        const data = decoded.getChannelData(0);
        const cols = Math.min(320, Math.max(120, Math.floor(canvas.width / 2)));
        const block = Math.max(1, Math.floor(data.length / cols));
        const out = [];
        for (let c = 0; c < cols; c++) {
          let peak = 0;
          const start = c * block;
          const end = Math.min(data.length, start + block);
          for (let i = start; i < end; i++) {
            const v = Math.abs(data[i]);
            if (v > peak) peak = v;
          }
          out.push(peak);
        }
        peaks = out;
        if (hint) {
          hint.textContent = "Clique para navegar · " +
            decoded.sampleRate / 1000 + " kHz · " +
            decoded.numberOfChannels + (decoded.numberOfChannels > 1 ? " canais" : " canal");
        }
        if (actx.close) actx.close().catch(() => {});
        drawWave(0);
      } catch (err) {
        peaks = null;
        if (hint) hint.textContent = "Abra por um servidor local para ver a forma de onda.";
        drawWave(0);
      }
    }

    canvas.addEventListener("click", (e) => {
      if (!audio.duration) return;
      const rect = canvas.getBoundingClientRect();
      const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
      audio.currentTime = ratio * audio.duration;
      drawWave(ratio);
    });

    if (playBtn) {
      playBtn.addEventListener("click", () => {
        if (audio.paused) audio.play();
        else audio.pause();
      });
    }
    audio.addEventListener("play", () => { if (playBtn) playBtn.textContent = "Pausar"; });
    audio.addEventListener("pause", () => { if (playBtn) playBtn.textContent = "Reproduzir"; });
    audio.addEventListener("ended", () => { if (playBtn) playBtn.textContent = "Reproduzir"; });

    audio.addEventListener("timeupdate", () => {
      if (timeEl) timeEl.textContent = formatTime(audio.currentTime) + " / " + formatTime(audio.duration);
      if (peaks && audio.duration) drawWave(audio.currentTime / audio.duration);
    });
    audio.addEventListener("loadedmetadata", () => {
      if (timeEl) timeEl.textContent = "0:00 / " + formatTime(audio.duration);
    });

    if (volume) {
      volume.addEventListener("input", () => { audio.volume = Number(volume.value); });
      audio.volume = Number(volume.value);
    }

    drawWave(0);
    loadWave();
  }

  // d: player MIDI (le o arquivo .mid e sintetiza com Web Audio)
  const MIDI_B64 = "TVRoZAAAAAYAAQAFAeBNVHJrAAAAIQD/UQMGGoAA/1gEBAIYCAD/AwpUZW1hIFZlbG96AP8vAE1UcmsAAASHAMBQAJBMYIFwkE9gAIBMAIFwkFRgAIBPAIFwkE9gAIBUAIFwkExgAIBPAIFwkEpgAIBMAIFwkExgAIBKAIFwkE9gAIBMAIFwkFFgAIBPAIFwkFRgAIBRAIFwkFhgAIBUAIFwkFRgAIBYAIFwkFFgAIBUAIFwkE9gAIBRAIFwkFFgAIBPAIFwkFRgAIBRAIFwkE1gAIBUAIFwkFFgAIBNAIFwkFRgAIBRAIFwkFFgAIBUAIFwkE1gAIBRAIFwkExgAIBNAIFwkE1gAIBMAIFwkFFgAIBNAIFwkE9gAIBRAIFwkFNgAIBPAIFwkFZgAIBTAIFwkFNgAIBWAIFwkE9gAIBTAIFwkE1gAIBPAIFwkE9gAIBNAIFwkFNgAIBPAIFwkFRgAIBTAIFwkE9gAIBUAIFwkExgAIBPAIFwkE9gAIBMAIFwkFRgAIBPAIFwkFZgAIBUAIFwkFRgAIBWAIFwkE9gAIBUAIFwkFFgAIBPAIFwkExgAIBRAIFwkEhgAIBMAIFwkExgAIBIAIFwkFFgAIBMAIFwkFNgAIBRAIFwkFFgAIBTAIFwkExgAIBRAIFwkE1gAIBMAIFwkEhgAIBNAIFwkEVgAIBIAIFwkEhgAIBFAIFwkE1gAIBIAIFwkE9gAIBNAIFwkFFgAIBPAIFwkFRgAIBRAIFwkE9gAIBUAIFwkEpgAIBPAIFwkEdgAIBKAIFwkEpgAIBHAIFwkE9gAIBKAIFwkFFgAIBPAIFwkFNgAIBRAIFwkFZgAIBTAIFwkFhgAIBWAIFwkFtgAIBYAIFwkGBgAIBbAIFwkFtgAIBgAIFwkFhgAIBbAIFwkFZgAIBYAIFwkFhgAIBWAIFwkFtgAIBYAIFwkF1gAIBbAIFwkGBgAIBdAIFwkGBgAIBgAIFwkGBgAIBgAIFwkF1gAIBgAIFwkFtgAIBdAIFwkF1gAIBbAIFwkGBgAIBdAIFwkFlgAIBgAIFwkF1gAIBZAIFwkGBgAIBdAIFwkF1gAIBgAIFwkFlgAIBdAIFwkFhgAIBZAIFwkFlgAIBYAIFwkF1gAIBZAIFwkFtgAIBdAIFwkF9gAIBbAIFwkGBgAIBfAIFwkF9gAIBgAIFwkFtgAIBfAIFwkFlgAIBbAIFwkFtgAIBZAIFwkF9gAIBbAIFwkGBgAIBfAIFwkFtgAIBgAIFwkFhgAIBbAIFwkFtgAIBYAIFwkGBgAIBbAIFwkGBgAIBgAIFwkGBgAIBgAIFwkFtgAIBgAIFwkF1gAIBbAIFwkFhgAIBdAIFwkFRgAIBYAIFwkFhgAIBUAIFwkF1gAIBYAIFwkF9gAIBdAIFwkF1gAIBfAIFwkFhgAIBdAIFwkFlgAIBYAIFwkFRgAIBZAIFwkFFgAIBUAIFwkFRgAIBRAIFwkFlgAIBUAIFwkFtgAIBZAIFwkF1gAIBbAIFwkGBgAIBdAIFwkFtgAIBgAIFwkFZgAIBbAIFwkFNgAIBWAIFwkFZgAIBTAIFwkFtgAIBWAIFwkF1gAIBbAIFwkF9gAIBdAIFwkGBgAIBfAIFwgGAAAP8vAE1UcmsAAASHAMEhAJEkUoFwkTBSAIEkAIFwkSRSAIEwAIFwkStSAIEkAIFwkSRSAIErAIFwkTBSAIEkAIFwkStSAIEwAIFwkTBSAIErAIFwkS1SAIEwAIFwkS1SAIEtAIFwkS1SAIEtAIFwkTRSAIEtAIFwkS1SAIE0AIFwkS1SAIEtAIFwkTRSAIEtAIFwkS1SAIE0AIFwkSlSAIEtAIFwkTVSAIEpAIFwkSlSAIE1AIFwkTBSAIEpAIFwkSlSAIEwAIFwkTVSAIEpAIFwkTBSAIE1AIFwkTVSAIEwAIFwkStSAIE1AIFwkTdSAIErAIFwkStSAIE3AIFwkTJSAIErAIFwkStSAIEyAIFwkTdSAIErAIFwkTJSAIE3AIFwkTdSAIEyAIFwkSRSAIE3AIFwkTBSAIEkAIFwkSRSAIEwAIFwkStSAIEkAIFwkSRSAIErAIFwkTBSAIEkAIFwkStSAIEwAIFwkTBSAIErAIFwkS1SAIEwAIFwkS1SAIEtAIFwkS1SAIEtAIFwkTRSAIEtAIFwkS1SAIE0AIFwkS1SAIEtAIFwkTRSAIEtAIFwkS1SAIE0AIFwkSlSAIEtAIFwkTVSAIEpAIFwkSlSAIE1AIFwkTBSAIEpAIFwkSlSAIEwAIFwkTVSAIEpAIFwkTBSAIE1AIFwkTVSAIEwAIFwkStSAIE1AIFwkTdSAIErAIFwkStSAIE3AIFwkTJSAIErAIFwkStSAIEyAIFwkTdSAIErAIFwkTJSAIE3AIFwkTdSAIEyAIFwkSRSAIE3AIFwkTBSAIEkAIFwkSRSAIEwAIFwkStSAIEkAIFwkSRSAIErAIFwkTBSAIEkAIFwkStSAIEwAIFwkTBSAIErAIFwkS1SAIEwAIFwkS1SAIEtAIFwkS1SAIEtAIFwkTRSAIEtAIFwkS1SAIE0AIFwkS1SAIEtAIFwkTRSAIEtAIFwkS1SAIE0AIFwkSlSAIEtAIFwkTVSAIEpAIFwkSlSAIE1AIFwkTBSAIEpAIFwkSlSAIEwAIFwkTVSAIEpAIFwkTBSAIE1AIFwkTVSAIEwAIFwkStSAIE1AIFwkTdSAIErAIFwkStSAIE3AIFwkTJSAIErAIFwkStSAIEyAIFwkTdSAIErAIFwkTJSAIE3AIFwkTdSAIEyAIFwkSRSAIE3AIFwkTBSAIEkAIFwkSRSAIEwAIFwkStSAIEkAIFwkSRSAIErAIFwkTBSAIEkAIFwkStSAIEwAIFwkTBSAIErAIFwkS1SAIEwAIFwkS1SAIEtAIFwkS1SAIEtAIFwkTRSAIEtAIFwkS1SAIE0AIFwkS1SAIEtAIFwkTRSAIEtAIFwkS1SAIE0AIFwkSlSAIEtAIFwkTVSAIEpAIFwkSlSAIE1AIFwkTBSAIEpAIFwkSlSAIEwAIFwkTVSAIEpAIFwkTBSAIE1AIFwkTVSAIEwAIFwkStSAIE1AIFwkTdSAIErAIFwkStSAIE3AIFwkTJSAIErAIFwkStSAIEyAIFwkTdSAIErAIFwkTJSAIE3AIFwkTdSAIEyAIFwgTcAAP8vAE1UcmsAAAgHAMJRAJJIPniSTCwAgkgAeJJPPgCCTAB4klQsAIJPAHiSTz4AglQAeJJMLACCTwB4kkg+AIJMAHiSTCwAgkgAeJJPPgCCTAB4klQsAIJPAHiSTz4AglQAeJJMLACCTwB4kkg+AIJMAHiSTCwAgkgAeJJPPgCCTAB4klQsAIJPAHiSRT4AglQAeJJILACCRQB4kkw+AIJIAHiSUSwAgkwAeJJMPgCCUQB4kkgsAIJMAHiSRT4AgkgAeJJILACCRQB4kkw+AIJIAHiSUSwAgkwAeJJMPgCCUQB4kkgsAIJMAHiSRT4AgkgAeJJILACCRQB4kkw+AIJIAHiSUSwAgkwAeJJBPgCCUQB4kkUsAIJBAHiSSD4AgkUAeJJNLACCSAB4kkg+AIJNAHiSRSwAgkgAeJJBPgCCRQB4kkUsAIJBAHiSSD4AgkUAeJJNLACCSAB4kkg+AIJNAHiSRSwAgkgAeJJBPgCCRQB4kkUsAIJBAHiSSD4AgkUAeJJNLACCSAB4kkM+AIJNAHiSRywAgkMAeJJKPgCCRwB4kk8sAIJKAHiSSj4Agk8AeJJHLACCSgB4kkM+AIJHAHiSRywAgkMAeJJKPgCCRwB4kk8sAIJKAHiSSj4Agk8AeJJHLACCSgB4kkM+AIJHAHiSRywAgkMAeJJKPgCCRwB4kk8sAIJKAHiSSD4Agk8AeJJMLACCSAB4kk8+AIJMAHiSVCwAgk8AeJJPPgCCVAB4kkwsAIJPAHiSSD4AgkwAeJJMLACCSAB4kk8+AIJMAHiSVCwAgk8AeJJPPgCCVAB4kkwsAIJPAHiSSD4AgkwAeJJMLACCSAB4kk8+AIJMAHiSVCwAgk8AeJJFPgCCVAB4kkgsAIJFAHiSTD4AgkgAeJJRLACCTAB4kkw+AIJRAHiSSCwAgkwAeJJFPgCCSAB4kkgsAIJFAHiSTD4AgkgAeJJRLACCTAB4kkw+AIJRAHiSSCwAgkwAeJJFPgCCSAB4kkgsAIJFAHiSTD4AgkgAeJJRLACCTAB4kkE+AIJRAHiSRSwAgkEAeJJIPgCCRQB4kk0sAIJIAHiSSD4Agk0AeJJFLACCSAB4kkE+AIJFAHiSRSwAgkEAeJJIPgCCRQB4kk0sAIJIAHiSSD4Agk0AeJJFLACCSAB4kkE+AIJFAHiSRSwAgkEAeJJIPgCCRQB4kk0sAIJIAHiSQz4Agk0AeJJHLACCQwB4kko+AIJHAHiSTywAgkoAeJJKPgCCTwB4kkcsAIJKAHiSQz4AgkcAeJJHLACCQwB4kko+AIJHAHiSTywAgkoAeJJKPgCCTwB4kkcsAIJKAHiSQz4AgkcAeJJHLACCQwB4kko+AIJHAHiSTywAgkoAeJJIPgCCTwB4kkwsAIJIAHiSTz4AgkwAeJJULACCTwB4kk8+AIJUAHiSTCwAgk8AeJJIPgCCTAB4kkwsAIJIAHiSTz4AgkwAeJJULACCTwB4kk8+AIJUAHiSTCwAgk8AeJJIPgCCTAB4kkwsAIJIAHiSTz4AgkwAeJJULACCTwB4kkU+AIJUAHiSSCwAgkUAeJJMPgCCSAB4klEsAIJMAHiSTD4AglEAeJJILACCTAB4kkU+AIJIAHiSSCwAgkUAeJJMPgCCSAB4klEsAIJMAHiSTD4AglEAeJJILACCTAB4kkU+AIJIAHiSSCwAgkUAeJJMPgCCSAB4klEsAIJMAHiSQT4AglEAeJJFLACCQQB4kkg+AIJFAHiSTSwAgkgAeJJIPgCCTQB4kkUsAIJIAHiSQT4AgkUAeJJFLACCQQB4kkg+AIJFAHiSTSwAgkgAeJJIPgCCTQB4kkUsAIJIAHiSQT4AgkUAeJJFLACCQQB4kkg+AIJFAHiSTSwAgkgAeJJDPgCCTQB4kkcsAIJDAHiSSj4AgkcAeJJPLACCSgB4kko+AIJPAHiSRywAgkoAeJJDPgCCRwB4kkcsAIJDAHiSSj4AgkcAeJJPLACCSgB4kko+AIJPAHiSRywAgkoAeJJDPgCCRwB4kkcsAIJDAHiSSj4AgkcAeJJPLACCSgB4kkg+AIJPAHiSTCwAgkgAeJJPPgCCTAB4klQsAIJPAHiSTz4AglQAeJJMLACCTwB4kkg+AIJMAHiSTCwAgkgAeJJPPgCCTAB4klQsAIJPAHiSTz4AglQAeJJMLACCTwB4kkg+AIJMAHiSTCwAgkgAeJJPPgCCTAB4klQsAIJPAHiSRT4AglQAeJJILACCRQB4kkw+AIJIAHiSUSwAgkwAeJJMPgCCUQB4kkgsAIJMAHiSRT4AgkgAeJJILACCRQB4kkw+AIJIAHiSUSwAgkwAeJJMPgCCUQB4kkgsAIJMAHiSRT4AgkgAeJJILACCRQB4kkw+AIJIAHiSUSwAgkwAeJJBPgCCUQB4kkUsAIJBAHiSSD4AgkUAeJJNLACCSAB4kkg+AIJNAHiSRSwAgkgAeJJBPgCCRQB4kkUsAIJBAHiSSD4AgkUAeJJNLACCSAB4kkg+AIJNAHiSRSwAgkgAeJJBPgCCRQB4kkUsAIJBAHiSSD4AgkUAeJJNLACCSAB4kkM+AIJNAHiSRywAgkMAeJJKPgCCRwB4kk8sAIJKAHiSSj4Agk8AeJJHLACCSgB4kkM+AIJHAHiSRywAgkMAeJJKPgCCRwB4kk8sAIJKAHiSSj4Agk8AeJJHLACCSgB4kkM+AIJHAHiSRywAgkMAeJJKPgCCRwB4kk8sAIJKAHiCTwAA/y8ATVRyawAACCcAyQAAmSRuAJkqNACZMVB4iSQAAIkqAHiZKjQAiTEAeIkqAHiZJmQAmSo0eIkmAACJKgB4mSRuAJkqNHiZLjAAiSQAAIkqAHiZJG4AmSo0AIkuAHiJJAAAiSoAeJkqNHiJKgB4mSZkAJkqNHiJJgAAiSoAeJkkbgCZKjR4mS4wAIkkAACJKgB4mSRuAJkqNACJLgB4iSQAAIkqAHiZKjR4iSoAeJkmZACZKjR4iSYAAIkqAHiZJG4AmSo0eJkuMACJJAAAiSoAeJkkbgCZKjQAiS4AeIkkAACJKgB4mSo0eIkqAHiZJmQAmSo0eIkmAACJKgB4mSRuAJkqNHiZLjAAiSQAAIkqAHiZJG4AmSo0AIkuAHiJJAAAiSoAeJkqNHiJKgB4mSZkAJkqNHiJJgAAiSoAeJkkbgCZKjR4mS4wAIkkAACJKgB4mSRuAJkqNACJLgB4iSQAAIkqAHiZKjR4iSoAeJkmZACZKjR4iSYAAIkqAHiZJG4AmSo0eJkuMACJJAAAiSoAeJkkbgCZKjQAiS4AeIkkAACJKgB4mSo0eIkqAHiZJmQAmSo0eIkmAACJKgB4mSRuAJkqNHiZLjAAiSQAAIkqAHiZJG4AmSo0AIkuAHiJJAAAiSoAeJkqNHiJKgB4mSZkAJkqNHiJJgAAiSoAeJkkbgCZKjR4mS4wAIkkAACJKgB4mSRuAJkqNACZMVAAiS4AeIkkAACJKgB4mSo0AIkxAHiJKgB4mSZkAJkqNHiJJgAAiSoAeJkkbgCZKjR4mS4wAIkkAACJKgB4mSRuAJkqNACJLgB4iSQAAIkqAHiZKjR4iSoAeJkmZACZKjR4iSYAAIkqAHiZJG4AmSo0eJkuMACJJAAAiSoAeJkkbgCZKjQAiS4AeIkkAACJKgB4mSo0eIkqAHiZJmQAmSo0eIkmAACJKgB4mSRuAJkqNHiZLjAAiSQAAIkqAHiZJG4AmSo0AIkuAHiJJAAAiSoAeJkqNHiJKgB4mSZkAJkqNHiJJgAAiSoAeJkkbgCZKjR4mS4wAIkkAACJKgB4mSRuAJkqNACJLgB4iSQAAIkqAHiZKjR4iSoAeJkmZACZKjR4iSYAAIkqAHiZJG4AmSo0eJkuMACJJAAAiSoAeJkkbgCZKjQAiS4AeIkkAACJKgB4mSo0eIkqAHiZJmQAmSo0eIkmAACJKgB4mSRuAJkqNHiZLjAAiSQAAIkqAHiZJG4AmSo0AIkuAHiJJAAAiSoAeJkqNHiJKgB4mSZkAJkqNHiJJgAAiSoAeJkkbgCZKjR4mS4wAIkkAACJKgB4mSRuAJkqNACJLgB4iSQAAIkqAHiZKjR4iSoAeJkmZACZKjR4iSYAAIkqAHiZJG4AmSo0eJkuMACJJAAAiSoAeJkkbgCZKjQAmTFQAIkuAHiJJAAAiSoAeJkqNACJMQB4iSoAeJkmZACZKjR4iSYAAIkqAHiZJG4AmSo0eJkuMACJJAAAiSoAeJkkbgCZKjQAiS4AeIkkAACJKgB4mSo0eIkqAHiZJmQAmSo0eIkmAACJKgB4mSRuAJkqNHiZLjAAiSQAAIkqAHiZJG4AmSo0AIkuAHiJJAAAiSoAeJkqNHiJKgB4mSZkAJkqNHiJJgAAiSoAeJkkbgCZKjR4mS4wAIkkAACJKgB4mSRuAJkqNACJLgB4iSQAAIkqAHiZKjR4iSoAeJkmZACZKjR4iSYAAIkqAHiZJG4AmSo0eJkuMACJJAAAiSoAeJkkbgCZKjQAiS4AeIkkAACJKgB4mSo0eIkqAHiZJmQAmSo0eIkmAACJKgB4mSRuAJkqNHiZLjAAiSQAAIkqAHiZJG4AmSo0AIkuAHiJJAAAiSoAeJkqNHiJKgB4mSZkAJkqNHiJJgAAiSoAeJkkbgCZKjR4mS4wAIkkAACJKgB4mSRuAJkqNACJLgB4iSQAAIkqAHiZKjR4iSoAeJkmZACZKjR4iSYAAIkqAHiZJG4AmSo0eJkuMACJJAAAiSoAeJkkbgCZKjQAiS4AeIkkAACJKgB4mSo0eIkqAHiZJmQAmSo0eIkmAACJKgB4mSRuAJkqNHiZLjAAiSQAAIkqAHiZJG4AmSo0AJkxUACJLgB4iSQAAIkqAHiZKjQAiTEAeIkqAHiZJmQAmSo0eIkmAACJKgB4mSRuAJkqNHiZLjAAiSQAAIkqAHiZJG4AmSo0AIkuAHiJJAAAiSoAeJkqNHiJKgB4mSZkAJkqNHiJJgAAiSoAeJkkbgCZKjR4mS4wAIkkAACJKgB4mSRuAJkqNACJLgB4iSQAAIkqAHiZKjR4iSoAeJkmZACZKjR4iSYAAIkqAHiZJG4AmSo0eJkuMACJJAAAiSoAeJkkbgCZKjQAiS4AeIkkAACJKgB4mSo0eIkqAHiZJmQAmSo0eIkmAACJKgB4mSRuAJkqNHiZLjAAiSQAAIkqAHiZJG4AmSo0AIkuAHiJJAAAiSoAeJkqNHiJKgB4mSZkAJkqNHiJJgAAiSoAeJkkbgCZKjR4mS4wAIkkAACJKgB4mSRuAJkqNACJLgB4iSQAAIkqAHiZKjR4iSoAeJkmZACZKjR4iSYAAIkqAHiZJG4AmSo0eJkuMACJJAAAiSoAeJkkbgCZKjQAiS4AeIkkAACJKgB4mSo0eIkqAHiZJmQAmSo0eIkmAACJKgB4mSRuAJkqNHiZLjAAiSQAAIkqAHiZJG4AmSo0AIkuAHiJJAAAiSoAeJkqNHiJKgB4mSZkAJkqNHiJJgAAiSoAeJkkbgCZKjR4mS4wAIkkAACJKgB4iS4AAP8vAA==";
  const LANE_COLORS = { 0: "#00c8ff", 1: "#9257ff", 2: "#d946ef", 9: "#ff9f43" };

  function parseMidi(buf) {
    const d = new DataView(buf); let p = 0;
    const u32 = () => { const v = d.getUint32(p); p += 4; return v; };
    const u16 = () => { const v = d.getUint16(p); p += 2; return v; };
    const vl = () => { let v = 0, b; do { b = d.getUint8(p++); v = (v << 7) | (b & 127); } while (b & 128); return v; };
    p += 4; u32(); u16(); const n = u16(), div = u16();
    const notes = []; let tempo = 500000; let maxTick = 0; const programs = {};
    for (let t = 0; t < n; t++) {
      p += 4; const len = u32(); const end = p + len; let tick = 0, run = 0; const on = {};
      while (p < end) {
        tick += vl();
        const s = d.getUint8(p);
        if (s === 0xff) {
          const type = d.getUint8(p + 1); p += 2; const l = vl();
          if (type === 0x51) tempo = (d.getUint8(p) << 16) | (d.getUint8(p + 1) << 8) | d.getUint8(p + 2);
          p += l; continue;
        }
        if (s === 0xf0 || s === 0xf7) { p++; p += vl(); continue; }
        if (s & 128) { run = s; p++; }
        const type = run & 0xf0, ch = run & 0x0f;
        const a = d.getUint8(p++);
        const b = (type === 0xc0 || type === 0xd0) ? 0 : d.getUint8(p++);
        if (type === 0xc0) { programs[ch] = a; continue; }
        if (type === 0x90 && b > 0) { on[ch + ":" + a] = tick; }
        else if (type === 0x80 || type === 0x90) {
          const key = ch + ":" + a;
          if (on[key] !== undefined) { notes.push({ n: a, s: on[key], e: tick, ch }); delete on[key]; }
        }
      }
      maxTick = Math.max(maxTick, tick);
      p = end;
    }
    return { notes, div, tempo, maxTick, programs };
  }

  function midiBytes() {
    return Uint8Array.from(atob(MIDI_B64), (c) => c.charCodeAt(0));
  }

  function makeNoiseBuffer(actx, seconds) {
    const len = Math.floor(actx.sampleRate * seconds);
    const buf = actx.createBuffer(1, len, actx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  function scheduleDrum(actx, dest, note, when, vel) {
    const gain = actx.createGain();
    gain.connect(dest);
    if (note === 36) {
      const osc = actx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(150, when);
      osc.frequency.exponentialRampToValueAtTime(42, when + 0.12);
      gain.gain.setValueAtTime((vel / 127) * 0.9, when);
      gain.gain.exponentialRampToValueAtTime(0.001, when + 0.18);
      osc.connect(gain); osc.start(when); osc.stop(when + 0.2);
    } else if (note === 38) {
      const src = actx.createBufferSource();
      src.buffer = makeNoiseBuffer(actx, 0.2);
      const bp = actx.createBiquadFilter();
      bp.type = "bandpass"; bp.frequency.value = 1800;
      gain.gain.setValueAtTime((vel / 127) * 0.7, when);
      gain.gain.exponentialRampToValueAtTime(0.001, when + 0.16);
      src.connect(bp).connect(gain); src.start(when); src.stop(when + 0.2);
    } else if (note === 49) {
      const src = actx.createBufferSource();
      src.buffer = makeNoiseBuffer(actx, 0.5);
      const hp = actx.createBiquadFilter();
      hp.type = "highpass"; hp.frequency.value = 5000;
      gain.gain.setValueAtTime((vel / 127) * 0.35, when);
      gain.gain.exponentialRampToValueAtTime(0.001, when + 0.4);
      src.connect(hp).connect(gain); src.start(when); src.stop(when + 0.5);
    } else {
      const src = actx.createBufferSource();
      src.buffer = makeNoiseBuffer(actx, 0.08);
      const hp = actx.createBiquadFilter();
      hp.type = "highpass"; hp.frequency.value = 7000;
      gain.gain.setValueAtTime((vel / 127) * 0.3, when);
      gain.gain.exponentialRampToValueAtTime(0.001, when + 0.06);
      src.connect(hp).connect(gain); src.start(when); src.stop(when + 0.09);
    }
  }

  function scheduleNote(actx, dest, nt, when, dur, type, gainScale) {
    if (nt.ch === 9) { scheduleDrum(actx, dest, nt.n, when, 90); return; }
    const osc = actx.createOscillator(), g = actx.createGain();
    osc.type = type;
    osc.frequency.value = 440 * Math.pow(2, (nt.n - 69) / 12);
    const peak = 0.1 * gainScale;
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(peak, when + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, Math.max(when + 0.05, when + dur));
    osc.connect(g).connect(dest);
    osc.start(when); osc.stop(Math.max(when + 0.05, when + dur) + 0.03);
  }

  function initMidi() {
    const btn = $("#btnMidi"), status = $("#midiStatus");
    const canvas = $("#midiRoll");
    const tempoIn = $("#midiTempo"), tempoLabel = $("#midiTempoLabel");
    const instrument = $("#midiInstrument");
    const volIn = $("#midiVolume"), volLabel = $("#midiVolumeLabel");
    const loopSel = $("#midiLoop");
    const wavBtn = $("#btnMidiWav");
    if (!btn) return;

    const midi = parseMidi(midiBytes().buffer);
    const allTicks = Math.max(1, midi.maxTick);
    const pitches = midi.notes.filter((n) => n.ch !== 9).map((n) => n.n);
    const minP = Math.min.apply(null, pitches.concat([60]));
    const maxP = Math.max.apply(null, pitches.concat([60]));
    const ctx2d = canvas ? canvas.getContext("2d") : null;
    const lanesEl = $("#midiLanes");

    function drawRoll(progress) {
      if (!ctx2d) return;
      const w = canvas.width, h = canvas.height, pad = 8;
      ctx2d.clearRect(0, 0, w, h);
      ctx2d.fillStyle = "#0a1422";
      ctx2d.fillRect(0, 0, w, h);
      ctx2d.strokeStyle = "rgba(255, 255, 255, 0.05)";
      for (let i = 1; i < 8; i++) {
        const x = (w / 8) * i;
        ctx2d.beginPath(); ctx2d.moveTo(x, 0); ctx2d.lineTo(x, h); ctx2d.stroke();
      }
      const usable = w - pad * 2;
      const range = Math.max(1, maxP - minP);
      const drumH = h - pad * 2;
      midi.notes.forEach((nt) => {
        const x = pad + (nt.s / allTicks) * usable;
        const bw = Math.max(2.5, ((nt.e - nt.s) / allTicks) * usable);
        let y, bh;
        if (nt.ch === 9) {
          y = drumH - 6;
          bh = 4;
        } else {
          y = pad + (1 - (nt.n - minP) / range) * (h - pad * 2 - 10);
          bh = 5;
        }
        ctx2d.fillStyle = LANE_COLORS[nt.ch] || "#00c8ff";
        ctx2d.fillRect(x, y, bw, bh);
      });
      if (progress > 0) {
        const x = pad + Math.min(1, progress) * usable;
        ctx2d.fillStyle = "#ff4d6d";
        ctx2d.fillRect(x, 0, 2, h);
      }
    }

    let audioCtx = null, stopTimer = null, raf = null, startAt = 0, totalDur = 0;

    function speedFactor() {
      const pct = tempoIn ? Number(tempoIn.value) : 100;
      return 100 / pct;
    }
    function gainValue() {
      const v = volIn ? Number(volIn.value) : 0.8;
      return 0.75 + v * 0.5;
    }

    function stop() {
      if (window.midiOndas) window.midiOndas.detach();
      if (audioCtx) { try { audioCtx.close(); } catch (e) {} audioCtx = null; }
      clearTimeout(stopTimer);
      if (raf) cancelAnimationFrame(raf);
      raf = null;
      btn.textContent = "Tocar MIDI";
      if (status) status.textContent = "Parado";
      drawRoll(0);
    }

    function frame() {
      if (!audioCtx) return;
      const elapsed = audioCtx.currentTime - startAt;
      const progress = totalDur > 0 ? elapsed / totalDur : 0;
      drawRoll(progress);
      if (progress < 1) raf = requestAnimationFrame(frame);
    }

    function play() {
      const factor = speedFactor();
      const type = instrument ? instrument.value : "square";
      const gainScale = gainValue();
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const t0 = audioCtx.currentTime + 0.08;
      const master = audioCtx.createGain();
      master.gain.value = gainScale;
      master.connect(audioCtx.destination);
      if (window.midiOndas) window.midiOndas.attach(audioCtx, master);
      const sec = (t) => (t * midi.tempo) / 1e6 / midi.div * factor;
      let total = 0;
      midi.notes.forEach((nt) => {
        total = Math.max(total, sec(nt.e));
      });
      midi.notes.forEach((nt) => {
        const st = t0 + sec(nt.s);
        const dur = sec(nt.e - nt.s);
        scheduleNote(audioCtx, master, nt, st, dur, type, 1);
      });
      totalDur = total;
      startAt = t0;
      btn.textContent = "Parar";
      if (status) status.textContent = "Tocando (" + midi.notes.length + " notas)";
      if (loopSel && loopSel.value === "1") {
        stopTimer = setTimeout(() => { stop(); play(); }, (total + 0.4) * 1000);
      } else {
        stopTimer = setTimeout(stop, (total + 0.6) * 1000);
      }
      raf = requestAnimationFrame(frame);
    }

    btn.addEventListener("click", () => (audioCtx ? stop() : play()));

    if (tempoIn && tempoLabel) {
      tempoIn.addEventListener("input", () => { tempoLabel.textContent = tempoIn.value + "%"; });
    }
    if (volIn && volLabel) {
      volIn.addEventListener("input", () => { volLabel.textContent = Math.round(Number(volIn.value) * 100) + "%"; });
    }
    if (wavBtn) wavBtn.addEventListener("click", exportWav);

    // Offline render -> WAV download
    async function exportWav() {
      const OfflineCtx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      if (!OfflineCtx) { if (status) status.textContent = "Exportação WAV não suportada."; return; }
      if (wavBtn) wavBtn.disabled = true;
      if (status) status.textContent = "Renderizando WAV...";
      const factor = speedFactor();
      const type = instrument ? instrument.value : "square";
      const sec = (t) => (t * midi.tempo) / 1e6 / midi.div * factor;
      let total = 0;
      midi.notes.forEach((nt) => { total = Math.max(total, sec(nt.e)); });
      const sampleRate = 44100;
      const actx = new OfflineCtx(1, Math.ceil((total + 0.6) * sampleRate), sampleRate);
      const master = actx.createGain();
      master.gain.value = gainValue();
      master.connect(actx.destination);
      midi.notes.forEach((nt) => {
        const st = sec(nt.s) + 0.05;
        const dur = sec(nt.e - nt.s);
        scheduleNote(actx, master, nt, st, dur, type, 1);
      });
      try {
        const rendered = await actx.startRendering();
        const wav = encodeWav(rendered.getChannelData(0), rendered.sampleRate);
        downloadBlob(new Blob([wav], { type: "audio/wav" }), "tema-veloz.wav");
        if (status) status.textContent = "WAV exportado.";
      } catch (e) {
        if (status) status.textContent = "Falha ao renderizar WAV.";
      }
      if (wavBtn) wavBtn.disabled = false;
    }

    if (lanesEl) {
      lanesEl.querySelectorAll("span").forEach((s) => {
        s.style.setProperty("--lane", LANE_COLORS[{ melodia: 0, baixo: 1, arpejo: 2, bateria: 9 }[s.dataset.lane]] || "#00c8ff");
      });
    }

    drawRoll(0);
    window.addEventListener("beforeunload", () => { if (audioCtx) stop(); });
  }

  function encodeWav(samples, sampleRate) {
    const buffer = new ArrayBuffer(44 + samples.length * 2);
    const view = new DataView(buffer);
    const writeStr = (off, s) => { for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i)); };
    writeStr(0, "RIFF");
    view.setUint32(4, 36 + samples.length * 2, true);
    writeStr(8, "WAVE");
    writeStr(12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeStr(36, "data");
    view.setUint32(40, samples.length * 2, true);
    let off = 44;
    for (let i = 0; i < samples.length; i++) {
      let s = Math.max(-1, Math.min(1, samples[i]));
      view.setInt16(off, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      off += 2;
    }
    return buffer;
  }

  function initVideo() {
    const video = $("#labVideo");
    const resEl = $("#videoRes"), durEl = $("#videoDur");
    if (!video) return;
    const update = () => {
      if (resEl && video.videoWidth) resEl.textContent = video.videoWidth + " x " + video.videoHeight;
      if (durEl && isFinite(video.duration)) durEl.textContent = formatTime(video.duration);
    };
    video.addEventListener("loadedmetadata", update);
    if (video.readyState >= 1) update();
  }

  function initAnimation() {
    const canvas = $("#animCanvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const toggle = $("#btnAnimToggle");
    const stepBtn = $("#btnAnimStep");
    const fpsIn = $("#animFps"), fpsLabel = $("#animFpsLabel");
    const speedIn = $("#animSpeed"), speedLabel = $("#animSpeedLabel");
    const statusEl = $("#animStatus");
    const dlBtn = $("#btnAnimDownload"), pngBtn = $("#btnAnimPng");
    const frameLabel = $("#animFrame");
    const viewSel = $("#animView"), gifImg = $("#animGif");

    const FRAME = 128, COUNT = 8;
    const sprite = new Image();
    let sheetReady = false;
    let frame = 0, running = true, acc = 0, last = 0, raf = null;
    let fps = fpsIn ? Number(fpsIn.value) : 12;
    let speed = speedIn ? Number(speedIn.value) : 1;

    function setStatus(msg) { if (statusEl) statusEl.textContent = msg; }
    function updateFrameLabel() { if (frameLabel) frameLabel.textContent = "quadro " + (frame + 1) + " / " + COUNT; }

    function drawBackground() {
      const w = canvas.width, h = canvas.height;
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#0a1422"); g.addColorStop(1, "#0d1a2e");
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "rgba(0, 200, 255, 0.08)";
      for (let x = 0; x < w; x += 28) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
      for (let y = 0; y < h; y += 28) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
      const floorY = h - 44;
      ctx.fillStyle = "rgba(0, 200, 255, 0.18)";
      ctx.fillRect(0, floorY, w, 2);
      // scrolling lane markers
      const shift = (last / 16) % 40;
      ctx.fillStyle = "rgba(0, 200, 255, 0.15)";
      for (let x = -40 + shift; x < w; x += 40) ctx.fillRect(x, floorY + 6, 18, 3);
    }

    function render() {
      const w = canvas.width, h = canvas.height;
      drawBackground();
      if (!sheetReady) {
        ctx.fillStyle = "#aab6c8";
        ctx.font = "14px sans-serif";
        ctx.fillText("Carregando sprite sheet...", 20, h / 2);
        return;
      }
      const scale = 1.6;
      const dw = FRAME * scale, dh = FRAME * scale;
      const dx = w / 2 - dw / 2;
      const dy = h - dh - 26;
      ctx.imageSmoothingEnabled = false;
      // soft glow behind mascot
      const glow = ctx.createRadialGradient(w / 2, h - dh / 2, 10, w / 2, h - dh / 2, dw);
      glow.addColorStop(0, "rgba(0, 200, 255, 0.20)");
      glow.addColorStop(1, "rgba(0, 200, 255, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(sprite, frame * FRAME, 0, FRAME, FRAME, dx, dy, dw, dh);
      // HUD
      ctx.fillStyle = "#00c8ff";
      ctx.font = "bold 12px monospace";
      ctx.fillText("FRAME " + String(frame + 1).padStart(2, "0") + "/08", 14, 22);
      ctx.fillStyle = "#aab6c8";
      ctx.fillText(fps + " FPS · " + speed + "x", 14, 40);
    }

    function loop(ts) {
      if (!last) last = ts;
      const dt = Math.min(0.1, (ts - last) / 1000);
      last = ts;
      if (running) {
        acc += dt * speed * fps;
        if (acc >= 1) {
          const add = Math.floor(acc);
          acc -= add;
          frame = (frame + add) % COUNT;
          updateFrameLabel();
        }
      }
      render();
      raf = requestAnimationFrame(loop);
    }

    sprite.onload = () => { sheetReady = true; render(); };
    sprite.onerror = () => { setStatus("Não foi possível carregar o sprite."); };
    sprite.src = "assets/img/sprite-mascote.png";

    if (toggle) {
      toggle.addEventListener("click", () => {
        running = !running;
        toggle.textContent = running ? "Pausar" : "Retomar";
        render();
      });
    }
    if (stepBtn) {
      stepBtn.addEventListener("click", () => {
        running = false;
        if (toggle) toggle.textContent = "Retomar";
        frame = (frame + 1) % COUNT;
        updateFrameLabel();
        render();
      });
    }
    if (fpsIn && fpsLabel) {
      fpsIn.addEventListener("input", () => {
        fps = Number(fpsIn.value);
        fpsLabel.textContent = fps;
        render();
      });
    }
    if (speedIn && speedLabel) {
      speedIn.addEventListener("input", () => {
        speed = Number(speedIn.value);
        speedLabel.textContent = (speed % 1 === 0 ? speed : speed.toFixed(2)) + "x";
        render();
      });
    }
    if (viewSel && gifImg) {
      viewSel.addEventListener("change", () => {
        const gif = viewSel.value === "gif";
        gifImg.hidden = !gif;
        canvas.hidden = gif;
      });
    }

    if (pngBtn) {
      pngBtn.addEventListener("click", () => {
        render();
        canvas.toBlob((blob) => {
          if (!blob) { setStatus("Não foi possível exportar o quadro."); return; }
          downloadBlob(blob, "mascote-quadro-" + (frame + 1) + ".png");
          setStatus("Quadro PNG exportado.");
        }, "image/png");
      });
    }

    if (dlBtn) {
      dlBtn.addEventListener("click", () => {
        if (!canvas.captureStream || !window.MediaRecorder) {
          setStatus("Exportação WebM não suportada neste navegador.");
          return;
        }
        const stream = canvas.captureStream(30);
        const types = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"];
        const mime = types.find((m) => window.MediaRecorder.isTypeSupported(m));
        let rec;
        try { rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined); }
        catch (e) { setStatus("Não foi possível iniciar a gravação."); return; }
        const chunks = [];
        rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
        rec.onstop = () => {
          downloadBlob(new Blob(chunks, { type: "video/webm" }), "mascote.webm");
          setStatus("Animação WebM exportada.");
        };
        running = true;
        if (toggle) toggle.textContent = "Pausar";
        rec.start();
        setStatus("Gravando animação (4 s)...");
        setTimeout(() => { if (rec.state !== "inactive") rec.stop(); }, 4000);
      });
    }

    updateFrameLabel();
    render();
    raf = requestAnimationFrame(loop);
  }

  initAudio();
  initMidi();
  initVideo();
  initAnimation();
})();
