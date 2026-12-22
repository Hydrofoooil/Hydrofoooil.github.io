/* One time-aligned video per demo keeps both views in sync, including when seeking. */
(() => {
  "use strict";
  const root = document.querySelector("[data-clips]");
  if (!root) return;
  const url = new URL(root.dataset.clips, document.baseURI);
  const el = selector => root.querySelector(selector);
  const control = name => el(`[data-action="${name}"]`);
  const video = el("video");
  const strip = el(".rp-strip");
  const grid = el(".rp-grid");
  const dialog = el("dialog");
  const search = el('input[type="search"]');
  const seek = el(".rp-seek");
  const notice = el(".rp-notice");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const playable = type => !!video.canPlayType("video/" + type);
  const formats = playable("mp4") || !playable("webm") ? ["mp4", "webm"] : ["webm", "mp4"];
  const file = (clip, ext) => new URL(clip.id + "." + ext, url).href;
  let current = 0;
  let format = 0;
  let visible = false;
  let paused = reduced.matches || !!navigator.connection?.saveData;
  let clips, choices, cards;

  function thumbnail(clip, index, detailed) {
    const button = document.createElement("button");
    button.type = "button";
    button.title = clip.title;
    button.setAttribute("aria-label", `${index + 1}. ${clip.title}, ${clip.dataset} ${clip.id}`);
    const img = new Image(224, 164);
    img.loading = "lazy";
    img.alt = "";
    img.src = file(clip, "thumb.jpg");
    button.append(img);
    if (detailed) {
      const meta = document.createElement("small");
      meta.textContent = `${clip.dataset} · ${clip.id}`;
      button.append(clip.title, meta);
    }
    button.addEventListener("click", () => {
      if (dialog.open) dialog.close();
      select(index, true);
    });
    return button;
  }

  function refreshButton() {
    const playing = !video.paused && !video.ended;
    control("play").classList.toggle("rp-playing", playing);
    control("play").setAttribute("aria-label", playing ? "Pause" : "Play");
  }

  function sync() {
    if (paused || document.hidden || !visible || dialog.open || !notice.hidden) {
      video.pause();
    } else if (video.paused) {
      video.play().catch(error => {
        if (error.name === "NotAllowedError") paused = true;
        refreshButton();
      });
    }
  }

  function loadVideo() {
    notice.hidden = true;
    const clip = clips[current];
    video.poster = file(clip, "jpg");
    video.src = file(clip, formats[format]);
    video.setAttribute("aria-label", clip.title + ". Human video on the left, MuJoCo replay on the right.");
    seek.value = 0;
    seek.style.setProperty("--fill", "0%");
    seek.setAttribute("aria-valuetext", "0 seconds");
    sync();
  }

  function select(index, manual = false) {
    current = (index + clips.length) % clips.length;
    format = 0;
    if (manual) paused = false;
    el(".rp-title").textContent = clips[current].title;
    el(".rp-count").textContent = `${String(current + 1).padStart(2, "0")} / ${clips.length}`;
    for (const list of [choices, cards]) {
      list?.forEach((b, i) => b.setAttribute("aria-current", String(i === current)));
    }
    centerChoice();
    loadVideo();
  }

  function centerChoice() {
    const active = choices[current];
    const left = active.offsetLeft + active.offsetWidth / 2 - strip.clientWidth / 2;
    strip.scrollTo({ left, behavior: reduced.matches ? "instant" : "smooth" });
  }

  function toggle() {
    if (!notice.hidden) { select(current, true); return; }
    paused = !video.paused;
    sync();
  }

  function filter() {
    const term = search.value.toLowerCase().trim();
    cards.forEach((b, i) => {
      const c = clips[i];
      b.hidden = !`${c.title} ${c.dataset} ${c.id}`.toLowerCase().includes(term);
    });
    el(".rp-empty").hidden = cards.some(b => !b.hidden);
    dialog.scrollTop = 0;
  }

  function browse() {
    if (!cards) {
      cards = clips.map((clip, i) => thumbnail(clip, i, true));
      grid.append(...cards);
    }
    cards.forEach((b, i) => b.setAttribute("aria-current", String(i === current)));
    search.value = "";
    filter();
    dialog.showModal();
    sync();
  }

  function init(items) {
    if (!Array.isArray(items) || !items.length) throw new Error("Missing demonstration list");
    clips = items;
    choices = clips.map((clip, i) => thumbnail(clip, i, false));
    strip.append(...choices);
    el(".rp-player").hidden = false;
    new ResizeObserver(centerChoice).observe(strip);
    video.controls = false;
    video.muted = true;
    root.classList.add("rp-ready");
    control("prev").onclick = () => select(current - 1, true);
    control("next").onclick = () => select(current + 1, true);
    control("play").onclick = toggle;
    control("browse").onclick = browse;
    control("close").onclick = () => dialog.close();
    control("retry").onclick = () => select(current, true);
    dialog.addEventListener("close", sync);
    dialog.addEventListener("click", e => { if (e.target === dialog) dialog.close(); });
    search.oninput = filter;
    video.addEventListener("click", toggle);
    video.addEventListener("play", refreshButton);
    video.addEventListener("pause", refreshButton);
    video.addEventListener("ended", () => {
      if (!paused && visible && !dialog.open && !document.hidden) select(current + 1);
    });
    video.addEventListener("error", () => {
      if (!video.error) return;
      if (format === 0 && playable(formats[1])) {
        format = 1;
        loadVideo();
      } else {
        notice.hidden = false;
        refreshButton();
      }
    });
    video.addEventListener("timeupdate", () => {
      if (!Number.isFinite(video.duration) || !video.duration) return;
      seek.value = Math.round(1000 * video.currentTime / video.duration);
      seek.style.setProperty("--fill", seek.value / 10 + "%");
      seek.setAttribute("aria-valuetext", `${video.currentTime.toFixed(1)} of ${video.duration.toFixed(1)} seconds`);
    });
    seek.oninput = () => {
      seek.style.setProperty("--fill", seek.value / 10 + "%");
      if (Number.isFinite(video.duration)) video.currentTime = video.duration * Number(seek.value) / 1000;
    };
    const expand = control("expand");
    expand.hidden = !video.requestFullscreen && !video.webkitEnterFullscreen;
    expand.onclick = async () => {
      if (video.requestFullscreen) {
        try { await video.requestFullscreen(); return; } catch { /* Try native iOS playback. */ }
      }
      video.webkitEnterFullscreen?.();
    };
    root.addEventListener("keydown", event => {
      if (dialog.open || event.target === seek || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        select(current + (event.key === "ArrowRight" ? 1 : -1), true);
        if (strip.contains(event.target)) choices[current].focus({ preventScroll: true });
      }
    });
    let start;
    video.addEventListener("touchstart", e => { start = e.touches.length === 1 ? e.touches[0] : null; }, { passive: true });
    video.addEventListener("touchend", e => {
      if (!start) return;
      const dx = e.changedTouches[0].clientX - start.clientX;
      const dy = e.changedTouches[0].clientY - start.clientY;
      if (Math.abs(dx) > 45 && Math.abs(dx) > 2 * Math.abs(dy)) select(current + (dx < 0 ? 1 : -1), true);
      start = null;
    }, { passive: true });
    document.addEventListener("visibilitychange", sync);
    new IntersectionObserver(entries => {
      visible = entries[0].intersectionRatio >= 0.25;
      sync();
    }, { threshold: [0, 0.25] }).observe(video);
    select(0);
  }

  // If the index is unavailable, the first video still has native controls.
  fetch(url).then(response => {
    if (!response.ok) throw new Error(response.status);
    return response.json();
  }).then(init).catch(error => console.warn("Could not load the demo gallery", error));
})();
