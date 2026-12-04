/* Progresso do curso: barra de leitura, % concluído e etapas marcadas. */
(function () {
  "use strict";
  const bar = document.getElementById("topProgress");
  const pct = document.getElementById("courseProgress");
  const pctBar = document.getElementById("courseProgressBar");
  const links = Array.from(document.querySelectorAll(".nav .nav-link"));
  let ticking = false;

  function update() {
    ticking = false;
    const doc = document.documentElement;
    const max = doc.scrollHeight - window.innerHeight;
    const p = max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0;
    if (bar) bar.style.width = p + "%";
    if (pct) pct.textContent = Math.round(p) + "%";
    if (pctBar) pctBar.style.width = p + "%";
    const active = links.findIndex((a) => a.classList.contains("is-active"));
    links.forEach((a, i) => a.classList.toggle("is-done", active > -1 && i < active));
  }
  function onScroll() {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  new MutationObserver(onScroll).observe(document.getElementById("nav") || document.body, {
    attributes: true, subtree: true, attributeFilter: ["class"]
  });
  update();
})();
