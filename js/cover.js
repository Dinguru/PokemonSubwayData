'use strict';
/* Cover: tickets and stamps sit on a subway line that ends at the ball button. */
window.Cover = (function () {
  const D = { title: '부산 지하철\n포켓몬 행사 분석', sub: '행사역 하차 인원은 얼마나 늘었을까', go: '몬스터볼을 눌러 시작', font: 'Jua', ts: 76, ss: 26, tc: '#12406B', tb: false, ti: false, tal: 'left', sfont: 'Jua', sc: '#1B2330', sb: false, gfont: 'Jua', gs: 24, gc: '#12406B', gb: false, gi: false, gp: true, gpc: '#FFFFFF', gtext: true, sky: '#8FD6F2', sky2: '#E9F8FD', sea: '#1C9CCB', sand: '#FBE3B4', line: '#E8604C', logoW: 300, pikaW: 400, ballW: 168, tkW: 208, stW: 66, tickets: true, stamps: true, bridge: true, ball: true, pos: {} };
  // station, ticket centre x/y, tilt (same order as the route)
  const ST = [['busan', '부산역', 146, 556, -4], ['beomnaegol', '범내골역', 383, 590, 3], ['jeonpo', '전포역', 620, 556, -3], ['gwangan', '광안역', 857, 590, 3], ['centum', '센텀시티역', 1094, 556, -3]];
  let api = null, root = null, stage = null, bg = null, scale = 1, editing = false, first = true;
  const conf = () => ({ ...D, ...api.get() }), el = (t, a, ...k) => window.App.$(t, a, ...k);
  function scene (f) {
    const bridge = f.bridge ? `<g fill="none" stroke="#fff" stroke-opacity=".75"><path d="M-400 398H1640" stroke-width="7"/><path d="M-400 410H1640" stroke-width="2.5"/><path d="M-120 392Q130 372 400 262Q620 420 840 262Q1110 372 1360 392" stroke-width="3.5"/><path d="M400 250V440M840 250V440" stroke-width="11"/><g stroke-width="1.6">${[...Array(21)].map((_, i) => { const x = 420 + i * 20, t = (x - 400) / 440; return `<path d="M${x} ${(262 * (1 - t) * (1 - t) + 2 * 420 * t * (1 - t) + 262 * t * t).toFixed(1)}V396"/>`; }).join('')}</g></g>` : '';
    return `<svg viewBox="0 0 1240 720" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${f.sky}"/><stop offset="1" stop-color="${f.sky2}"/></linearGradient><linearGradient id="se" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${f.sea}" stop-opacity=".72"/><stop offset="1" stop-color="${f.sea}"/></linearGradient></defs>
<rect x="-900" y="-900" width="3040" height="1400" fill="url(#sk)"/><g fill="#fff" fill-opacity=".8"><path d="M520 120q10-34 46-30q16-34 56-24q34 8 36 36q34-2 38 26q2 18-20 18H540q-30 0-20-26Z"/><path d="M1080 60q8-26 36-23q12-26 43-18q26 6 28 28q26-2 29 20q1 14-16 14H1096q-24 0-16-21Z"/><path d="M-70 210q8-26 36-23q12-26 43-18q26 6 28 28q26-2 29 20q1 14-16 14H-54q-24 0-16-21Z"/></g>${bridge}
<path d="M-900 436H2140V900H-900Z" fill="url(#se)"/><g fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="3" stroke-linecap="round"><path d="M60 462q16-9 32 0t32 0M500 456q16-9 32 0t32 0M930 466q16-9 32 0t32 0M1150 456q16-9 32 0t32 0"/></g>
<path d="M-900 646Q-300 610 120 660T760 664T1400 640T2140 660V1200H-900Z" fill="#fff" fill-opacity=".85"/><path d="M-900 662Q-300 626 120 676T760 680T1400 656T2140 676V1200H-900Z" fill="${f.sand}"/></svg>`;
  }
  function mount (r, a) { api = a; root = r; first = true; editing = false; draw(); }
  function draw () {
    if (!api) return; const f = conf(), p = f.pos || {}, at = (id, x, y, w) => { const d = p[id] || [0, 0]; return `left:${x + d[0]}px;top:${y + d[1]}px;width:${w}px;`; };
    const open = () => { if (editing || !api.open) return; const q = stage.querySelector('.c-ball'); if (q) { if (q.classList.contains('spin')) return; q.classList.add('spin'); setTimeout(() => q.classList.remove('spin'), 900); } setTimeout(api.open, q && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 560 : 0); };
    const fam = n => `font-family:'${String(n).replace(/['"\\]/g, '')}','Jua','Malgun Gothic',sans-serif;`;
    const L = [], tk = f.tkW, th = tk * 170 / 253;
    if (f.tickets || f.stamps) {
      const px = ST.map(s => [s[2] + (p[s[0]] || [0, 0])[0], s[3] + (p[s[0]] || [0, 0])[1]]);
      const pts = [[-900, 590], ...px, [2140, 590]], d = 'M' + pts[0].join(' ') + pts.slice(1).map((q, i) => { const a1 = pts[i], m = (a1[0] + q[0]) / 2; return `C${m} ${a1[1]} ${m} ${q[1]} ${q[0]} ${q[1]}`; }).join('');
      L.push(`<svg class="c-line" width="1240" height="720" viewBox="0 0 1240 720" aria-hidden="true"><path d="${d}" fill="none" stroke="#fff" stroke-width="20"/><path d="${d}" fill="none" stroke="${f.line}" stroke-width="11"/>${px.slice(1).map((q, i) => { const a1 = px[i]; return `<circle cx="${(a1[0] + q[0]) / 2}" cy="${(a1[1] + q[1]) / 2}" r="8" fill="#fff" stroke="${f.line}" stroke-width="5"/>`; }).join('')}</svg>`);
    }
    const svg = L.join(''), items = [];
    ST.forEach(([id, n, x, y, r]) => { if (!f.tickets && !f.stamps) return; items.push(el('div', { class: 'c-it c-tk', 'data-i': id, style: at(id, x - tk / 2, y - th / 2, tk) + `height:${th}px;transform:rotate(${r}deg)` }, f.tickets ? el('img', { src: `images/ticket_${id}.png`, alt: n + ' QR 승차권', draggable: 'false' }) : null, f.stamps ? el('img', { class: f.tickets ? 'c-st' : 'c-st solo', src: `images/stamp_${id}.png`, alt: n + ' 스탬프', draggable: 'false', style: `width:${f.stW}px` }) : null)); });
    items.push(el('img', { class: 'c-it', 'data-i': 'logo', src: 'images/logo.png', alt: 'Pokémon', draggable: 'false', style: at('logo', 52, 40, f.logoW) }));
    items.push(el('div', { class: 'c-it c-title', 'data-i': 'title', style: at('title', 56, 62 + f.logoW * 0.382, 620) + `text-align:${f.tal}` }, el('h1', { style: fam(f.font) + `font-size:${f.ts}px;color:${f.tc};font-weight:${f.tb ? 700 : 400};font-style:${f.ti ? 'italic' : 'normal'}` }, f.title), f.sub ? el('p', { style: fam(f.sfont) + `font-size:${f.ss}px;color:${f.sc};font-weight:${f.sb ? 700 : 400}` }, f.sub) : null));
    items.push(el('img', { class: 'c-it c-pika', 'data-i': 'pika', src: 'images/pikachu.png', alt: '피카츄', draggable: 'false', style: at('pika', 1200 - f.pikaW, 34, f.pikaW) }));
    if (f.ball) items.push(el('button', { type: 'button', class: 'c-it c-ball', 'data-i': 'ball', 'aria-label': '대시보드 열기', onclick: open, style: at('ball', 764 - f.ballW / 2, 292 - f.ballW / 2, f.ballW) }, el('img', { src: 'images/ball.png', alt: '', draggable: 'false' })));
    if (f.gtext && f.go) items.push(el('div', { class: 'c-it c-go', 'data-i': 'go', onclick: open, style: at('go', 764 - 200, 292 + f.ballW / 2 + 12, 400) }, el('span', { style: fam(f.gfont) + `font-size:${f.gs}px;color:${f.gc};font-weight:${f.gb ? 700 : 400};font-style:${f.gi ? 'italic' : 'normal'};` + (f.gp ? `background:${f.gpc}` : 'padding:0') }, f.go)));
    const W = root.clientWidth || innerWidth, H = innerHeight; scale = Math.min(W / 1240, H / 720);
    stage = el('div', { class: 'c-stage', style: `transform:translate(-50%,0) scale(${scale});font-family:'${String(f.font).replace(/['"\\]/g, '')}','Jua','Malgun Gothic',sans-serif;top:${(H - 720 * scale) / 2}px` }); stage.innerHTML = svg; stage.append(...items);
    bg = el('div', { class: 'c-bg' }); bg.innerHTML = scene(f);
    const box = el('div', { class: 'cover' + (first ? ' in' : '') + (editing ? ' ed' : '') }, bg, stage);
    box.style.height = H + 'px'; root.replaceChildren(box); first = false; stage.addEventListener('pointerdown', drag);
  }
  function drag (e) {
    if (!editing) return; const t = e.target.closest('.c-it'); if (!t) return; e.preventDefault(); const id = t.dataset.i, f = conf(), o = (f.pos || {})[id] || [0, 0], x0 = e.clientX, y0 = e.clientY, l = parseFloat(t.style.left), tp = parseFloat(t.style.top); let n = o;
    const mv = ev => { const dx = (ev.clientX - x0) / scale, dy = (ev.clientY - y0) / scale; n = [Math.round(o[0] + dx), Math.round(o[1] + dy)]; t.style.left = l + dx + 'px'; t.style.top = tp + dy + 'px'; };
    const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); if (n !== o) api.put('pos', { ...(conf().pos || {}), [id]: n }); };
    addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  }
  function controls (c) {
    const area = (t, k) => { const f = conf(), i = el('textarea', { rows: 2, oninput: () => c.set(k, i.value) }); i.value = f[k]; return el('label', { class: 'row' }, el('span', {}, t), i); };
    return [el('p', { class: 'hint' }, '그림과 제목을 끌어서 옮길 수 있습니다.'),
      c.sec('제목', area('제목', 'title'), c.font('font'), c.num('크기', 'ts', 30, 120), c.col('색', 'tc'), c.chk('굵게', 'tb'), c.chk('기울임', 'ti'), c.pick('맞춤', 'tal', [['left', '왼쪽'], ['center', '가운데'], ['right', '오른쪽']])),
      c.sec('설명', c.txt('설명', 'sub'), c.font('sfont'), c.num('크기', 'ss', 12, 48), c.col('색', 'sc'), c.chk('굵게', 'sb')),
      c.sec('몬스터볼 아래 글자', c.chk('글자 보이기', 'gtext'), c.txt('글자', 'go'), c.font('gfont'), c.num('크기', 'gs', 12, 60), c.col('색', 'gc'), c.chk('굵게', 'gb'), c.chk('기울임', 'gi'), c.chk('글자 배경 넣기', 'gp'), c.col('글자 배경색', 'gpc')),
      c.sec('배경 색', c.col('하늘 위쪽', 'sky'), c.col('하늘 아래쪽', 'sky2'), c.col('바다', 'sea'), c.col('모래', 'sand'), c.col('노선', 'line')),
      c.sec('그림 크기', c.num('포켓몬 로고', 'logoW', 120, 520), c.num('피카츄', 'pikaW', 150, 560), c.num('몬스터볼', 'ballW', 80, 280), c.num('QR 승차권', 'tkW', 120, 253), c.num('스탬프', 'stW', 40, 110)),
      c.sec('보이기', c.chk('QR 승차권', 'tickets'), c.chk('스탬프', 'stamps'), c.chk('광안대교 배경', 'bridge'), c.chk('몬스터볼 그림', 'ball')),
      c.btn('그림 위치만 처음으로', () => c.set('pos', {}), 'wide')];
  }
  return { mount, draw, conf, controls, editing: v => { editing = v; draw(); } };
})();
