(() => {
  const subjects = [...document.querySelectorAll("[data-scroll-sketch]")];
  if (!subjects.length) return;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const live = new Set();
  let frame = 0;
  const clamp = (x, min, max) => Math.max(min, Math.min(x, max));
  const render = () => {
    frame = 0;
    const height = window.innerHeight;
    const compact = window.innerWidth <= 680;
    const states = [...live].map(el => {
      const rect = el.getBoundingClientRect();
      const hero = !!el.closest(".hero-figure");
      const phase = clamp((height * .98 - rect.top) / (height * .68 + rect.height * .28), 0, 1);
      const ease = phase * phase * (3 - 2 * phase);
      const travel = hero ? clamp(-rect.top / (height * .66), 0, 1) : 1 - ease;
      return {el, subject: (hero ? -10 : 14) * travel * (compact ? .6 : 1),
        grid: (hero ? 6 : -6) * travel, ink: hero ? Math.min(.22, travel * .22) : (1 - ease) * .9,
        focus: hero ? 1 : .72 + ease * .28};
    });
    for (const {el, subject, grid, ink, focus} of states) {
      el.style.setProperty("--object-y", subject.toFixed(2) + "px");
      el.style.setProperty("--grid-y", grid.toFixed(2) + "px");
      el.style.setProperty("--trace-offset", ink.toFixed(3));
      el.style.setProperty("--call-opacity", focus.toFixed(2));
    }
  };
  const queue = () => { if (!frame && !reduced.matches) frame = requestAnimationFrame(render); };
  const observer = "IntersectionObserver" in window
    ? new IntersectionObserver(records => {
      for (const record of records) (record.isIntersecting ? live.add(record.target) : live.delete(record.target));
      queue();
    }, { rootMargin: "120px 0px" }) : null;
  function configure() {
    observer?.disconnect();
    live.clear();
    window.removeEventListener("scroll", queue);
    window.removeEventListener("resize", queue);
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    for (const el of subjects) {
      if (reduced.matches) ["--object-y","--grid-y","--trace-offset","--call-opacity"].forEach(key => el.style.removeProperty(key));
      else if (observer) observer.observe(el);
      else live.add(el);
    }
    if (!reduced.matches) {
      window.addEventListener("scroll", queue, { passive: true });
      window.addEventListener("resize", queue, { passive: true });
      queue();
    }
  }
  reduced.addEventListener?.("change", configure);
  configure();
})();

(() => {
  const panels = [...document.querySelectorAll("[data-scroll-reveal]")];
  if (!panels.length) return;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let frame = 0;
  const clamp = x => Math.max(0, Math.min(x, 1));
  const ease = x => x * x * (3 - 2 * x);
  function render() {
    frame = 0;
    const height = document.documentElement.clientHeight;
    const travel = document.documentElement.clientWidth <= 680 ? 14 : 24;
    const states = panels.map(el => {
      const style = Number.parseFloat(el.style.getPropertyValue("--reveal-y")) || 0;
      const box = el.getBoundingClientRect();
      const translated = !el.matches(":focus-within, :target, :has(:target)");
      const top = box.top - (translated ? style : 0);
      const bottom = top + box.height;
      const entering = ease(clamp((height - top) / Math.min(155, height * .23)));
      const exiting = ease(clamp(bottom / Math.min(100, height * .16)));
      return [el, entering * exiting, travel * (exiting - entering)];
    });
    for (const [el, opacity, y] of states) {
      el.style.setProperty("--reveal-opacity", opacity.toFixed(3));
      el.style.setProperty("--reveal-y", y.toFixed(2) + "px");
    }
  }
  function queue() { if (!frame && !reduced.matches) frame = requestAnimationFrame(render); }
  function configure() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    window.removeEventListener("scroll", queue);
    window.removeEventListener("resize", queue);
    if (reduced.matches) {
      panels.forEach(el => {
        el.style.removeProperty("--reveal-opacity");
        el.style.removeProperty("--reveal-y");
      });
    } else {
      window.addEventListener("scroll", queue, {passive:true});
      window.addEventListener("resize", queue, {passive:true});
      queue();
    }
  }
  // Recompute when images finish laying out or a keyboard focus target changes.
  window.addEventListener("load", queue);
  document.addEventListener("focusin", queue);
  document.addEventListener("focusout", queue);
  if ("ResizeObserver" in window) new ResizeObserver(queue).observe(document.body);
  reduced.addEventListener?.("change", configure);
  configure();
})();
