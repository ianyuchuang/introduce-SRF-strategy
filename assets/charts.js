/* 入口網與 Option 頁共用的圖表：折線（可隨捲動畫出）、逐年長條、損益圖。資料在 data/option.js。 */
'use strict';
const $ = s => document.querySelector(s);
const NS = 'http://www.w3.org/2000/svg';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wan = v => (v / 1e4).toLocaleString('en-US', { maximumFractionDigits: v >= 1e7 ? 0 : 1, minimumFractionDigits: v >= 1e7 ? 0 : 1 }) + ' 萬';
const pct = (v, d = 1) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(d) + '%';
const num = v => (v < 0 ? '−' : '') + Math.abs(Math.round(v)).toLocaleString('en-US');
/* 顏色依圖表所在的區塊（淺色或 .dark）取值 */
let scope = document.documentElement;
const css = n => getComputedStyle(scope).getPropertyValue(n).trim();
function el(tag, at, par, txt) { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); if (txt != null) e.textContent = txt; par.appendChild(e); return e; }
function svg(box) { scope = box; box.innerHTML = ''; const w = Math.max(200, box.clientWidth), h = Math.max(80, box.clientHeight); return [el('svg', { width: w, height: h, viewBox: `0 0 ${w} ${h}`, 'aria-hidden': 'true' }, box), w, h]; }

const tip = document.createElement('div'); tip.id = 'tip'; tip.hidden = true; document.body.appendChild(tip);
function showTip(html, x, y) { tip.innerHTML = html; tip.hidden = false; const r = tip.getBoundingClientRect(); tip.style.left = clamp(x + 14 + r.width > innerWidth - 8 ? x - r.width - 14 : x + 14, 8, innerWidth) + 'px'; tip.style.top = clamp(y + 14 + r.height > innerHeight - 8 ? y - r.height - 14 : y + 14, 8, innerHeight) + 'px'; }
const hideTip = () => { tip.hidden = true; };
addEventListener('scroll', hideTip, { passive: true });
const row = (c, n, v) => `<div><span><i style="display:inline-block;width:12px;height:3px;background:${c};vertical-align:middle;margin-right:6px"></i>${n}</span><b>${v}</b></div>`;

/* 折線圖。o = {d:日期[], s:[{name,color,v,dash,label}], log, ticks, fmt, tipFmt, mini, fill}；回傳 draw(比例) 供捲動用 */
function lineChart(box, o) {
  const [s, w, h] = svg(box), n = o.d.length, mini = o.mini;
  const m = mini ? { l: 0, r: 4, t: 6, b: 6 } : { l: 58, r: w < 560 ? 62 : 86, t: 14, b: 26 };
  const T = o.d.map(d => +new Date(d)), t0 = T[0], t1 = T[n - 1];
  const x = i => m.l + (T[i] - t0) / (t1 - t0) * (w - m.l - m.r);
  const all = o.s.flatMap(q => q.v), lo = o.min ?? Math.min(...all), hi = o.max ?? Math.max(...all);
  const f = o.log ? Math.log : v => v, a = f(lo), b = f(hi);
  const y = v => h - m.b - (f(v) - a) / (b - a) * (h - m.t - m.b);
  if (!mini) {
    o.ticks.forEach(v => { el('line', { x1: m.l, x2: w - m.r, y1: y(v), y2: y(v), class: v === o.base ? 'ax' : 'gl' }, s); el('text', { x: m.l - 8, y: y(v) + 4, 'text-anchor': 'end' }, s, o.fmt(v)); });
    let last = '', lx = -99; o.d.forEach((d, i) => { const yy = d.slice(0, 4); if (yy !== last) { if (last && x(i) - lx > 44) { el('text', { x: x(i), y: h - 6, 'text-anchor': 'middle' }, s, yy); lx = x(i); } last = yy; } });
  }
  const C = o.s.map(q => css(q.color)), halo = css('--bg');
  const L = o.s.map((q, j) => { const c = C[j]; const g = {};
    if (q.fill) g.area = el('path', { fill: c, opacity: .16 }, s);
    g.p = el('polyline', { class: 'ln', stroke: c }, s); if (q.dash) g.p.setAttribute('stroke-dasharray', '4 5');
    if (!mini && q.label !== false) { g.dot = el('circle', { r: 4.5, fill: c, stroke: halo, 'stroke-width': 2 }, s); g.t = el('text', { class: 'v' }, s); }
    return g; });
  function draw(p) {
    const k = clamp(Math.round(p * (n - 1)), 1, n - 1); const ends = [];
    o.s.forEach((q, j) => { let P = ''; for (let i = 0; i <= k; i++) P += x(i).toFixed(1) + ',' + y(q.v[i]).toFixed(1) + ' ';
      L[j].p.setAttribute('points', P); if (L[j].area) L[j].area.setAttribute('d', `M${x(0)},${y(o.base)} L${P.trim().split(' ').join(' L')} L${x(k)},${y(o.base)}Z`);
      if (L[j].dot) { L[j].dot.setAttribute('cx', x(k)); L[j].dot.setAttribute('cy', y(q.v[k])); ends.push([j, y(q.v[k])]); } });
    ends.sort((p1, p2) => p1[1] - p2[1]); let prev = -99; ends.forEach(([j, yy]) => { const ty = Math.max(yy + 4, prev + 16); prev = ty; const t = L[j].t; t.setAttribute('x', x(k) + 9); t.setAttribute('y', ty); t.textContent = o.fmt(o.s[j].v[k], true); });
    draw.k = k; return k;
  }
  draw(1);
  if (!mini) {
    const cur = el('line', { y1: m.t, y2: h - m.b, class: 'ax', visibility: 'hidden' }, s);
    const hit = el('rect', { x: m.l, y: m.t, width: w - m.l - m.r, height: h - m.t - m.b, fill: 'transparent' }, s);
    hit.addEventListener('pointermove', e => { const t = t0 + (e.clientX - box.getBoundingClientRect().left - m.l) / (w - m.l - m.r) * (t1 - t0);
      let i = T.findIndex(q => q >= t); if (i < 0) i = n - 1; i = Math.min(i, draw.k); cur.setAttribute('x1', x(i)); cur.setAttribute('x2', x(i)); cur.setAttribute('visibility', 'visible');
      showTip(`<b>${o.d[i]}</b>` + o.s.map((q, j) => row(C[j], q.name, (o.tipFmt || o.fmt)(q.v[i], true))).join(''), e.clientX, e.clientY); });
    hit.addEventListener('pointerleave', () => { hideTip(); cur.setAttribute('visibility', 'hidden'); });
  }
  return draw;
}

/* 逐年並排長條。o = {y:年[], s:[{name,color,v}]} */
function yearBars(box, o) {
  const [s, w, h] = svg(box), m = { l: 52, r: 4, t: 14, b: 26 }, all = o.s.flatMap(q => q.v);
  const step = 20, lo = Math.floor(Math.min(...all) / step) * step, hi = Math.ceil(Math.max(...all) / step) * step;
  const y = v => m.t + (hi - v) / (hi - lo) * (h - m.t - m.b), bw = (w - m.l - m.r) / o.y.length;
  for (let v = lo; v <= hi; v += step) { el('line', { x1: m.l, x2: w - m.r, y1: y(v), y2: y(v), class: v ? 'gl' : 'ax' }, s); el('text', { x: m.l - 8, y: y(v) + 4, 'text-anchor': 'end' }, s, v + '%'); }
  const C = o.s.map(q => css(q.color));
  const G = o.y.map(() => []);
  o.y.forEach((yr, i) => { const x0 = m.l + i * bw, b = Math.min(20, bw * .36);
    o.s.forEach((q, j) => { const v = q.v[i], H = Math.abs(y(v) - y(0)); if (H < .5) return; const xx = x0 + bw / 2 + (j ? 1 : -b - 1), r = Math.min(3, H, b / 2), up = v > 0, e = y(v), z = y(0), k = up ? 1 : -1;
      G[i].push(el('path', { fill: C[j], style: `transform-origin:0 ${z}px`, d: `M${xx},${z} V${e + k * r} Q${xx},${e} ${xx + r},${e} H${xx + b - r} Q${xx + b},${e} ${xx + b},${e + k * r} V${z}Z` }, s)); });
    if (bw > 38 || i % 2 === 0) el('text', { x: x0 + bw / 2, y: h - 6, 'text-anchor': 'middle' }, s, bw > 38 ? yr : String(yr).slice(2));
    const hit = el('rect', { x: x0, y: m.t, width: bw, height: h - m.t - m.b, fill: 'transparent' }, s);
    hit.addEventListener('pointermove', e => showTip(`<b>${yr}</b>` + o.s.map((q, j) => row(C[j], q.name, pct(q.v[i]))).join(''), e.clientX, e.clientY)); hit.addEventListener('pointerleave', hideTip); });
  return p => G.forEach((g, i) => { const t = clamp(p * (o.y.length + 3) - i, 0, 3) / 3, e = 1 - (1 - t) ** 3; g.forEach(q => { q.style.transform = `scaleY(${e})`; }); });
}

/* 一組 Put 價差到期損益（點） */
/* 回傳 update(d)：d = 結算價離賣出履約價幾點，移動圓點並標出損益 */
function payoff(box, width, credit) {
  const [s, w, h] = svg(box), m = { l: 14, r: 14, t: 52, b: 50 }, lo = -300, hi = 200;
  const x = v => m.l + (v - lo) / (hi - lo) * (w - m.l - m.r), y = v => m.t + (credit + 12 - v) / (width + 40) * (h - m.t - m.b);
  const col = css('--opt'), be = -credit;
  el('path', { d: `M${x(be)},${y(0)} L${x(0)},${y(credit)} L${x(hi)},${y(credit)} L${x(hi)},${y(0)}Z`, fill: col, opacity: .18 }, s);
  el('path', { d: `M${x(lo)},${y(0)} L${x(lo)},${y(credit - width)} L${x(-width)},${y(credit - width)} L${x(be)},${y(0)}Z`, fill: css('--crit'), opacity: .14 }, s);
  el('line', { x1: m.l, x2: w - m.r, y1: y(0), y2: y(0), class: 'ax' }, s);
  [[-width, '買進的 Put'], [0, '賣出的 Put']].forEach(([v, t]) => { el('line', { x1: x(v), x2: x(v), y1: m.t, y2: h - m.b, class: 'gl' }, s); el('text', { class: 't', x: x(v), y: h - 24, 'text-anchor': 'middle' }, s, t); el('text', { x: x(v), y: h - 7, 'text-anchor': 'middle' }, s, v ? '低 ' + -v + ' 點' : '價平'); });
  el('polyline', { class: 'ln', stroke: col, 'stroke-width': 3, points: [[lo, credit - width], [-width, credit - width], [0, credit], [hi, credit]].map(p => x(p[0]) + ',' + y(p[1])).join(' ') }, s);
  const g = el('line', { y1: y(0), stroke: css('--ink'), 'stroke-dasharray': '3 4' }, s), dot = el('circle', { r: 9, fill: css('--ink'), stroke: css('--bg'), 'stroke-width': 3 }, s), t = el('text', { class: 'v', style: 'font-size:clamp(18px,2.2vw,28px)' }, s);
  return d => { d = clamp(d, lo, hi); const v = clamp(credit + Math.min(d, 0), credit - width, credit), X = x(d); g.setAttribute('x1', X); g.setAttribute('x2', X); g.setAttribute('y2', y(v)); dot.setAttribute('cx', X); dot.setAttribute('cy', y(v));
    const right = X > w * .7, left = X < w * .3; t.setAttribute('x', right ? w - m.r : left ? m.l : X); t.setAttribute('text-anchor', right ? 'end' : left ? 'start' : 'middle'); t.setAttribute('y', y(v) + (v < 0 ? 36 : -20)); t.textContent = (v >= 0 ? '賺 ' : '賠 ') + num(Math.abs(v) * 50) + ' 元'; };
}

/* 凱莉曲線：x = 每期冒險的本金比例，y = 換算的年化成長。o = {r:每期損益÷最大虧損[], perYear, marks:[{f,name,color,big}]}；回傳成長函式 */
const growth = (r, f, perYear) => (Math.exp(r.reduce((a, v) => a + Math.log(Math.max(1 + f * v, 1e-9)), 0) / r.length * perYear) - 1) * 100;
function kellyCurve(box, o) {
  const [s, w, h] = svg(box), m = { l: 54, r: 16, t: 40, b: 46 }, X = .25, P = [];
  for (let f = 0; f <= X + 1e-9; f += .0025) P.push([f, growth(o.r, f, o.perYear)]);
  const hi = Math.ceil(Math.max(...P.map(p => p[1])) / 5) * 5, lo = -10, x = f => m.l + f / X * (w - m.l - m.r), y = v => m.t + (hi - v) / (hi - lo) * (h - m.t - m.b);
  for (let v = lo; v <= hi; v += 5) { el('line', { x1: m.l, x2: w - m.r, y1: y(v), y2: y(v), class: v ? 'gl' : 'ax' }, s); el('text', { x: m.l - 8, y: y(v) + 4, 'text-anchor': 'end' }, s, v + '%'); }
  for (let f = 0; f <= X + 1e-9; f += .05) el('text', { x: x(f), y: h - 24, 'text-anchor': 'middle' }, s, Math.round(f * 100) + '%');
  el('text', { class: 't', x: w - m.r, y: h - 4, 'text-anchor': 'end' }, s, '每期拿去冒險的本金比例');
  const line = el('polyline', { class: 'ln', 'stroke-width': 3, stroke: css('--ink') }, s);
  const M = o.marks.map(k => { const f = Math.min(k.f, X), yy = y(Math.max(growth(o.r, f, o.perYear), lo)), c = css(k.color), G = el('g', { style: 'transition:opacity .3s' }, s);
    el('line', { x1: x(f), x2: x(f), y1: yy, y2: y(0), stroke: c, 'stroke-dasharray': '3 4' }, G);
    el('circle', { cx: x(f), cy: yy, r: k.big ? 8 : 6, fill: c, stroke: css('--bg'), 'stroke-width': 3 }, G);
    el('text', { class: 'v', x: x(f) + (k.dx || 0), y: yy - 16, 'text-anchor': k.anchor || 'middle' }, G, k.name); return [f, G]; });
  const dot = el('circle', { r: 6, fill: css('--ink'), stroke: css('--bg'), 'stroke-width': 2 }, s);
  return p => { const n = Math.max(1, Math.round(p * (P.length - 1))), q = P.slice(0, n + 1).filter(v => v[1] >= lo), e = q[q.length - 1];
    line.setAttribute('points', q.map(v => x(v[0]) + ',' + y(v[1])).join(' ')); dot.setAttribute('cx', x(e[0])); dot.setAttribute('cy', y(e[1])); M.forEach(([f, G]) => { G.style.opacity = e[0] >= f - .001 ? 1 : 0; }); return e; };
}

/* 全版場景引擎。SC[id] = fn(進度) */
const SC = {}, seg = (p, a, b) => clamp((p - a) / (b - a), 0, 1), ease = t => 1 - (1 - t) ** 3;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
function runScenes() {
  const vh = innerHeight; let dark = false;
  document.querySelectorAll('section').forEach(sec => { const b = sec.getBoundingClientRect(); if (b.top <= 26 && b.bottom > 26) dark = sec.classList.contains('dark');
    if (!sec.classList.contains('sc') || b.bottom < -vh || b.top > vh * 2) return;
    const p = clamp(-b.top / (b.height - vh), 0, 1);
    sec.querySelectorAll('[data-a]').forEach(q => { const [i, o] = q.dataset.a.split(',').map(Number), t = i <= 0 ? 1 : ease(seg(p, i, i + .09)), u = o ? seg(p, o - .06, o) : 0;
      q.style.opacity = t * (1 - u); q.style.transform = calm ? '' : `translateY(${((1 - t) * 56 - u * 56).toFixed(1)}px)`; q.style.pointerEvents = t * (1 - u) < .5 ? 'none' : ''; });
    const D = sec.querySelector('.dots'); if (D) { const its = [...sec.querySelectorAll('.stack > [data-a]')]; let k = 0; its.forEach((q, i) => { if (p >= +q.dataset.a.split(',')[0]) k = i; }); [...D.children].forEach((d, i) => d.classList.toggle('on', i === k)); }
    if (SC[sec.id]) SC[sec.id](p); });
  document.querySelector('.top').classList.toggle('on', dark);
}
let queued = false; addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; runScenes(); }); } }, { passive: true });

function onResize(build) { let w = innerWidth, t; const go = build; build = () => { go(); runScenes(); }; build(); /* 文字或字型載入後圖表高度會變，尺寸一變就重畫 */ let rt; const ro = new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(build, 60); }); document.querySelectorAll('.stage .chart').forEach(q => ro.observe(q)); document.fonts?.ready.then(build); addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => { if (innerWidth !== w || innerWidth > 760) { w = innerWidth; build(); } }, 150); }); }
