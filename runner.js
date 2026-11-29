/* ============================================================
   Algorithm Lab — موتور اجرای زنده و گام‌به‌گام الگوریتم‌ها
   اجرا کاملاً بر پایه منطق واقعی JavaScript است و هر گام،
   شکل فعال فلوچارت را هایلایت می‌کند.
   ============================================================ */
'use strict';

window.Runner = (function () {

  /* ---------- ابزار ---------- */
  function clone(v) {
    if (v === null || typeof v !== 'object') return v; /* عدد، رشته، bigint و... */
    if (Array.isArray(v)) return v.map(clone);
    const o = {};
    for (const k in v) o[k] = clone(v[k]);
    return o;
  }

  function parseFieldValue(field, raw) {
    const s = String(raw == null ? '' : raw);
    if (field.type === 'array') {
      const parts = s.replace(/٫/g, '.').split(/[,،;\s]+/).filter(x => x.trim() !== '');
      if (parts.length === 0) return { err: 'حداقل یک عدد وارد کنید.' };
      if (field.minLen && parts.length < field.minLen) return { err: 'حداقل ' + field.minLen + ' عدد لازم است.' };
      if (field.maxLen && parts.length > field.maxLen) return { err: 'حداکثر ' + field.maxLen + ' عدد مجاز است.' };
      const nums = [];
      for (const p of parts) {
        const v = Number(p.replace(/[۰-۹]/g, d => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))));
        if (!Number.isFinite(v)) return { err: '«' + p + '» عدد معتبری نیست.' };
        nums.push(v);
      }
      return { val: nums };
    }
    let t = s.trim()
      .replace(/[۰-۹]/g, d => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
      .replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
      .replace(/٫/g, '.');
    if (t === '') return { err: 'این مقدار لازم است.' };
    const v = Number(t);
    if (!Number.isFinite(v)) return { err: 'باید عدد وارد کنید.' };
    if (field.type === 'int') {
      if (!Number.isInteger(v)) return { err: 'باید عدد صحیح وارد کنید.' };
      if (field.min !== undefined && v < field.min) return { err: 'حداقل مقدار مجاز: ' + field.min };
      if (field.max !== undefined && v > field.max) return { err: 'حداکثر مقدار مجاز: ' + field.max };
    }
    return { val: v };
  }

  /* ---------- قالب کمکی دکمه‌ها ---------- */
  const ICONS = {
    play: '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M8 5.14v13.72c0 .8.87 1.3 1.56.88l11-6.86a1.04 1.04 0 0 0 0-1.76l-11-6.86A1.04 1.04 0 0 0 8 5.14z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>',
    next: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
    prev: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>',
    restart: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg>',
    flag: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 21V4"/><path d="M4 4h12l-2.5 4L16 12H4"/></svg>',
    term: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 4l7 8-7 8"/><path d="M13 20h7"/></svg>',
    gear: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v3M12 18.2v3M4.8 12h-3M22.2 12h-3M6.5 6.5L4.3 4.3M19.7 19.7l-2.2-2.2M17.5 6.5l2.2-2.2M4.3 19.7l2.2-2.2"/></svg>'
  };

  /* ---------- ساخت رابط اجرا ---------- */
  function mount(el, alg, hooks) {
    hooks = hooks || {};
    const fa = window.AppHelpers.fa;
    const fmtNum = window.AppHelpers.fmtNum;
    const fmtBigInt = window.AppHelpers.fmtBigInt;

    let st = null, cur = null, finished = false, history = [], stepNo = 0;
    let vals = null, playing = false, timer = null, speed = 850;
    let vizCache = {};
    let destroy = false;

    /* ---- ساخت HTML ---- */
    const fieldsHtml = alg.fields.map(f =>
      '<div class="field" data-field="' + f.k + '">' +
      '<label for="rf-' + f.k + '">' + f.label + '</label>' +
      '<input id="rf-' + f.k + '" type="text" placeholder="' + (f.ph || '') + '" ' +
      'inputmode="' + (f.type === 'array' ? 'text' : 'decimal') + '" autocomplete="off">' +
      '<div class="err-msg"></div></div>'
    ).join('');

    el.innerHTML =
      '<div class="runner-head">' +
      '<h2>' + ICONS.gear + 'محیط اجرای مرحله‌به‌مرحله</h2>' +
      '<span class="status-badge status-idle" data-status><i></i><span>آماده اجرا</span></span>' +
      '<span class="runner-stepno" data-stepno></span>' +
      '</div>' +
      '<div class="run-form">' + fieldsHtml + '</div>' +
      '<div class="run-start-row">' +
      '<button type="button" class="btn btn-primary" data-act="start">' + ICONS.play + 'شروع اجرا</button>' +
      '<div class="run-error" data-runerr></div>' +
      '</div>' +
      '<div class="run-controls">' +
      '<button type="button" class="btn btn-ghost btn-sm" data-act="prev" disabled>' + ICONS.prev + 'مرحله قبل</button>' +
      '<button type="button" class="btn btn-ghost btn-sm" data-act="next" disabled>' + ICONS.next + 'مرحله بعد</button>' +
      '<button type="button" class="btn btn-ghost btn-sm" data-act="play" disabled>' + ICONS.play + 'پخش خودکار</button>' +
      '<button type="button" class="btn btn-ghost btn-sm" data-act="restart" disabled>' + ICONS.restart + 'اجرای مجدد</button>' +
      '<select class="speed-sel" data-speed aria-label="سرعت اجرای خودکار">' +
      '<option value="1400">آهسته</option><option value="850" selected>معمول</option><option value="450">سریع</option>' +
      '</select>' +
      '</div>' +
      '<div class="run-status">' +
      '<div class="step-ic">' + ICONS.flag + '</div>' +
      '<div class="run-status-txt"><h4 data-nodetitle>برای شروع، ورودی‌ها را وارد و «شروع اجرا» را بزنید</h4>' +
      '<p data-nodedesc>در هر گام، شکل فعال در فلوچارت بالا هایلایت می‌شود و توضیح کامل آن اینجا نمایش داده می‌شود.</p>' +
      '<p class="dyn" data-nodedyn style="display:none"></p></div>' +
      '</div>' +
      '<div class="run-viz">' +
      '<div class="vars-chips" data-vars></div>' +
      '<div class="viz-box" data-viz></div>' +
      '<div class="out-console"><h5>' + ICONS.term + 'خروجی الگوریتم</h5><div data-out><div class="out-empty">هنوز خروجی‌ای تولید نشده است…</div></div></div>' +
      '</div>';

    const q = (sel) => el.querySelector(sel);
    const statusEl = q('[data-status]');
    const stepNoEl = q('[data-stepno]');
    const runErr = q('[data-runerr]');
    const nodeTitle = q('[data-nodetitle]');
    const nodeDesc = q('[data-nodedesc]');
    const nodeDyn = q('[data-nodedyn]');
    const varsEl = q('[data-vars]');
    const vizEl = q('[data-viz]');
    const outEl = q('[data-out]');
    const btns = {
      prev: q('[data-act="prev"]'), next: q('[data-act="next"]'),
      play: q('[data-act="play"]'), restart: q('[data-act="restart"]'),
      start: q('[data-act="start"]')
    };
    const speedSel = q('[data-speed]');
    speedSel.addEventListener('change', () => {
      speed = Number(speedSel.value);
      if (playing) { stopPlay(); startPlay(); }
    });

    /* ---- وضعیت و رندر ---- */
    function setStatus(kind, text) {
      const map = { idle: 'status-idle', run: 'status-run', pause: 'status-pause', done: 'status-done', err: 'status-err' };
      statusEl.className = 'status-badge ' + map[kind];
      statusEl.querySelector('span').textContent = text;
    }

    function setInputsEnabled(on) {
      el.querySelectorAll('.field input').forEach(inp => { inp.disabled = !on; });
    }

    function fmtVal(v) {
      if (typeof v === 'bigint') return fmtBigInt(v);
      if (typeof v === 'number') return fmtNum(v);
      return String(v);
    }

    function renderVars() {
      if (!st) { varsEl.innerHTML = ''; return; }
      const chips = (alg.varsMeta || []).filter(m => st.vars[m.k] !== null && st.vars[m.k] !== undefined)
        .map(m => '<span class="var-chip"><span class="k">' + m.label + ':</span><b>' + fmtVal(st.vars[m.k]) + '</b></span>');
      varsEl.innerHTML = chips.join('');
    }

    function renderOut() {
      if (!st || !st.out.length) { outEl.innerHTML = '<div class="out-empty">هنوز خروجی‌ای تولید نشده است…</div>'; return; }
      outEl.innerHTML = st.out.map((line, i) => {
        const isErr = typeof line === 'object';
        const msg = isErr ? line.msg : line;
        return '<div class="out-line' + (isErr ? ' err' : '') + '"><span class="no">' + fa(String(i + 1)) + '</span>' + msg + '</div>';
      }).join('');
      outEl.scrollTop = outEl.scrollHeight;
    }

    function renderViz() {
      if (!st) { vizEl.innerHTML = ''; vizCache = {}; return; }
      if (alg.viz) {
        try { alg.viz(st, vizEl, vizCache); } catch (e) { /* خطای ترسیم نباید اجرا را متوقف کند */ }
      }
    }

    function renderStep() {
      if (!st || !cur) return;
      const node = alg.chart.nodes.find(n => n.id === cur);
      if (!node) return;
      nodeTitle.textContent = node.title;
      nodeDesc.textContent = node.desc;
      let dynHtml = '';
      if (alg.dyn && alg.dyn[cur]) {
        try {
          const t = alg.dyn[cur](st);
          if (t) dynHtml = t;
        } catch (e) { dynHtml = ''; }
      }
      if (dynHtml) { nodeDyn.textContent = dynHtml; nodeDyn.style.display = 'block'; }
      else nodeDyn.style.display = 'none';
      stepNoEl.textContent = 'گام ' + fa(String(stepNo));
      if (hooks.onActive) hooks.onActive(cur);
    }

    function refreshButtons() {
      btns.prev.disabled = history.length === 0;
      btns.next.disabled = finished || !cur;
      btns.play.disabled = finished || !cur;
      btns.restart.disabled = !st;
      btns.start.disabled = !!st && !finished;
    }

    function renderAll() {
      renderVars(); renderOut(); renderViz(); renderStep(); refreshButtons();
    }

    /* ---- اجرا ---- */
    function nextOf(nodeId) {
      const node = alg.chart.nodes.find(n => n.id === nodeId);
      let nextId = null;
      if (node.type === 'decision' && alg.decide && alg.decide[nodeId]) {
        const yes = alg.decide[nodeId](st);
        const cand = alg.chart.edges.filter(e => e.f === nodeId);
        const pick = cand.find(e => (e.l === 'بله') === yes) || cand[0];
        nextId = pick ? pick.t : null;
      } else {
        const e = alg.chart.edges.find(x => x.f === nodeId);
        nextId = e ? e.t : null;
      }
      return nextId;
    }

    function execCurrent() {
      if (alg.exec && alg.exec[cur]) {
        try { alg.exec[cur](st, vals); } catch (e) { /* ادامه اجرا */ }
      }
    }

    function showFinished() {
      finished = true;
      stopPlay();
      setInputsEnabled(true);
      setStatus('done', 'پایان یافت');
      nodeTitle.textContent = 'پایان الگوریتم';
      nodeDesc.textContent = 'تمام گام‌ها با موفقیت اجرا شدند و همه مسیرها به نقطه پایان رسیدند.';
      nodeDyn.style.display = 'none';
      stepNoEl.textContent = 'گام ' + fa(String(stepNo));
      if (hooks.onActive) hooks.onActive(cur);
      renderVars(); renderOut(); renderViz(); refreshButtons();
      if (hooks.onFinish) hooks.onFinish();
    }

    function next() {
      if (!st || finished || !cur) return;
      history.push({ cur: cur, st: clone(st), stepNo: stepNo });
      const node = alg.chart.nodes.find(n => n.id === cur);
      const nxt = node.type === 'end' ? null : nextOf(cur);
      if (!nxt) return;
      cur = nxt;
      stepNo++;
      execCurrent();
      const node2 = alg.chart.nodes.find(n => n.id === cur);
      if (node2 && node2.type === 'end') { showFinished(); return; }
      setStatus(playing ? 'run' : 'pause', playing ? 'در حال اجرا' : 'متوقف');
      renderAll();
    }

    function prev() {
      if (!history.length) return;
      stopPlay();
      const snap = history.pop();
      cur = snap.cur; st = snap.st; stepNo = snap.stepNo;
      finished = false;
      vizCache = {}; vizEl.innerHTML = '';
      setStatus('pause', 'متوقف');
      renderAll();
    }

    function startPlay() {
      if (finished || !cur) return;
      playing = true;
      btns.play.innerHTML = ICONS.pause + 'توقف';
      setStatus('run', 'در حال اجرا');
      timer = setInterval(() => {
        if (finished || destroy) { stopPlay(); return; }
        next();
        if (finished) stopPlay();
      }, speed);
    }

    function stopPlay() {
      playing = false;
      if (timer) { clearInterval(timer); timer = null; }
      btns.play.innerHTML = ICONS.play + 'پخش خودکار';
      if (st && !finished) setStatus('pause', 'متوقف');
    }

    function start() {
      /* اعتبارسنجی ورودی‌ها */
      let ok = true;
      vals = {};
      el.querySelectorAll('.field').forEach(f => f.classList.remove('invalid'));
      let firstErr = '';
      for (const f of alg.fields) {
        const wrap = el.querySelector('.field[data-field="' + f.k + '"]');
        const inp = wrap.querySelector('input');
        const res = parseFieldValue(f, inp.value);
        if (res.err) {
          ok = false;
          wrap.classList.add('invalid');
          wrap.querySelector('.err-msg').textContent = res.err;
          if (!firstErr) firstErr = f.label + ': ' + res.err;
        } else vals[f.k] = res.val;
      }
      if (ok && alg.checkExtra) {
        const extra = alg.checkExtra(vals);
        if (extra) { ok = false; firstErr = extra; }
      }
      if (!ok) {
        runErr.textContent = firstErr;
        runErr.classList.add('show');
        setStatus('err', 'ورودی نامعتبر');
        return;
      }
      runErr.classList.remove('show');
      setInputsEnabled(false);

      stopPlay();
      st = alg.init(vals);
      if (!st.vars) st.vars = {};
      cur = (alg.chart.nodes.find(n => n.type === 'start') || {}).id || null;
      finished = false; history = []; stepNo = 1;
      execCurrent();
      vizCache = {}; vizEl.innerHTML = '';
      setStatus('pause', 'متوقف');
      renderAll();
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    function restart() {
      if (!vals) return;
      setInputsEnabled(false);
      stopPlay();
      st = alg.init(vals);
      if (!st.vars) st.vars = {};
      cur = (alg.chart.nodes.find(n => n.type === 'start') || {}).id || null;
      finished = false; history = []; stepNo = 1;
      execCurrent();
      vizCache = {}; vizEl.innerHTML = '';
      setStatus('pause', 'متوقف');
      renderAll();
    }

    btns.start.addEventListener('click', start);
    btns.restart.addEventListener('click', restart);
    btns.next.addEventListener('click', () => { stopPlay(); next(); });
    btns.prev.addEventListener('click', prev);
    btns.play.addEventListener('click', () => { if (playing) stopPlay(); else startPlay(); });

    return {
      destroy() { destroy = true; stopPlay(); }
    };
  }

  return { mount: mount };
})();
