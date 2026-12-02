(function () {
  "use strict";
  const $ = (s) => document.querySelector(s);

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

  // d: player MIDI (le o arquivo .mid e sintetiza com Web Audio)
  const MIDI_B64 = "TVRoZAAAAAYAAQACAeBNVHJrAAAAlQD/UQMHoSAAwFAAkDxgg2CAPAAAkEBgg2CAQAAAkENgg2CAQwAAkEhgh0CASAAAkEdgg2CARwAAkENgg2CAQwAAkEBgg2CAQAAAkEFgh0CAQQAAkEVgg2CARQAAkEhgg2CASAAAkE1gh0CATQAAkExgg2CATAAAkEhgg2CASAAAkENgg2CAQwAAkDxgiyCAPAAA/y8ATVRyawAAADQAwSYAkSRQjwCBJAAAkSlQjwCBKQAAkStQjwCBKwAAkSRQjwCBJAAAkSRQjwCBJAAA/y8A";
  const btn = $("#btnMidi"), status = $("#midiStatus");
  if (!btn) return;
  let ctx = null, timer = null;

  function parseMidi(buf) {
    const d = new DataView(buf); let p = 0;
    const u32 = () => { const v = d.getUint32(p); p += 4; return v; };
    const u16 = () => { const v = d.getUint16(p); p += 2; return v; };
    const vl = () => { let v = 0, b; do { b = d.getUint8(p++); v = (v << 7) | (b & 127); } while (b & 128); return v; };
    p += 4; u32(); u16(); const n = u16(), div = u16();
    const notes = []; let tempo = 500000;
    for (let t = 0; t < n; t++) {
      p += 4; const len = u32(); const end = p + len; let tick = 0, run = 0; const on = {};
      while (p < end) {
        tick += vl();
        const s = d.getUint8(p);
        if (s === 0xff) { const type = d.getUint8(p + 1); p += 2; const l = vl();
          if (type === 0x51) tempo = (d.getUint8(p) << 16) | (d.getUint8(p + 1) << 8) | d.getUint8(p + 2);
          p += l; continue; }
        if (s === 0xf0 || s === 0xf7) { p++; p += vl(); continue; }
        if (s & 128) { run = s; p++; }
        const type = run & 0xf0, a = d.getUint8(p++);
        const b = (type === 0xc0 || type === 0xd0) ? 0 : d.getUint8(p++);
        if (type === 0x90 && b > 0) on[a] = tick;
        else if (type === 0x80 || type === 0x90) { if (on[a] !== undefined) { notes.push({ n: a, s: on[a], e: tick }); delete on[a]; } }
      }
      p = end;
    }
    return { notes, div, tempo };
  }

  function stop() {
    if (ctx) { ctx.close(); ctx = null; }
    clearTimeout(timer);
    btn.textContent = "Tocar MIDI";
    if (status) status.textContent = "Parado";
  }

  function play() {
    const bytes = Uint8Array.from(atob(MIDI_B64), (c) => c.charCodeAt(0));
    const m = parseMidi(bytes.buffer);
    const sec = (t) => (t * m.tempo) / 1e6 / m.div;
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    const t0 = ctx.currentTime + 0.1; let total = 0;
    m.notes.forEach((nt) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      const st = t0 + sec(nt.s), en = t0 + sec(nt.e);
      o.type = nt.n < 48 ? "triangle" : "square";
      o.frequency.value = 440 * Math.pow(2, (nt.n - 69) / 12);
      g.gain.setValueAtTime(0.0001, st);
      g.gain.exponentialRampToValueAtTime(0.12, st + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, en);
      o.connect(g).connect(ctx.destination);
      o.start(st); o.stop(en + 0.05);
      total = Math.max(total, sec(nt.e));
    });
    btn.textContent = "Parar";
    if (status) status.textContent = "Tocando (" + m.notes.length + " notas)";
    timer = setTimeout(stop, (total + 0.5) * 1000);
  }

  btn.addEventListener("click", () => (ctx ? stop() : play()));
})();
