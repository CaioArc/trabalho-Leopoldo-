(function () {
  "use strict";
  const tabs = Array.from(document.querySelectorAll(".lab-tabs [role='tab']"));
  const panels = Array.from(document.querySelectorAll(".lab-panel"));
  const subs = Array.from(document.querySelectorAll(".nav-sublink"));
  if (!tabs.length) return;

  const ids = tabs.map((t) => t.dataset.tab);

  function pauseMedia(except) {
    panels.forEach((p) => {
      if (p.id === "lab-" + except) return;
      p.querySelectorAll("audio, video").forEach((m) => m.pause());
    });
  }

  function show(id, opts) {
    if (!ids.includes(id)) id = ids[0];
    pauseMedia(id);
    tabs.forEach((t) => {
      const on = t.dataset.tab === id;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
    });
    panels.forEach((p) => { p.hidden = p.id !== "lab-" + id; });
    subs.forEach((a) => a.classList.toggle("is-active", a.dataset.tab === id));
    if (opts && opts.scroll) {
      const top = document.querySelector(".lab-tabs");
      if (top) top.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    if (opts && opts.focus) document.getElementById("tab-" + id).focus();
  }

  tabs.forEach((t, i) => {
    t.addEventListener("click", () => {
      history.replaceState(null, "", "#lab-" + t.dataset.tab);
      show(t.dataset.tab);
    });
    t.addEventListener("keydown", (e) => {
      let n = null;
      if (e.key === "ArrowRight") n = (i + 1) % tabs.length;
      else if (e.key === "ArrowLeft") n = (i - 1 + tabs.length) % tabs.length;
      else if (e.key === "Home") n = 0;
      else if (e.key === "End") n = tabs.length - 1;
      if (n === null) return;
      e.preventDefault();
      history.replaceState(null, "", "#lab-" + ids[n]);
      show(ids[n], { focus: true });
    });
  });

  document.querySelectorAll("[data-goto]").forEach((b) => {
    b.addEventListener("click", () => {
      history.replaceState(null, "", "#lab-" + b.dataset.goto);
      show(b.dataset.goto, { scroll: true });
    });
  });

  function fromHash(scroll) {
    const h = location.hash.replace("#", "");
    if (h.indexOf("lab-") === 0) show(h.slice(4), { scroll: scroll });
  }
  window.addEventListener("hashchange", () => fromHash(true));
  fromHash(false);
  if (location.hash.indexOf("#lab-") === 0) {
    setTimeout(() => {
      const lab = document.getElementById("laboratorio");
      if (lab) lab.scrollIntoView();
    }, 50);
  }
})();
