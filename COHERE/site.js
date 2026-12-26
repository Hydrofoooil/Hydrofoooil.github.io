const find = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

const watch = find('.watch');
const player = find('.film');
const film = find('.film video');
const back = find('.film button');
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

// Preload for a mouse, including one connected after the page opens.
const photo = new Image(2170, 581);
photo.className = 'fleet-photo';
photo.alt = 'The five dual-arm robot stations in the COHERE lab.';
photo.fetchPriority = 'low';
photo.onload = () => fleet.append(photo);
function loadPhoto() {
  if (!photo.src) photo.src = 'assets/real-robots.png';
}
if (matchMedia('(any-hover: hover)').matches) loadPhoto();
fleet.onpointerenter = event => {
  if (event.pointerType === 'mouse') loadPhoto();
};
fleet.onfocus = () => {
  if (fleet.matches(':focus-visible')) loadPhoto();
};

// Title, handoff (0 for execution only) and duration in seconds.
const tasks = {
  // For this recovery the bar marks the two roles performed by the Executor.
  bridge: ['Da Vinci bridge', 6.733333, 132.8],
  bow: ['Bow tying', 13.875, 127.1],
  pins: ['Pushpin art', 8.0, 172.2],
  knot: ['Knot tying', 11.625, 101.925],
  tube: ['Liquid dosing', 34.225, 140.625],
  pencil: ['Pencil case', 44.075, 132.475],

  // The expanded gallery follows this order after Highlights.
  puzzle: ['Number puzzle', 24.6, 206.8],
  rollers: ['Basket on rollers', 73.025, 263.45],
  tray: ['Blocks on a tray', 58.95, 111.25],
  domino: ['Mahjong double spiral', 7.025, 147.575],
  mugs: ['Mug hanging', 41.65, 110.4],
  rose: ['Rose in a vase', 32.025, 72.3],
  sweep: ['Sweeping tiles', 39.025, 99.925],
  ramp: ['Cardboard ramp', 21.7, 68.6],
  snowflake: ['Mahjong snowflake', 11.225, 119.85],
  basket: ['Bimanual transfer', 18.0, 36.425],
  wipe: ['Wiping a spill', 45.375, 78.725],
};
const descriptions = {
  bridge: "Robot 2’s Executor handles both roles here. It sorts the scattered rods, then rebuilds an arch that stands on its own.",
  bow: "The robot ties a bow.",
  pins: "The robot places pushpins one by one to spell “Hello World” on two foam pads.",
  knot: "The robot ties a knot.",
  tube: "The robot scoops up water, pours some back to reach the 30 mL mark and recaps the tube.",
  pencil: "The robot unzips the case, inserts a marker and switches hands to zip it shut.",
  puzzle: "The robot fits the numbers 1–20 and five math symbols into matching cutouts in the board.",
  rollers: "The basket rolls on three cans. The robot moves each can from back to front as it rolls free.",
  tray: "One gripper lifts the tray and holds it in midair. The other stacks four blocks on it.",
  ramp: "One gripper tilts the cardboard. The other releases a red ball so it rolls into the blue bowl.",
  mugs: "The robot hooks four mugs onto separate pegs, including two at the back of the rack.",
  rose: "The robot guides a long rose stem into a narrow vase without tipping it over.",
  sweep: "The robot sweeps mahjong tiles into a dustpan, then tips them into the bowl.",
  domino: "The robot sets up 55 mahjong tiles in a double spiral. When it nudges the first tile, the rest stay upright.",
  snowflake: "Three pushes at the center topple 28 of 48 tiles. In a follow-up episode, the robot knocks down the rest.",
  basket: "Each gripper takes a handle. The arms carry the basket while keeping the mug upright.",
  wipe: "The robot wipes up the water in front of the blue bowl, then sets the cloth aside."
};
const highlights = ['bridge', 'bow', 'pins', 'knot', 'tube', 'pencil'];

const moreDemos = find('#more-demos');
const demo = find('#demo').content.firstElementChild;
function addDemo(gallery, task) {
  const [title, handoff, duration] = tasks[task];
  const label = title + (task === 'knot' || task === 'bridge' ? ', episode excerpts' : ', variable speed');
  const path = 'assets/videos/' + task + '-paced';
  const figure = demo.cloneNode(true);
  figure.id = 'demo-' + task;
  const video = figure.querySelector('video');
  const toggle = figure.querySelector('.play');
  const track = figure.querySelector('.track');
  const seek = track.querySelector('input');
  const stages = track.querySelectorAll('span');
  figure.querySelector('strong').textContent = title;
  const description = figure.querySelector('p');
  description.id = task + '-description';
  description.textContent = descriptions[task];
  video.setAttribute('aria-describedby', description.id);

  const version = '?v=5-' + duration;
  video.poster = path + '.jpg' + version;
  video.src = path + '.mp4' + version;
  video.setAttribute('aria-label', label);
  const split = handoff / duration;
  track.style.setProperty('--handoff', split);
  track.classList.toggle('short-reset', split < .1);
  seek.max = duration;
  seek.setAttribute('aria-label', 'Seek in ' + label + ' (seconds)');
  showTime(0);

  function showPlayback() {
    toggle.classList.toggle('playing', !video.paused);
    toggle.setAttribute('aria-label', (video.paused ? 'Play ' : 'Pause ') + title);
  }
  showPlayback();
  video.onplay = video.onpause = showPlayback;
  toggle.onclick = video.onclick = () => {
    if (video.paused) {
      film.pause();
      requested.add(video);
      playIfRequested(video);
    } else {
      requested.delete(video);
      video.pause();
    }
  };

  function showTime(time) {
    seek.value = time;
    track.style.setProperty('--time', 100 * time / duration + '%');
    const active = stages[time < handoff ? 0 : 1];
    if (!active.hasAttribute('aria-current')) {
      track.querySelector('[aria-current]').removeAttribute('aria-current');
      active.setAttribute('aria-current', 'step');
    }
  }
  seek.oninput = () => {
    if (!video.readyState) video.preload = 'auto';
    video.currentTime = seek.valueAsNumber;
    showTime(seek.valueAsNumber);
    playIfRequested(video);
  };
  // Only advance the playhead when the browser presents a new frame.
  if (video.requestVideoFrameCallback) {
    video.requestVideoFrameCallback(function frame() {
      showTime(video.currentTime);
      video.requestVideoFrameCallback(frame);
    });
  } else video.ontimeupdate = () => showTime(video.currentTime);
  gallery.append(figure);
  videos.push(video);
  if (!reducedMotion) requested.add(video);
  observer.observe(video);
}

// Keep manual choices separate from temporary pauses outside the viewport.
const videos = [];
const timeline = find('.timeline');
const requested = new Set();
const visible = new Set();
function canPlay(target) {
  if (document.hidden || !film.paused) return false;
  if (viewer.open) return target === fleet && viewer.contains(teaser);
  return visible.has(target) && (moreDemos.open || !moreDemos.contains(target));
}

function playIfRequested(video) {
  if (video.paused && requested.has(video) && canPlay(video)) video.play().catch(() => {});
}

function distanceToCenter(video) {
  const { left, top, width, height } = video.getBoundingClientRect();
  return Math.hypot(left + width / 2 - innerWidth / 2, top + height / 2 - innerHeight / 2);
}

let batchTimer;
function updatePlayback() {
  if (viewer.open) film.pause();
  timeline.classList.toggle('playing', canPlay(timeline));
  if (!teaser.hidden && canPlay(fleet)) {
    if (teaser.paused) teaser.play().catch(error => {
      if (error.name !== 'AbortError') showIllustration();
    });
  } else teaser.pause();
  // Rebuild the queue on viewport changes without interrupting active videos.
  clearTimeout(batchTimer);
  const pending = [];
  for (const video of videos) {
    if (!canPlay(video) || !requested.has(video)) video.pause();
    else if (video.paused) pending.push(video);
  }
  pending.sort((a, b) => distanceToCenter(a) - distanceToCenter(b));
  function startBatch() {
    pending.splice(0, 3).forEach(playIfRequested);
    if (pending.length) batchTimer = setTimeout(startBatch, 200);
  }
  startBatch();
}
const observer = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (entry.isIntersecting) visible.add(entry.target);
    else {
      if (entry.target === film && visible.has(film)) film.pause();
      visible.delete(entry.target);
    }
  }
  updatePlayback();
});
observer.observe(fleet);
observer.observe(timeline);
observer.observe(film);
document.addEventListener('visibilitychange', updatePlayback);

watch.onclick = event => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  fleet.hidden = watch.hidden = true;
  player.hidden = false;
  if (!film.src) film.src = watch.href;
  film.play().catch(() => {});
  film.focus({ preventScroll: true });
  const { top, bottom } = player.getBoundingClientRect();
  if (top < 0 || bottom > innerHeight) {
    player.scrollIntoView({ block: 'center', behavior: reducedMotion ? 'instant' : 'smooth' });
  }
};
back.onclick = () => {
  film.pause();
  player.hidden = true;
  fleet.hidden = watch.hidden = false;
  watch.focus();
};
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !player.hidden && !viewer.open && !document.fullscreenElement) back.click();
});
film.onplay = film.onpause = updatePlayback;

const featured = find('#highlights');
const remaining = find('#more-demos .gallery');
const taskNames = Object.keys(tasks);
for (const task of highlights) addDemo(featured, task);
function updateGallery() {
  find('#more-demos summary span').textContent = moreDemos.open
    ? 'Show highlights only' : 'Show all ' + taskNames.length + ' demos';
  if (moreDemos.open && !remaining.childElementCount) {
    for (const task of taskNames) {
      if (!highlights.includes(task)) addDemo(remaining, task);
    }
  }
  updatePlayback();
}
moreDemos.ontoggle = updateGallery;
updateGallery();

// Open the lazy gallery when a link points directly to one of its demos.
function revealDemo() {
  const task = location.hash.match(/^#demo-(.+)$/)?.[1];
  if (!taskNames.includes(task)) return;
  if (!highlights.includes(task)) {
    moreDemos.open = true;
    updateGallery();
  }
  document.getElementById('demo-' + task).scrollIntoView({ block: 'center' });
}
window.addEventListener('hashchange', revealDemo);
revealDemo();

// The native dialog handles Escape, focus containment, and focus restoration.
viewer.onclose = () => {
  if (viewer.contains(teaser)) fleet.append(teaser);
  updatePlayback();
};
viewer.onclick = event => {
  if (event.target === viewer) viewer.close();
};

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
