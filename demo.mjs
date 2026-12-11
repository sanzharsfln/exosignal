import { blockedLight, position } from './orbit-math.mjs?v=3';

const byId = id => document.getElementById(id);
const phase = byId('phase');
const radius = byId('radius');
const inclination = byId('inclination');
const plot = byId('sim-plot');
const host = byId('scene');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
let scene, playing = false, time = 0, previous = 0, visible = true;
let frame = 0;
let animatedPhase = Number(phase.value);
let view = 'orbit';
let fallback, curveKey, curve;

function fallbackScene() {
  fallback = document.createElement('canvas');
  host.append(fallback);
  byId('orbit').disabled = true;
  byId('orbit').title = '3D requires WebGL';
  host.setAttribute('aria-label', 'Illustration of the planet as seen by a telescope');
}

function renderFallback(p, tilt, r) {
  const width = host.clientWidth, height = host.clientHeight;
  if (!width || !height) return;
  const dpr = Math.min(devicePixelRatio, 2);
  if (fallback.width !== Math.round(width * dpr) || fallback.height !== Math.round(height * dpr)) {
    fallback.width = Math.round(width * dpr);
    fallback.height = Math.round(height * dpr);
  }
  const ctx = fallback.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, width * .5 * dpr, height * .52 * dpr);
  ctx.clearRect(-width / 2, -height * .52, width, height);
  const size = Math.min(width * .34, height * .34);
  const gradient = ctx.createRadialGradient(-size * .2, -size * .25, 0, 0, 0, 1.35 * size);
  gradient.addColorStop(0, '#ffe2ab');
  gradient.addColorStop(.63, '#ef883d');
  gradient.addColorStop(.745, '#aa431e');
  gradient.addColorStop(.77, '#6d2b1780');
  gradient.addColorStop(1, '#6d2b1700');
  ctx.fillStyle = gradient;
  ctx.fillRect(-2 * size, -2 * size, 4 * size, 4 * size);
  const xyz = position(p, tilt);
  if (xyz.z > 0 || Math.hypot(xyz.x, xyz.y) >= 1 + r) {
    ctx.beginPath();
    ctx.arc(xyz.x * size, -xyz.y * size, r * size, 0, Math.PI * 2);
    ctx.fillStyle = '#22242a';
    ctx.fill();
  }
}

function renderPlot(p, tilt, r, blocked) {
  const width = plot.clientWidth, height = plot.clientHeight;
  if (!width || !height) return;
  const dpr = Math.min(devicePixelRatio, 2);
  if (plot.width !== Math.round(width * dpr) || plot.height !== Math.round(height * dpr)) {
    plot.width = Math.round(width * dpr);
    plot.height = Math.round(height * dpr);
  }
  const ctx = plot.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);
  const x = fraction => 48 + (width - 58) * fraction;
  const y = depth => 9 + (height - 22) * depth / .06;
  ctx.font = '10px monospace';
  for (const depth of [0, .03, .06]) {
    ctx.strokeStyle = '#ffffff23';
    ctx.fillStyle = '#bac7d5';
    ctx.beginPath();
    ctx.moveTo(x(0), y(depth));
    ctx.lineTo(x(1), y(depth));
    ctx.stroke();
    ctx.fillText(`${100 - depth * 100}%`, 0, y(depth) + 4);
  }
  ctx.beginPath();
  const key = tilt + ':' + r;
  if (key !== curveKey) { curveKey = key; curve = Array.from({length: 1001}, (_,i) => blockedLight(i / 1000, tilt, r)); }
  for (let i = 0; i <= 1000; i++) {
    const fraction = i / 1000;
    const traceDepth = curve[i];
    if (i === 0) ctx.moveTo(x(fraction), y(traceDepth));
    else ctx.lineTo(x(fraction), y(traceDepth));
  }
  ctx.strokeStyle = '#5bcbd3';
  ctx.lineWidth = 1.7;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x(p), 0);
  ctx.lineTo(x(p), height);
  ctx.lineWidth = 1;
  ctx.strokeStyle = '#5bcbd366';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x(p), y(blocked), 4, 0, 2 * Math.PI);
  ctx.fillStyle = '#5bcbd3';
  ctx.fill();
}

function draw() {
  const p = Number(phase.value), tilt = Number(inclination.value), r = Number(radius.value);
  const blocked = blockedLight(p, tilt, r);
  const peak = blockedLight(.5, tilt, r);
  byId('flux').value = `${((1 - blocked) * 100).toFixed(2)}%`;
  byId('phase-value').value = `${Math.round(p * 100)}%`;
  byId('radius-value').value = `${r.toFixed(3)} R★`;
  byId('inclination-value').value = `${tilt}°`;
  byId('depth').value = peak ? `Max depth ${(peak * 100).toFixed(2)}%` : 'No transit';
  const status = blocked ? 'Planet in transit' : peak ? 'Outside transit' : 'Planet misses the star';
  byId('scene-status').textContent = status;
  renderPlot(p, tilt, r, blocked);
  if (scene) scene.render({ phase: p, inclination: tilt, radius: r, time });
  else if (fallback) renderFallback(p, tilt, r);
}

function tick(now) {
  frame = 0;
  if (!playing || !visible) return;
  const delta = previous ? Math.min(.05, (now - previous) / 1000) : 0;
  previous = now;
  time += delta;
  animatedPhase = (animatedPhase + delta / 14) % 1;
  phase.value = animatedPhase;
  draw();
  frame = requestAnimationFrame(tick);
}

function setPlaying(active) {
  if (playing === active) return;
  playing = active;
  animatedPhase = Number(phase.value);
  cancelAnimationFrame(frame);
  frame = 0;
  previous = 0;
  byId('play').textContent = active ? 'Ⅱ' : '▶';
  byId('play').setAttribute('aria-label', active ? 'Pause orbit' : 'Play orbit');
  if (playing && visible) frame = requestAnimationFrame(tick);
}

function setView(mode) {
  view = mode;
  byId('observer').setAttribute('aria-pressed', mode === 'observer');
  byId('orbit').setAttribute('aria-pressed', mode === 'orbit');
  scene?.view(mode);
}

phase.addEventListener('input', () => { setPlaying(false); draw(); });
radius.addEventListener('input', draw);
inclination.addEventListener('input', draw);
plot.addEventListener('pointerdown', event => {
  const rect = plot.getBoundingClientRect();
  phase.value = Math.max(0, Math.min(1, (event.clientX - rect.left - 48) / (rect.width - 58)));
  setPlaying(false);
  draw();
});
byId('mid').onclick = () => {
  setPlaying(false);
  phase.value = .5;
  setView('observer');
  draw();
};
byId('reset').onclick = () => {
  setPlaying(false);
  phase.value = .425;
  inclination.value = 90;
  radius.value = .16;
  time = 0;
  setView('orbit');
  draw();
};
byId('play').onclick = () => setPlaying(!playing);
byId('observer').onclick = () => setView('observer');
byId('orbit').onclick = () => setView('orbit');
new ResizeObserver(draw).observe(plot);
new ResizeObserver(draw).observe(host);
new IntersectionObserver(([entry]) => {
  const wasVisible = visible;
  visible = entry.isIntersecting;
  if (visible && !wasVisible && playing && !frame) {
    previous = 0;
    frame = requestAnimationFrame(tick);
  }
}).observe(byId('experiment'));

try {
  const { createScene } = await import('./scene.mjs?v=5');
  scene = createScene(host);
  scene.view(view);
  setView(view);
} catch {
  fallbackScene();
  setView('observer');
}
draw();
if (!reduceMotion && !playing && Number(phase.value) === .425) setPlaying(true);


// A full-hero sky stays visible in every camera direction and at every zoom.
const sky = byId('starfield'), skyHost = byId('experiment');
let seed = 725;
const random = () => (seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
const stars = Array.from({length: 420}, () => ({x:random(), y:random(), r:.35+random()*.9, a:.15+random()*.55}));
function drawSky() {
 const w=skyHost.clientWidth,h=skyHost.clientHeight,dpr=Math.min(devicePixelRatio,2);
 sky.width=w*dpr; sky.height=h*dpr;
 const ctx=sky.getContext('2d'); ctx.scale(dpr,dpr);
 for(const s of stars){ctx.beginPath();ctx.fillStyle='rgba(215,235,250,'+s.a+')';ctx.arc(s.x*w,s.y*h,s.r,0,Math.PI*2);ctx.fill();}
}
new ResizeObserver(drawSky).observe(skyHost);
drawSky();
