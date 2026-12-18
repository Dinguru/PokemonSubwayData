'use strict';
/* Small template renderer: {{value}}, <sc-for>, <sc-if>, on* handlers. */
(function () {
  const EVT = { onclick: 'click', onchange: 'input', onfocus: 'focus', onblur: 'blur', onkeydown: 'keydown', onmouseenter: 'mouseenter', onmouseleave: 'mouseleave' };
  const RGB = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
  const get = (path, sc) => { let v = sc; for (const k of path) { if (v === undefined || v === null) return undefined; v = v[k]; } return v; };
  const parseText = s => { const out = []; s.split(/\{\{(.*?)\}\}/).forEach((t, i) => { if (i % 2) out.push(t.trim().split('.')); else if (t) out.push(t); }); return out; };
  function compile (n) {
    if (n.nodeType === 3) return /^\s*\n\s*$/.test(n.nodeValue) ? null : { text: parseText(n.nodeValue) };
    if (n.nodeType !== 1) return null;
    const tag = n.localName.toLowerCase(), kids = [...n.childNodes].map(compile).filter(Boolean);
    if (tag === 'sc-for') return { each: parseText(n.getAttribute('list'))[0], as: n.getAttribute('as'), kids };
    if (tag === 'sc-if') return { cond: parseText(n.getAttribute('value'))[0], kids };
    return { tag: n.localName, ns: n.namespaceURI, attrs: [...n.attributes].map(a => [a.name, parseText(a.value)]), kids };
  }
  // Heat-map colours are resolved per sheet, so every sheet can have its own scale.
  function heat (v, c) {
    if (typeof v !== 'string' || v[0] !== '@') return v;
    const t = v[1], w = parseFloat(v.slice(2));
    if (t === 'h' || t === 'e') { const b = RGB(t === 'h' ? c.hi : c.ev), lo = b.map(x => Math.round(255 - (255 - x) * (t === 'h' ? 0.18 : 0.12))), hi = t === 'h' ? b.map(x => Math.round(x * 0.95)) : b.map(x => Math.round(255 - (255 - x) * 0.5)); return 'rgb(' + lo.map((x, i) => Math.round(x + (hi[i] - x) * w)).join(',') + ')'; }
    const p = parseFloat(v.slice(2)), z = RGB(v[1] === 'd' ? c.down : c.up), m = [242, 243, 246], to = v[1] === 's' ? RGB(c.ev) : z;
    return 'rgb(' + m.map((a, i) => Math.round(a + (to[i] - a) * p * (v[1] === 's' ? 0.55 : 1))).join(',') + ')';
  }
  const val = (parts, sc, c) => parts.length === 1 && typeof parts[0] !== 'string' ? heat(get(parts[0], sc), c) : parts.map(p => { const v = typeof p === 'string' ? p : heat(get(p, sc), c); return v === undefined || v === null ? '' : v; }).join('');
  function expand (nodes, sc, c, out) {
    for (const n of nodes) {
      if (n.text) out.push({ t: String(val(n.text, sc, c) ?? '') });
      else if (n.each) { for (const it of get(n.each, sc) || []) expand(n.kids, Object.assign(Object.create(sc), { [n.as]: it }), c, out); }
      else if (n.cond) { if (get(n.cond, sc)) expand(n.kids, sc, c, out); else out.push({ no: 1 }); }
      else {
        const v = { tag: n.tag, ns: n.ns, a: {}, e: {}, p: {}, k: [] };
        for (const [name, parts] of n.attrs) {
          const x = val(parts, sc, c);
          if (EVT[name.toLowerCase()]) v.e[EVT[name.toLowerCase()]] = x;
          else if (name === 'value' && n.tag !== 'option' || name === 'checked' || name === 'disabled') v.p[name] = name === 'value' ? String(x ?? '') : !!x && x !== 'false';
          else if (name === 'font-size') v.a.style = `font-size:calc(${x}px * var(--fg));` + (v.a.style || '');
          else if (name === 'stroke-width' && (n.tag === 'path' || n.tag === 'g')) v.a.style = `stroke-width:calc(${x}px * var(--lw));` + (v.a.style || '');
          else if (name === 'style') v.a.style = (v.a.style || '') + x;
          else if (x !== undefined && x !== null) v.a[name] = String(x);
        }
        expand(n.kids, sc, c, v.k); out.push(v);
      }
    }
    return out;
  }
  const kind = v => v.no ? '!' : v.t !== undefined ? '#' : v.ns + v.tag;
  function make (v) {
    const d = v.no ? document.createComment('') : v.t !== undefined ? document.createTextNode(v.t) : document.createElementNS(v.ns, v.tag);
    d._v = { k: kind(v), a: {}, e: {} }; patch(d, v); return d;
  }
  function patch (d, v) {
    if (v.no) return;
    if (v.t !== undefined) { if (d.nodeValue !== v.t) d.nodeValue = v.t; return; }
    const o = d._v;
    for (const k in v.a) if (o.a[k] !== v.a[k]) d.setAttribute(k, v.a[k]);
    for (const k in o.a) if (!(k in v.a)) d.removeAttribute(k);
    for (const k in v.e) if (!(k in o.e)) d.addEventListener(k, e => { const f = d._v.e[k]; if (f) f(e); });
    o.a = v.a; o.e = v.e;
    children(d, v.k);
    for (const k in v.p) if (d[k] !== v.p[k]) d[k] = v.p[k];
  }
  function children (d, list) {
    let c = d.firstChild;
    for (const v of list) {
      if (c && c._v && c._v.k === kind(v)) { patch(c, v); c = c.nextSibling; } else if (c) { const n = make(v); d.replaceChild(n, c); c = n.nextSibling; } else d.appendChild(make(v));
    }
    while (c) { const n = c.nextSibling; d.removeChild(c); c = n; }
  }
  window.DCLogic = class {
    constructor (p) { this.props = p || {}; }
    setState (u) { this.state = { ...this.state, ...(typeof u === 'function' ? u(this.state) : u) }; this.forceUpdate(); }
    forceUpdate () { if (this._q || !this.onrender) return; this._q = true; Promise.resolve().then(() => { this._q = false; this.onrender(); }); }
  };
  window.RT = {
    compileAll (markup) { const t = document.createElement('template'); t.innerHTML = markup; return [...t.content.firstElementChild.children]; },
    compile, render (host, node, scope, colors) { children(host, expand([node], scope, colors, [])); }
  };
})();
