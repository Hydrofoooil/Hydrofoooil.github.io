const find = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

const movie = find('#movie');
const overview = find('#movie video');
const viewer = find('#image-viewer');
const pane = find('#image-viewer > div');
const image = find('#image-viewer img');
const zoom = find('#zoom-button');

// The static illustration stays underneath the same video in both views.
const fleet = find('.fleet .expand');
const teaser = find('#teaser');
const firstFrame = find('.fleet source');
const poster = find('.fleet img');
function showIllustration() {
  teaser.hidden = true;
  firstFrame.remove();
  if (viewer.contains(teaser)) image.src = poster.src;
}
poster.onerror = () => firstFrame.remove();
if (poster.complete && !poster.naturalWidth) firstFrame.remove();
teaser.onplaying = () => teaser.classList.add('ready');
teaser.onerror = showIllustration;
if (reducedMotion || !teaser.canPlayType('video/mp4') || teaser.error) showIllustration();

const tasks = {
  basket: 'Basket transfer',
  rose: 'Rose in a vase',
  domino: 'Mahjong dominoes',
  mugs: 'Mug hanging',
  tray: 'Blocks on a tray',
  sweep: 'Sweeping tiles',
  wipe: 'Wiping a spill',
  puzzle: 'Number puzzle',
  ramp: 'Cardboard ramp',
  tower: 'Mahjong tower',
  cantilever: 'Tile cantilever',
  rollers: 'Basket on rollers',
};
const gallery = find('.gallery');
const pairTemplate = find('#demo-pair').content.firstElementChild;
for (const [task, title] of Object.entries(tasks)) {
  const pair = pairTemplate.cloneNode(true);
  pair.querySelector('strong').textContent = title;
  pair.querySelectorAll('video').forEach((video, i) => {
    const path = 'assets/videos/' + task + (i ? '-execute' : '-setup');
    video.poster = path + '.jpg';
    video.src = path + '.mp4';
    video.setAttribute('aria-label', title + (i ? ' — Executor' : ' — Resetter'));
  });
  gallery.append(pair);
}

// Keep manual choices separate from temporary pauses outside the viewport.
const videos = all('.pair video');
const timeline = find('.timeline');
const requested = new Set(reducedMotion ? [] : videos);
const visible = new Set();
function canPlay(target) {
  if (document.hidden || movie.open) return false;
  if (viewer.open) return target === fleet && viewer.contains(teaser);
  return visible.has(target);
}

function updatePlayback() {
  timeline.classList.toggle('playing', canPlay(timeline));
  if (!teaser.hidden && canPlay(fleet)) {
    if (teaser.paused) teaser.play().catch(error => {
      if (error.name !== 'AbortError') showIllustration();
    });
  } else teaser.pause();
  for (const video of videos) {
    if (canPlay(video) && requested.has(video)) {
      if (video.paused) video.play().catch(() => {});
    } else video.pause();
  }
}
for (const video of videos) {
  video.onplay = video.onpause = () => {
    if (!canPlay(video)) return;
    if (video.paused) requested.delete(video);
    else requested.add(video);
  };
}
const observer = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (entry.isIntersecting) visible.add(entry.target);
    else visible.delete(entry.target);
  }
  updatePlayback();
});
observer.observe(fleet);
observer.observe(timeline);
videos.forEach(video => observer.observe(video));
document.addEventListener('visibilitychange', updatePlayback);

// Native dialogs handle Escape, focus containment, and focus restoration.
viewer.onclose = () => {
  if (viewer.contains(teaser)) fleet.append(teaser);
};
for (const dialog of [movie, viewer]) {
  dialog.onclick = event => {
    if (event.target === dialog) dialog.close();
  };
  dialog.addEventListener('close', updatePlayback);
}
find('.watch').onclick = () => {
  movie.showModal();
  updatePlayback();
  overview.play().catch(() => {
    if (overview.error) find('#movie p').hidden = false;
  });
};
movie.onclose = () => overview.pause();

function setZoom(enlarged) {
  pane.classList.toggle('zoomed', enlarged);
  zoom.setAttribute('aria-pressed', enlarged);
  zoom.setAttribute('aria-label', enlarged ? 'Zoom out' : 'Zoom in');
  pane.scrollLeft = (pane.scrollWidth - pane.clientWidth) / 2;
  pane.scrollTop = (pane.scrollHeight - pane.clientHeight) / 2;
}
zoom.onclick = image.onclick = () => setZoom(!pane.classList.contains('zoomed'));
for (const link of all('.expand')) {
  link.setAttribute('aria-haspopup', 'dialog');
  link.onclick = event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const figure = link.querySelector('img');
    image.src = figure.currentSrc || figure.src;
    image.alt = figure.alt;
    if (link === fleet && !teaser.hidden) image.parentElement.append(teaser);
    viewer.showModal();
    setZoom(false);
    updatePlayback();
  };
}

let copyTimer;
find('#copy').onclick = async () => {
  const code = find('code');
  const label = find('#copy span');
  let copied = false;
  try {
    await navigator.clipboard.writeText(code.textContent);
    copied = true;
  } catch {
    // Local files and non-secure origins may lack clipboard access.
    const selection = window.getSelection();
    selection.selectAllChildren(code);
    try { copied = document.execCommand('copy'); } catch { /* Leave the text selected. */ }
    if (copied) selection.removeAllRanges();
  }
  label.textContent = copied ? 'Copied' : 'Text selected';
  clearTimeout(copyTimer);
  copyTimer = setTimeout(() => label.textContent = 'Copy BibTeX', 2400);
};
