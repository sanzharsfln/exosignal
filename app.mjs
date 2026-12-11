import uPlot from './vendor/uPlot.esm.js';
import { parseLightCurve } from './engine.mjs';

const byId = id => document.getElementById(id);
const chartHost = byId('chart');
const indices = Array.from({ length: 3197 }, (_, index) => index);
const runLabel = byId('analyze').textContent.trim();
let chart, selected, worker, request = 0;

function chartSize() {
  const width = chartHost.clientWidth || 300;
  return { width, height: width < 500 ? 256 : 310 };
}

function drawChart(star) {
  const time = star.time || indices;
  const timeLabel = 'Time';
  const fluxLabel = 'Flux';
  if (chart) {
    chart.destroy();
  }
  const axis = {
    stroke: '#bac7d5',
    font: '10px monospace',
    grid: { stroke: '#ffffff17' },
    ticks: { stroke: '#ffffff24' },
  };
  chart = new uPlot({
    ...chartSize(),
    legend: { show: false },
    scales: { x: { time: false } },
    axes: [{ ...axis, label: timeLabel, labelSize: 20 }, { ...axis, size: 60, label: fluxLabel, labelSize: 20 }],
    series: [{ label: 'Time' }, { label: 'Flux', stroke: '#5bcbd3', width: 1 }],
    cursor: { drag: { x: false, y: false, setScale: false } },
    hooks: {
      setScale: [() => requestAnimationFrame(updateZoomButtons)],
      setCursor: [plot => {
        const index = plot.cursor.idx;
        byId('point').value = index == null || plot.cursor.left < 0
          ? 'Hover to inspect · Zoom in, then drag to explore'
          : `Time ${Number(plot.data[0][index]).toPrecision(5)} · Flux ${Number(plot.data[1][index]).toPrecision(5)}`;
      }],
    },
  }, [time, star.flux], chartHost);
  enablePan();
  requestAnimationFrame(updateZoomButtons);
}

function select(star, button) {
  selected = star;
  request++;
  byId('result').hidden = true;
  byId('error').textContent = '';
  byId('star-name').textContent = star.name;
  byId('point').value = 'Hover to inspect · Zoom in, then drag to explore';
  byId('download').disabled = false;
  byId('download').textContent = star.label === undefined ? 'Download light curve ↓' : 'Download sample CSV ↓';
  byId('analyze').disabled = false;
  byId('analyze').textContent = runLabel;
  for (const sample of document.querySelectorAll('.sample')) {
    sample.setAttribute('aria-pressed', sample === button);
  }
  drawChart(star);
}

function finish(error, score) {
  byId('analyze').disabled = false;
  byId('analyze').textContent = runLabel;
  if (error) {
    byId('error').textContent = error;
    return;
  }
  byId('result').hidden = false;
  byId('prediction').textContent = score > .5 ? 'Likely has an Exoplanet' : 'Unlikely to have an Exoplanet';
  byId('score').value = `${score.toFixed(3)} / 1`;
}

byId('analyze').onclick = () => {
  byId('result').hidden = true;
  byId('error').textContent = '';
  byId('analyze').disabled = true;
  byId('analyze').textContent = 'Analyzing…';
  try {
    if (!worker) {
      worker = new Worker('./worker.mjs', { type: 'module' });
      worker.onmessage = ({ data }) => {
        if (request === data.id) finish(data.error, data.score);
      };
      worker.onerror = () => {
        worker.terminate();
        worker = null;
        finish('Could not start the model. Try running it again.');
      };
    }
    worker.postMessage({ id: ++request, flux: selected.flux });
  } catch {
    finish('Could not start the model.');
  }
};

byId('csv').onchange = async event => {
  const file = event.target.files[0];
  if (!file) return;
  try {
    if (file.size > 2 * 1024 * 1024) throw Error('Choose a CSV no larger than 2 MB.');
    select({ name: file.name, ...parseLightCurve(await file.text()) });
  } catch (error) {
    request++;
    byId('result').hidden = true;
    byId('analyze').disabled = !selected;
    byId('analyze').textContent = runLabel;
    byId('error').textContent = error.message;
  } finally {
    event.target.value = '';
  }
};
byId('download').onclick = () => {
  const content = selected.time ? 'time,flux\n' + selected.flux.map((v, i) => `${selected.time[i]},${v}`).join('\n') : selected.flux.join(',');
  const blob = new Blob([content + '\n'], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'light-curve.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
byId('reset-chart').onclick = () => {
  if (!chart || !selected) return;
  const time = selected.time || indices;
  chart.setScale('x', { min: time[0], max: time[time.length - 1] });
  chart.setScale('y', { min: null, max: null });
  chart.setSelect({ left: 0, top: 0, width: 0, height: 0 }, false);
  updateZoomButtons();
};
new ResizeObserver(() => chart?.setSize(chartSize())).observe(chartHost);

async function getJSON(path) {
  const response = await fetch(path);
  if (!response.ok) throw Error('Could not load ' + path);
  return response.json();
}

try {
  const stars = await getJSON('./samples.json');
  byId('samples').replaceChildren();
  for (const [label, heading] of [[1, 'Exoplanet'], [0, 'Non-exoplanet']]) {
    const group = document.createElement('div');
    group.className = 'sample-group';
    const title = document.createElement('p');
    title.textContent = heading;
    const buttons = document.createElement('div');
    buttons.className = 'sample-list';
    group.append(title, buttons);
    byId('samples').append(group);
    for (const star of stars.filter(sample => sample.label === label)) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'sample';
      button.textContent = String(star.id + 1).padStart(3, '0');
      button.setAttribute('aria-label', `${star.name}, ${heading}`);
      button.setAttribute('aria-pressed', false);
      button.onclick = () => select(star, button);
      buttons.append(button);
      if (!selected && star.id === 3) select(star, button);
    }
  }
  if (!selected && stars.length) select(stars[0], byId('samples').querySelector('.sample'));
} catch {
  byId('samples').textContent = 'Sample stars unavailable.';
}

try {
  const { tp, tn, fp, fn, samples } = await getJSON('./evaluation.json');
  byId('accuracy').textContent = `${((tp + tn) / samples * 100).toFixed(1)}%`;
  byId('evaluation').textContent = `Across ${samples} examples used to test the model, it detected ${tp} of ${tp + fn} labeled exoplanets with ${fp} false positives. It left ${tn} negatives unflagged and missed ${fn} labeled exoplanets.`;
} catch {
  byId('evaluation').textContent = 'Evaluation data unavailable.';
}


function fullRange() { const x = selected.time || indices; return [x[0], x[x.length - 1]]; }
function setWindow(min, max) {
 const [lo, hi] = fullRange(), span = Math.min(max - min, hi - lo);
 min = Math.max(lo, Math.min(min, hi - span));
 chart.setScale('x', { min, max: min + span });
 updateZoomButtons();
}
function updateZoomButtons() {
 if (!chart || !selected) return;
 const [lo, hi] = fullRange(), span = chart.scales.x.max - chart.scales.x.min;
 byId('zoom-out').disabled = span >= (hi - lo) * .999;
 byId('zoom-in').disabled = span <= (hi - lo) / 100;
 chart.over.style.cursor = span < (hi - lo) * .999 ? 'grab' : 'crosshair';
}
function zoom(factor) {
 if (!chart || !selected) return;
 const { min, max } = chart.scales.x, [lo, hi] = fullRange();
 const span = Math.max((hi - lo) / 100, (max - min) * factor), center = (min + max) / 2;
 setWindow(center - span / 2, center + span / 2);
}
byId('zoom-in').onclick = () => zoom(.5);
byId('zoom-out').onclick = () => zoom(2);
function enablePan() {
 let drag;
 const over = chart.over;
 over.style.touchAction = 'pan-y';
 over.addEventListener('pointerdown', e => {
  if (e.button !== 0) return;
  const { min, max } = chart.scales.x;
  drag = { x:e.clientX, min, max, width:over.clientWidth };
  over.setPointerCapture(e.pointerId);
  over.style.cursor = 'grabbing';
 });
 over.addEventListener('pointermove', e => {
  if (!drag) return;
  const offset = (e.clientX - drag.x) / drag.width * (drag.max - drag.min);
  setWindow(drag.min - offset, drag.max - offset);
 });
 const stop = () => { drag = null; updateZoomButtons(); };
 over.addEventListener('pointerup', stop);
 over.addEventListener('pointercancel', stop);
}
