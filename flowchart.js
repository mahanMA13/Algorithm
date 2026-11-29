/* ============================================================
   Algorithm Lab — موتور رسم فلوچارت با SVG
   شکل‌ها: بیضی (شروع/پایان)، مستطیل (پردازش)،
   متوازی‌الأضلاع (ورودی/خروجی)، لوزی (تصمیم)
   قابلیت: کلیک روی شکل‌ها، انتخاب، هایلایت اجرا، زوم و پن
   ============================================================ */
'use strict';

window.FC = (function () {

  /* ---------- ابعاد پیش‌فرض شکل‌ها ---------- */
  const GEO = {
    ellipse: { rx: 56, ry: 27 },
    rect: { w: 176, h: 54 },
    para: { w: 176, h: 54, skew: 16 },
    diamond: { hw: 95, hh: 44 }
  };

  let uidCounter = 0;

  /* ---------- نقاط لنگر بر اساس ضلع ---------- */
  function anchor(node, side) {
    const type = node.type;
    if (type === 'start' || type === 'end') {
      const rx = node.rx || GEO.ellipse.rx, ry = node.ry || GEO.ellipse.ry;
      if (side === 'top') return [node.x, node.y - ry];
      if (side === 'bottom') return [node.x, node.y + ry];
      if (side === 'left') return [node.x - rx, node.y];
      return [node.x + rx, node.y];
    }
    if (type === 'process') {
      const w = (node.w || GEO.rect.w) / 2, h = GEO.rect.h / 2;
      if (side === 'top') return [node.x, node.y - h];
      if (side === 'bottom') return [node.x, node.y + h];
      if (side === 'left') return [node.x - w, node.y];
      return [node.x + w, node.y];
    }
    if (type === 'io') {
      const w = (node.w || GEO.para.w) / 2, h = GEO.para.h / 2, s = GEO.para.skew;
      if (side === 'top') return [node.x, node.y - h];
      if (side === 'bottom') return [node.x, node.y + h];
      if (side === 'left') return [node.x - w + s / 2, node.y];
      return [node.x + w - s / 2, node.y];
    }
    /* decision */
    const hw = node.hw || GEO.diamond.hw, hh = node.hh || GEO.diamond.hh;
    if (side === 'top') return [node.x, node.y - hh];
    if (side === 'bottom') return [node.x, node.y + hh];
    if (side === 'left') return [node.x - hw, node.y];
    return [node.x + hw, node.y];
  }

  /* ---------- مسیر عمود‌گون با گوشه‌های گرد ---------- */
  function buildPath(pts) {
    /* حذف نقاط تکراری */
    const P = [pts[0]];
    for (let i = 1; i < pts.length; i++) {
      const prev = P[P.length - 1];
      if (Math.abs(prev[0] - pts[i][0]) > 0.5 || Math.abs(prev[1] - pts[i][1]) > 0.5) P.push(pts[i]);
    }
    if (P.length < 2) return '';
    const r = 12;
    let d = 'M ' + P[0][0] + ' ' + P[0][1];
    for (let i = 1; i < P.length - 1; i++) {
      const A = P[i - 1], B = P[i], C = P[i + 1];
      const d1 = Math.hypot(B[0] - A[0], B[1] - A[1]);
      const d2 = Math.hypot(C[0] - B[0], C[1] - B[1]);
      const rr = Math.min(r, d1 / 2, d2 / 2);
      const t1 = [B[0] - (B[0] - A[0]) / (d1 || 1) * rr, B[1] - (B[1] - A[1]) / (d1 || 1) * rr];
      const t2 = [B[0] + (C[0] - B[0]) / (d2 || 1) * rr, B[1] + (C[1] - B[1]) / (d2 || 1) * rr];
      d += ' L ' + t1[0].toFixed(1) + ' ' + t1[1].toFixed(1);
      d += ' Q ' + B[0] + ' ' + B[1] + ' ' + t2[0].toFixed(1) + ' ' + t2[1].toFixed(1);
    }
    const last = P[P.length - 1];
    d += ' L ' + last[0] + ' ' + last[1];
    return d;
  }

  /* ---------- نقطه در فاصله مشخصی از ابتدای مسیر ---------- */
  function pointAt(pts, dist) {
    for (let i = 1; i < pts.length; i++) {
      const A = pts[i - 1], B = pts[i];
      const seg = Math.hypot(B[0] - A[0], B[1] - A[1]);
      if (seg >= dist) {
        const t = dist / (seg || 1);
        return [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t];
      }
      dist -= seg;
    }
    return pts[pts.length - 1];
  }

  /* ---------- ساخت شکل SVG ---------- */
  function shapeSvg(node) {
    const type = node.type;
    if (type === 'start' || type === 'end') {
      const rx = node.rx || GEO.ellipse.rx, ry = node.ry || GEO.ellipse.ry;
      return '<ellipse class="fc-shape" cx="' + node.x + '" cy="' + node.y + '" rx="' + rx + '" ry="' + ry + '"/>';
    }
    if (type === 'process') {
      const w = node.w || GEO.rect.w, h = GEO.rect.h;
      const ring = '<rect class="fc-selring" x="' + (node.x - w / 2 - 6) + '" y="' + (node.y - h / 2 - 6) + '" width="' + (w + 12) + '" height="' + (h + 12) + '" rx="12"/>';
      return ring + '<rect class="fc-shape" x="' + (node.x - w / 2) + '" y="' + (node.y - h / 2) + '" width="' + w + '" height="' + h + '" rx="9"/>';
    }
    if (type === 'io') {
      const w = node.w || GEO.para.w, h = GEO.para.h, s = GEO.para.skew;
      const x0 = node.x - w / 2, y0 = node.y - h / 2;
      const pts = (x0 + s) + ',' + y0 + ' ' + (x0 + w) + ',' + y0 + ' ' + (x0 + w - s) + ',' + (y0 + h) + ' ' + x0 + ',' + (y0 + h);
      const ring = '<polygon class="fc-selring" points="' + pts + '" stroke-dasharray="5 5"/>';
      return ring + '<polygon class="fc-shape" points="' + pts + '"/>';
    }
    const hw = node.hw || GEO.diamond.hw, hh = node.hh || GEO.diamond.hh;
    const pts = node.x + ',' + (node.y - hh) + ' ' + (node.x + hw) + ',' + node.y + ' ' + node.x + ',' + (node.y + hh) + ' ' + (node.x - hw) + ',' + node.y;
    const ring = '<polygon class="fc-selring" points="' + pts + '" stroke-dasharray="5 5"/>';
    return ring + '<polygon class="fc-shape" points="' + pts + '"/>';
  }

  function textSvg(node) {
    const lines = node.label;
    const lh = 16.5;
    const startY = node.y - ((lines.length - 1) * lh) / 2 + 5;
    let out = '';
    lines.forEach((line, i) => {
      const isLatin = /^[A-Za-z0-9(]/.test(line.trim());
      const dir = isLatin ? 'ltr' : 'rtl';
      out += '<text class="fc-line" x="' + node.x + '" y="' + (startY + i * lh) + '" text-anchor="middle" ' +
        'style="font-size:13px;direction:' + dir + ';unicode-bidi:isolate">' +
        escapeHtml(line) + '</text>';
    });
    return out;
  }

  function escapeHtml(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* ---------- رندر کامل فلوچارت ---------- */
  function render(container, chart, options) {
    options = options || {};
    const nodes = chart.nodes;
    const edges = chart.edges;
    const nodeMap = {};
    nodes.forEach(n => nodeMap[n.id] = n);
    uidCounter++;
    const uid = 'fc' + uidCounter;

    /* مرزهای بوم */
    let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    nodes.forEach(n => {
      const hw = (n.w || (n.type === 'decision' ? (n.hw || GEO.diamond.hw) : (n.rx || GEO.ellipse.rx))) / 1;
      let halfW, halfH;
      if (n.type === 'start' || n.type === 'end') { halfW = n.rx || GEO.ellipse.rx; halfH = n.ry || GEO.ellipse.ry; }
      else if (n.type === 'decision') { halfW = n.hw || GEO.diamond.hw; halfH = n.hh || GEO.diamond.hh; }
      else if (n.type === 'io') { halfW = (n.w || GEO.para.w) / 2; halfH = GEO.para.h / 2; }
      else { halfW = (n.w || GEO.rect.w) / 2; halfH = GEO.rect.h / 2; }
      minX = Math.min(minX, n.x - halfW); maxX = Math.max(maxX, n.x + halfW);
      minY = Math.min(minY, n.y - halfH); maxY = Math.max(maxY, n.y + halfH);
    });
    const pad = 34;
    minX -= pad; minY -= pad; maxX += pad; maxY += pad;
    const W = maxX - minX, H = maxY - minY;

    /* خطوط اتصال */
    let edgesSvg = '';
    edges.forEach(e => {
      const from = nodeMap[e.f], to = nodeMap[e.t];
      const a = anchor(from, e.fs || 'bottom');
      const b = anchor(to, e.ts || 'top');
      const pts = [a].concat(e.via || []).concat([b]);
      const d = buildPath(pts);
      edgesSvg += '<path class="fc-edge" d="' + d + '" marker-end="url(#' + uid + '-arr)"/>';
      if (e.l) {
        const p = pointAt(pts, 30);
        const lw = e.l.length * 9.5 + 22;
        edgesSvg += '<g class="fc-elabel">' +
          '<rect x="' + (p[0] - lw / 2) + '" y="' + (p[1] - 12) + '" width="' + lw + '" height="24" rx="9" style="fill:var(--bg-soft);stroke:var(--brd-strong)"/>' +
          '<text x="' + p[0] + '" y="' + (p[1] + 5) + '" text-anchor="middle" style="fill:var(--mut);font-size:12px;font-weight:700">' + e.l + '</text>' +
          '</g>';
      }
    });

    /* شکل‌ها */
    let nodesSvg = '';
    nodes.forEach(n => {
      nodesSvg += '<g class="fc-node t-' + n.type + '" data-node="' + n.id + '" tabindex="0" role="button" aria-label="' + escapeHtml(n.title) + '">' +
        shapeSvg(n) + textSvg(n) + '</g>';
    });

    const svg =
      '<svg viewBox="' + minX + ' ' + minY + ' ' + W + ' ' + H + '" style="width:100%;height:auto;display:block;user-select:none" xmlns="http://www.w3.org/2000/svg">' +
      '<defs>' +
      '<marker id="' + uid + '-arr" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7.5" markerHeight="7.5" orient="auto-start-reverse">' +
      '<path d="M 0 0.6 L 9.4 5 L 0 9.4 z" style="fill:var(--fc-arrow)"/>' +
      '</marker>' +
      '</defs>' +
      edgesSvg + nodesSvg +
      '</svg>';

    container.innerHTML = svg;

    const state = {
      container: container,
      chart: chart,
      nodeMap: nodeMap,
      selected: null,
      active: null,
      onSelect: options.onSelect || function () {}
    };

    /* کلیک روی شکل‌ها */
    const svgEl = container.querySelector('svg');
    svgEl.querySelectorAll('.fc-node').forEach(g => {
      const select = () => {
        const id = g.getAttribute('data-node');
        state.selected = id;
        svgEl.querySelectorAll('.fc-node').forEach(x => x.classList.remove('selected'));
        g.classList.add('selected');
        state.onSelect(nodeMap[id]);
      };
      g.addEventListener('click', (ev) => {
        if (state._dragMoved) return;
        select();
      });
      g.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); select(); }
      });
    });

    return makeApi(state, svgEl, W);
  }

  /* ---------- API زوم، پن و هایلایت ---------- */
  function makeApi(state, svgEl, baseW) {
    const vp = state.container.closest('.fc-vp') || state.container.parentElement;
    let scale = 1;

    function applyScale() {
      const stage = vp.querySelector('.fc-stage') || state.container;
      stage.style.width = (baseW * scale) + 'px';
    }

    function fit() {
      const avail = vp.clientWidth - 24;
      scale = Math.min(1.15, Math.max(0.42, avail / baseW));
      if (vp.clientWidth - 24 >= baseW) scale = 1;
      applyScale();
    }

    function zoomBy(f) {
      const old = scale;
      scale = Math.min(2.6, Math.max(0.3, scale * f));
      applyScale();
      /* حفظ نقطه میانی دید */
      vp.scrollLeft = vp.scrollLeft * (scale / old);
      vp.scrollTop = vp.scrollTop * (scale / old);
    }

    /* پن با کشیدن ماوس */
    let dragStart = null;
    vp.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') return;
      dragStart = { x: e.clientX, y: e.clientY, sl: vp.scrollLeft, st: vp.scrollTop };
      state._dragMoved = false;
      vp.classList.add('dragging');
    });
    vp.addEventListener('pointermove', (e) => {
      if (!dragStart) return;
      const dx = e.clientX - dragStart.x, dy = e.clientY - dragStart.y;
      if (Math.abs(dx) + Math.abs(dy) > 6) state._dragMoved = true;
      vp.scrollLeft = dragStart.sl - dx;
      vp.scrollTop = dragStart.st - dy;
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev =>
      vp.addEventListener(ev, () => { dragStart = null; vp.classList.remove('dragging'); setTimeout(() => { state._dragMoved = false; }, 60); })
    );

    /* زوم با Ctrl + چرخ ماوس */
    vp.addEventListener('wheel', (e) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      zoomBy(e.deltaY < 0 ? 1.12 : 0.9);
    }, { passive: false });

    const api = {
      setActive(id) {
        state.active = id;
        svgEl.querySelectorAll('.fc-node').forEach(x => x.classList.remove('active'));
        if (id) {
          const g = svgEl.querySelector('[data-node="' + id + '"]');
          if (g) g.classList.add('active');
        }
      },
      clearSelection() {
        state.selected = null;
        svgEl.querySelectorAll('.fc-node').forEach(x => x.classList.remove('selected'));
      },
      fit: fit,
      zoomIn: () => zoomBy(1.2),
      zoomOut: () => zoomBy(0.84),
      scale: () => scale
    };
    /* اسکیل اولیه */
    requestAnimationFrame(() => fit());
    return api;
  }

  return { render: render };
})();
