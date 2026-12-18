'use strict';
/* global tableau */
/* Reads the fields that were dropped on the Marks card and turns them into daily or hourly arrays. */
window.Data = (function () {
  const DAY = 864e5, T0 = Date.UTC(2022, 0, 1), ix = (y, m, d) => Math.round((Date.UTC(y, m - 1, d) - T0) / DAY), END = ix(2026, 10, 31);
  const HOL = new Set([ix(2026, 7, 17), ix(2026, 8, 15), ix(2026, 8, 17)]);
  // What each sheet needs. Every other sheet works without a field.
  const F = {
    date: { t: '날짜', f: '[년월일]', h: '알약을 마우스 오른쪽 버튼으로 눌러 "정확한 날짜"와 "불연속형"을 고릅니다.', r: /년월일|날짜|일자|date/i },
    station: { t: '역', f: '[역명]', h: '', r: /역명|역 이름|station/i },
    hour: { t: '시간대', f: '[시간대]', h: '', r: /시간/ },
    group: { t: '역 묶음', f: '[역 묶음]', h: '계산된 필드입니다.', r: /묶음|역명/ },
    period: { t: '기간 구분', f: '[기간 구분]', h: '계산된 필드입니다.', r: /구분/ },
    riders: { t: '하차 인원', f: '합계([하차 인원])', h: '계산된 필드입니다.', r: /하차|인원|이용객/ },
    avg: { t: '하루 평균 하차', f: '[하루 평균 하차]', h: '계산된 필드입니다.', r: /평균|하차|인원/ }
  };
  const DAILY = ['date', 'station', 'riders'], NEED = { heat: ['date', 'hour', 'group', 'riders'], hours: ['date', 'hour', 'station', 'riders'], chour: ['station', 'hour', 'period', 'avg'] };
  for (const k of ['kpi', 'map', 'rank', 'trend', 'kpi2', 'phase', 'peer', 'kpi3', 'cmap', 'crank', 'ctime', 'cinfo', 'cmat', 'cdrop']) NEED[k] = DAILY;
  const need = id => NEED[id] || [];
  const blank = () => ({ has: false, kind: 'none', MIN: 0, MAX: END, names: null, warn: [], rows: 0, ver: 0 });

  const dc = new Map();
  function dayOf (v) {
    const raw = v.value, key = raw instanceof Date ? raw.getTime() : raw; if (dc.has(key)) return dc.get(key);
    const g = () => {
      for (const x of [raw, v.nativeValue, v.formattedValue]) {
        if (x === null || x === undefined) continue;
        if (x instanceof Date) { const u = x.getUTCHours() === 0; return u ? ix(x.getUTCFullYear(), x.getUTCMonth() + 1, x.getUTCDate()) : ix(x.getFullYear(), x.getMonth() + 1, x.getDate()); }
        const s = String(x); let m;
        if (/^\d{4}-\d\d-\d\dT(?!00).*Z$/.test(s)) { const q = new Date(s); return ix(q.getFullYear(), q.getMonth() + 1, q.getDate()); }
        if ((m = /^\D{0,3}(20\d\d)\D{1,3}(\d{1,2})\D{1,3}(\d{1,2})/.exec(s)) || (m = /^(20\d\d)(\d\d)(\d\d)$/.exec(s))) return ix(+m[1], +m[2], +m[3]);
      }
      return null;
    };
    const r = g(); dc.set(key, r); return r;
  }
  const num = v => { for (const x of [v.nativeValue, v.value]) { if (typeof x === 'number') return x; if (typeof x === 'string' && x.trim() && isFinite(x)) return Number(x); } return NaN; };
  const text = v => { const x = v.value ?? v.nativeValue; return x === null || x === undefined || /^%.*%$|^null$/i.test(String(x)) ? null : String(x).trim(); };
  const hourOf = s => { const m = /(\d{1,2})/.exec(s); if (!m) return null; const h = Number(m[1]); return h < 5 ? 0 : h < 24 ? h - 4 : null; };
  const stn = s => s === '부산역' ? '부산' : s;

  // Which column belongs to which tile of the Marks card.
  async function columns (ws, id) {
    const out = {}, L = need(id), used = new Set(); let spec = null;
    try { spec = await ws.getVisualSpecificationAsync(); } catch (e) { /* older versions */ }
    const card = spec && spec.activeMarksSpecificationIndex >= 0 ? spec.marksSpecifications[spec.activeMarksSpecificationIndex] : null;
    for (const e of card ? card.encodings : []) { const k = e.id === 'riders' && L.includes('avg') ? 'avg' : e.id; if (L.includes(k) && !out[k]) { out[k] = { name: e.field.name, id: e.field.fieldId }; used.add(e.field.name); } }
    // Fields left on Detail still count when the name is clear.
    for (const e of card ? card.encodings : []) if (!used.has(e.field.name)) { const k = L.find(x => !out[x] && F[x].r.test(e.field.name)); if (k) { out[k] = { name: e.field.name, id: e.field.fieldId }; used.add(e.field.name); } }
    return out;
  }
  async function read (ws, id, say) {
    const L = need(id); if (!L.length) return { x: blank(), miss: [] };
    const map = await columns(ws, id), miss = L.filter(k => !map[k]); if (miss.length) return { x: null, miss, map };
    const rd = await ws.getSummaryDataReaderAsync(10000, { ignoreSelection: true }), N = END + 1 + 800;
    const st = new Map(), by = new Map(); let lo = 1e9, hi = -1, bad = null, n = 0, col = null, pages = rd.pageCount;
    try {
      for (let p = 0; p < pages; p++) {
        if (pages > 2) say(`Tableau 데이터를 읽는 중입니다. ${p + 1}/${pages}`);
        const t = await rd.getPageAsync(p);
        if (!col) { col = {}; for (const k of L) { const c = t.columns.find(q => q.fieldId && q.fieldId === map[k].id) || t.columns.find(q => q.fieldName === map[k].name); if (!c) { bad = { k, t: `'${map[k].name}' 값을 찾지 못했습니다.` }; break; } col[k] = c.index; } if (bad) break; }
        for (const r of t.data) {
          const v = num(r[col[L.includes('avg') ? 'avg' : 'riders']]); if (!isFinite(v)) continue; n++;
          let i = 0, h = 0;
          if (L.includes('date')) { i = dayOf(r[col.date]); if (i === null) { if (text(r[col.date]) === null) continue; bad = { k: 'date', t: `날짜가 '${text(r[col.date])}'처럼 들어왔습니다.` }; break; } if (i < 0 || i >= N) continue; if (i < lo) lo = i; if (i > hi) hi = i; }
          if (L.includes('hour')) { const s = text(r[col.hour]); h = s === null ? null : hourOf(s); if (h === null) continue; }
          if (id === 'heat' || id === 'hours') { const s = text(r[col[id === 'heat' ? 'group' : 'station']]); if (s === null) continue; let a = by.get(stn(s)); if (!a) by.set(stn(s), a = new Float64Array(N * 20)); a[i * 20 + h] += v; } else if (id === 'chour') {
            const s = text(r[col.station]), q = text(r[col.period]); if (s === null || q === null) continue; const k = (/비행사|평상/.test(q) ? 'off' : 'on') + (/주말|공휴/.test(q) ? 1 : 0); let a = by.get(stn(s)); if (!a) by.set(stn(s), a = { on0: new Float64Array(20), on1: new Float64Array(20), off0: new Float64Array(20), off1: new Float64Array(20) }); a[k][h] += v;
          } else { const s = text(r[col.station]); if (s === null) continue; let a = st.get(stn(s)); if (!a) st.set(stn(s), a = new Float64Array(N)); a[i] += v; }
        }
        if (bad) break;
      }
    } finally { try { await rd.releaseAsync(); } catch (e) { /* already closed */ } }
    if (bad) return { x: null, miss: [bad.k], map, bad };
    if (!n) return { x: null, miss: [], map, bad: { k: '', t: '조건에 맞는 데이터가 없습니다. Tableau 필터를 확인하세요.' } };
    const x = { ...blank(), has: true, rows: n, ver: Date.now(), MIN: hi < 0 ? 0 : lo, MAX: hi < 0 ? END : hi };
    if (id === 'chour') { x.kind = 'share'; x.share = by; } else if (id === 'heat' || id === 'hours') { x.kind = 'hour'; x.hr = by; x.mode = [...by.keys()].some(k => /^(고른 역|나머지 역|그 외|제외)$/.test(k)) ? 'group' : 'station'; } else { x.kind = 'day'; x.day = st; }
    check(x, id); return { x, miss: [], map };
  }
  // Two known values catch the usual mistakes: boardings added in, or transfer stations counted four times.
  const REF = [['부산', ix(2026, 7, 10), 28734], ['서면', ix(2026, 7, 10), 76760]];
  const FROM = { kpi2: ix(2024, 6, 21), phase: ix(2024, 6, 21), peer: ix(2024, 7, 19), hours: ix(2024, 7, 19) };
  function check (x, id) {
    const f = FROM[id] ?? (['kpi3', 'cmap', 'crank', 'ctime', 'cinfo', 'cmat', 'cdrop'].includes(id) ? ix(2026, 7, 10) : -1);
    if (f >= 0 && (x.MIN > f || x.MAX < ix(2026, 8, 9))) { const d = new Date(T0 + f * DAY); x.warn.push(`${d.getUTCFullYear()}년 ${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일부터 2026년 ${['kpi2', 'phase'].includes(id) ? '9월 6일' : '8월 9일'}까지의 자료가 필요합니다. 년월일 필터를 확인하세요.`); }
    if (id === 'heat' && x.mode === 'station') return;
    const at = (s, i) => x.kind === 'day' ? (x.day.get(s) || [])[i] : x.kind === 'hour' && x.hr.get(s) ? x.hr.get(s).slice(i * 20, i * 20 + 20).reduce((a, b) => a + b, 0) : 0;
    const b = at('부산', REF[0][1]) / REF[0][2], s = at('서면', REF[1][1]) / REF[1][2];
    if (b > 1.7 && b < 2.3) x.warn.push('승차 인원까지 더해진 것 같습니다. [하차 인원] 계산식을 확인하세요.');
    else if (s > 3.5) x.warn.push('환승역이 4배로 더해졌습니다. [이용객수] 대신 [하차 인원] 계산식을 쓰세요.');
  }
  return { F, need, read, blank, ix, END, HOL };
})();
