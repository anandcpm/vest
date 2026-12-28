const $ = (id) => document.getElementById(id),
  defaults = { cost: 140, qty: 100, current: 158.62, target: 170, stop: 150 };
const money = (n) =>
  Number.isFinite(n)
    ? new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(n)
    : '—';
const sign = (n) => (Number.isFinite(n) ? (n > 0 ? '+' : '') + money(n) : '—');
let scenario = 'both';
const color = {
  ink: '#23404a',
  muted: '#60727d',
  green: '#137b5b',
  red: '#ba4b49',
  grid: '#dde5e6',
  blue: '#426b9b',
};

function readPosition() {
  let v = {};
  for (const k of Object.keys(defaults)) v[k] = $(k).value.trim() === '' ? NaN : Number($(k).value);
  return v;
}

function hasValidInputs(v) {
  return (
    Object.values(v).every((n) => Number.isFinite(n) && n > 0 && n < 1e10) &&
    Number.isInteger(v.qty)
  );
}

function hasValidExitPrices(v) {
  return hasValidInputs(v) && v.target > v.current && v.stop < v.current;
}

function displayProfitLoss(id, value) {
  let el = $(id);
  el.textContent = sign(value);
  el.classList.toggle('positive', value >= 0);
  el.classList.toggle('negative', value < 0);
}

function prepareChart(id, values) {
  const canvas = $(id),
    w = canvas.clientWidth,
    h = canvas.clientHeight,
    dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  // Leave space above and below the plotted prices, even for a nearly flat series.
  const min = Math.min(...values),
    max = Math.max(...values),
    range = Math.max(max - min, Math.abs(max) * 0.015, 0.01),
    lo = min - range * 0.12,
    hi = max + range * 0.12;
  const l = 15,
    r = w - 105,
    t = 18,
    b = h - 24;
  let y = (p) => b - ((p - lo) / (hi - lo)) * (b - t);
  let x = (f) => l + (r - l) * f;
  ctx.font = '12px system-ui';
  ctx.textBaseline = 'middle';
  return { ctx, w, h, l, r, t, b, x, y };
}

function drawPath(g, points, stroke, dash = [], width = 2.5) {
  const { ctx, x, y } = g;
  ctx.beginPath();
  ctx.setLineDash(dash);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  points.forEach(([f, p], i) => (i ? ctx.lineTo(x(f), y(p)) : ctx.moveTo(x(f), y(p))));
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawPriceLine(g, p, label, stroke, dash = [5, 5]) {
  drawPath(
    g,
    [
      [0, p],
      [1, p],
    ],
    stroke,
    dash,
    1.2,
  );
  const { ctx, y, r } = g;
  ctx.fillStyle = stroke;
  ctx.font = '600 11px system-ui';
  ctx.fillText(label, r + 8, y(p) - 8);
  ctx.font = '600 12px system-ui';
  ctx.fillText(money(p), r + 8, y(p) + 7);
}

function drawPoint(g, f, p, c) {
  const { ctx, x, y } = g;
  ctx.beginPath();
  ctx.arc(x(f), y(p), 4, 0, Math.PI * 2);
  ctx.fillStyle = c;
  ctx.fill();
}

function clearChart(id, message) {
  const g = prepareChart(id, [0, 1]);
  g.ctx.fillStyle = color.muted;
  g.ctx.textAlign = 'center';
  g.ctx.fillText(message, g.w / 2, g.h / 2);
}

function drawExitChart(v) {
  if (!hasValidExitPrices(v)) {
    clearChart('mainChart', 'Enter a valid OCO scenario');
    return;
  }
  const { cost, current, target, stop } = v;
  let g = prepareChart('mainChart', [cost, current, target, stop]);
  const { ctx, x, y, r, l, t, b } = g;
  ctx.fillStyle = '#eaf6ef';
  ctx.fillRect(l, t, r - l, y(target) - t);
  ctx.fillStyle = '#fff0ef';
  ctx.fillRect(l, y(stop), r - l, b - y(stop));
  drawPriceLine(g, target, 'Limit sell', color.green);
  drawPriceLine(g, stop, 'Stop loss', color.red);
  drawPriceLine(g, current, 'Current', color.ink, [3, 4]);
  if (
    Math.abs(y(cost) - y(current)) > 30 &&
    Math.abs(y(cost) - y(stop)) > 30 &&
    Math.abs(y(cost) - y(target)) > 30
  )
    drawPriceLine(g, cost, 'Purchase', '#86979e', [2, 4]);
  // Fractions along the x-axis describe an illustrative path from cost to current price.
  let delta = current - cost;
  drawPath(
    g,
    [
      [0, cost],
      [0.09, cost + delta * 0.25],
      [0.17, cost + delta * 0.17],
      [0.25, cost + delta * 0.65],
      [0.32, cost + delta * 0.5],
      [0.42, cost + delta * 0.87],
      [0.51, current],
    ],
    color.ink,
  );
  if (scenario === 'both' || scenario === 'up') {
    let d = target - current;
    drawPath(
      g,
      [
        [0.51, current],
        [0.65, current + d * 0.4],
        [0.73, current + d * 0.22],
        [0.84, current + d * 0.75],
        [0.97, target],
      ],
      color.green,
      [6, 5],
    );
    drawPoint(g, 0.97, target, color.green);
  }
  if (scenario === 'both' || scenario === 'down') {
    let d = current - stop;
    drawPath(
      g,
      [
        [0.51, current],
        [0.64, current - d * 0.48],
        [0.73, current - d * 0.25],
        [0.85, current - d * 0.74],
        [0.97, stop],
      ],
      color.red,
      [6, 5],
    );
    drawPoint(g, 0.97, stop, color.red);
  }
  if (scenario === 'hold') {
    const d = Math.min(target - current, current - stop) * 0.5;
    drawPath(
      g,
      [
        [0.51, current],
        [0.64, current + d],
        [0.75, current - d],
        [0.87, current + d * 0.4],
        [0.97, current],
      ],
      color.blue,
      [6, 5],
    );
    drawPoint(g, 0.97, current, color.blue);
  }
  drawPoint(g, 0.51, current, color.ink);
  ctx.fillStyle = color.muted;
  ctx.font = '11px system-ui';
  ctx.fillText('Price history', l, b + 13);
  ctx.fillText('Possible future', x(0.65), b + 13);
}

function drawStrategyCharts(v) {
  if (!hasValidExitPrices(v)) {
    clearChart('fixedChart', 'Set valid OCO prices');
    clearChart('trailChart', 'Set a valid current price');
    $('fixedInfo').textContent = 'Set valid prices above.';
    $('trailInfo').textContent = 'Set valid prices above.';
    return;
  }
  let g = prepareChart('fixedChart', [v.stop, v.current, v.target]);
  drawPriceLine(g, v.target, 'Target', color.green);
  drawPriceLine(g, v.stop, 'Stop', color.red);
  let d = v.target - v.current;
  drawPath(
    g,
    [
      [0, v.current],
      [0.22, v.current + d * 0.5],
      [0.38, v.current + d * 0.3],
      [0.58, v.current + d * 0.75],
      [0.75, v.current + d * 0.58],
      [1, v.target],
    ],
    color.ink,
  );
  drawPoint(g, 1, v.target, color.green);
  $('fixedInfo').textContent =
    'Target stays at ' + money(v.target) + '. Stop stays at ' + money(v.stop) + '.';
  const mode = $('trailMode').value,
    raw = Number($('trailValue').value);
  if (
    !Number.isFinite(raw) ||
    raw <= 0 ||
    (mode === 'pct' && raw >= 100) ||
    (mode === 'dollar' && raw >= v.current)
  ) {
    clearChart('trailChart', 'Enter a valid trail distance');
    $('trailInfo').textContent = 'Enter a positive trail smaller than the price (or 100%).';
    return;
  }
  const stopAt = (p) => (mode === 'pct' ? p * (1 - raw / 100) : p - raw);
  let peak = v.current * 1.16,
    initial = stopAt(v.current),
    high = stopAt(peak),
    end = high;
  let pricePath = [
    [0, v.current],
    [0.18, v.current * 1.055],
    [0.3, v.current * 1.07],
    [0.48, v.current * 1.1],
    [0.64, peak],
    [0.8, (peak + end) / 2],
    [1, end],
  ];
  const all = pricePath.map((p) => p[1]);
  // The trailing stop follows the running high, so a pullback cannot lower it.
  let max = -Infinity,
    trail = pricePath.map(([f, p]) => {
      max = Math.max(max, p);
      return [f, stopAt(max)];
    });
  g = prepareChart('trailChart', [...all, ...trail.map((p) => p[1])]);
  drawPath(g, pricePath, color.ink);
  drawPath(g, trail, color.red, [5, 4]);
  drawPoint(g, 1, high, color.red);
  g.ctx.fillStyle = color.red;
  g.ctx.font = '600 11px system-ui';
  g.ctx.fillText('Stop trigger', g.r + 8, g.y(high) - 8);
  g.ctx.fillText(money(high), g.r + 8, g.y(high) + 7);
  $('trailInfo').textContent =
    'Initial stop ' +
    money(initial) +
    '; if price rises to ' +
    money(peak) +
    ', stop rises to ' +
    money(high) +
    '. A decline to that level triggers a market order.';
}

function render() {
  const v = readPosition(),
    inputsValid = hasValidInputs(v),
    exitPricesValid = hasValidExitPrices(v),
    { cost, qty, current, target, stop } = v;
  const warning = $('warning');
  warning.hidden = exitPricesValid;
  warning.textContent = inputsValid
    ? 'For a conventional sell OCO, the target must be above the current price and the stop must be below it.'
    : 'Enter positive prices and a positive whole number of shares.';
  $('basis').textContent = inputsValid ? money(cost * qty) : '—';
  $('market').textContent = inputsValid ? money(current * qty) : '—';
  displayProfitLoss('unrealized', inputsValid ? (current - cost) * qty : NaN);
  displayProfitLoss('targetProfit', exitPricesValid ? (target - cost) * qty : NaN);
  displayProfitLoss('stopProfit', exitPricesValid ? (stop - cost) * qty : NaN);
  $('targetReturn').textContent = exitPricesValid
    ? (((target - cost) / cost) * 100).toFixed(2) + '% total return'
    : '—';
  $('stopReturn').textContent = exitPricesValid
    ? (((stop - cost) / cost) * 100).toFixed(2) + '% total return'
    : '—';
  $('targetChange').textContent = exitPricesValid
    ? sign((target - current) * qty) + ' change from today’s value'
    : '—';
  $('stopChange').textContent = exitPricesValid
    ? sign((stop - current) * qty) + ' change from today’s value'
    : '—';
  $('aq').textContent = $('bq').textContent = exitPricesValid ? qty.toLocaleString() : '—';
  $('ap').textContent = exitPricesValid ? money(target) : '—';
  $('bp').textContent = exitPricesValid ? money(stop) : '—';
  let s = {
    both:
      'If the price climbs to ' +
      money(target) +
      ', the limit order may fill. If it falls to ' +
      money(stop) +
      ', a market sell is triggered.',
    up:
      'The price reaches ' +
      money(target) +
      '. A limit sell can execute at that price or better; the other order is then submitted for cancellation.',
    down:
      'The price touches ' +
      money(stop) +
      '. A market sell is triggered, but its actual execution price may differ.',
    hold: 'The price stays between your thresholds. Neither exit triggers in this example.',
  };
  $('scenarioText').textContent = exitPricesValid
    ? s[scenario]
    : 'Adjust the inputs to explore a valid OCO plan.';
  drawExitChart(v);
  drawStrategyCharts(v);
}
Object.keys(defaults).forEach((k) => $(k).addEventListener('input', render));
$('reset').onclick = () => {
  Object.entries(defaults).forEach(([k, val]) => ($(k).value = val));
  scenario = 'both';
  document.querySelectorAll('[data-scenario]').forEach((b) => {
    let active = b.dataset.scenario === 'both';
    b.classList.toggle('active', active);
    b.setAttribute('aria-pressed', active);
  });
  $('trailMode').value = 'pct';
  $('trailValue').value = 5;
  $('tif').value = 'GTC';
  $('btif').textContent = 'GTC';
  render();
};
document.querySelectorAll('[data-scenario]').forEach(
  (b) =>
    (b.onclick = () => {
      scenario = b.dataset.scenario;
      document.querySelectorAll('[data-scenario]').forEach((c) => {
        c.classList.toggle('active', c === b);
        c.setAttribute('aria-pressed', c === b);
      });
      render();
    }),
);
$('tif').onchange = () => {
  $('btif').textContent = $('tif').value;
};
$('trailValue').oninput = render;
$('trailMode').onchange = render;
window.addEventListener('resize', render);
render();
