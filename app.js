/* ============================================================
   Algorithm Lab — منطق اصلی برنامه
   روتر، صفحه اصلی، صفحه الگوریتم، نمادها، راهنما، تم و پیشرفت
   ============================================================ */
'use strict';

/* ---------- ابزارهای مشترک ---------- */
window.AppHelpers = (function () {
  const FA = ['۰','۱','۲','۳','۴','۵','۶','۷','۸','۹'];
  function fa(input) { return String(input).replace(/[0-9]/g, d => FA[+d]); }
  function fmtNum(n) {
    if (typeof n === 'bigint') return fmtBigInt(n);
    if (n === null || n === undefined || Number.isNaN(n)) return '—';
    if (!Number.isFinite(n)) return 'بی‌نهایت';
    const neg = n < 0;
    const abs = Math.abs(n);
    let s = Number.isInteger(abs) ? String(abs) : String(Math.round(abs * 100) / 100);
    s = s.replace(/\B(?=(\d{3})+(?!\d))/g, '٬');
    return (neg ? '−' : '') + fa(s);
  }
  function fmtBigInt(b) {
    const neg = b < 0n;
    let s = (neg ? -b : b).toString();
    s = s.replace(/\B(?=(\d{3})+(?!\d))/g, '٬');
    return (neg ? '−' : '') + fa(s);
  }
  return { fa: fa, fmtNum: fmtNum, fmtBigInt: fmtBigInt };
})();

window.App = (function () {
  const { fa, fmtNum, fmtBigInt } = window.AppHelpers;
  const DATA = window.ALG_DATA;
  let runnerApi = null;

  /* ---------- ذخیره‌سازی محلی ---------- */
  const Store = {
    get(k, def) { try { const v = localStorage.getItem('algLab.' + k); return v ? JSON.parse(v) : def; } catch (e) { return def; } },
    set(k, v) { try { localStorage.setItem('algLab.' + k, JSON.stringify(v)); } catch (e) {} }
  };
  const getFavs = () => Store.get('favs', []);
  const getVisited = () => Store.get('visited', []);
  const getCompleted = () => Store.get('completed', []);
  function toggleFav(id) {
    const f = getFavs();
    const i = f.indexOf(id);
    if (i >= 0) f.splice(i, 1); else f.push(id);
    Store.set('favs', f);
    return f.includes(id);
  }
  function markVisited(id) {
    const v = getVisited();
    if (!v.includes(id)) { v.push(id); Store.set('visited', v); }
  }
  function markCompleted(id) {
    const c = getCompleted();
    if (!c.includes(id)) { c.push(id); Store.set('completed', c); }
  }

  /* ---------- توست ---------- */
  let toastTimer = null;
  function showToast(msg, type) {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.className = 'toast show' + (type ? ' ' + type : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.className = 'toast' + (type ? ' ' + type : ''); }, 3200);
  }

  /* ---------- آیکون‌ها ---------- */
  function icon(name, size) {
    size = size || 18;
    const P = {
      layers: '<path d="M12 3 2 8.5 12 14l10-5.5z"/><path d="M2 15.5 12 21l10-5.5"/>',
      shapes: '<circle cx="7" cy="7" r="3.4"/><rect x="13.6" y="3.6" width="6.8" height="6.8" rx="1.4"/><path d="M7 14.6l3.4 5.8H3.6z"/>',
      signal: '<path d="M4 20v-5M10 20V9M16 20V4M22 20h-20"/>',
      play: '<path d="M7 4.8v14.4c0 .9 1 1.5 1.8 1L20 13a1.2 1.2 0 0 0 0-2L8.8 3.8c-.8-.5-1.8.1-1.8 1z"/>',
      search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
      star: '<path d="M12 3.6l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.5 9.8l5.9-.9z"/>',
      sun: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5 5l1.7 1.7M17.3 17.3 19 19M19 5l-1.7 1.7M6.7 17.3 5 19"/>',
      moon: '<path d="M20.5 14.2A8.6 8.6 0 1 1 9.8 3.5a7 7 0 0 0 10.7 10.7z"/>',
      bulb: '<path d="M9.5 18h5M10.2 21h3.6M12 3a6.3 6.3 0 0 0-3.6 11.5c.7.5 1.1 1.2 1.1 2v.5h5v-.5c0-.8.4-1.5 1.1-2A6.3 6.3 0 0 0 12 3z"/>',
      target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
      book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5V5.5M8 7.5h8M8 11h6"/>',
      check: '<path d="M4.5 12.5l5 5 10-11"/>',
      info: '<circle cx="12" cy="12" r="9"/><path d="M12 8.2v.2M12 11.5v5"/>',
      arrowL: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
      arrowR: '<path d="M5 12h14M13 6l6 6-6 6"/>',
      home: '<path d="M4 11.5 12 4l8 7.5"/><path d="M6 10v10h12V10"/>',
      zoomIn: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5M11 8.2v5.6M8.2 11h5.6"/>',
      zoomOut: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5M8.2 11h5.6"/>',
      fit: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
      grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>'
    };
    const stroke = name === 'play' ? 'fill="currentColor" stroke="none"' : 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
    return '<svg viewBox="0 0 24 24" width="' + size + '" height="' + size + '" ' + stroke + '>' + (P[name] || '') + '</svg>';
  }

  /* ---------- آیکون اختصاصی الگوریتم‌ها ---------- */
  function algIcon(name, size) {
    size = size || 22;
    const head = '<svg fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="' + size + '" height="' + size + '" viewBox="0 0 24 24">';
    const map = {
      plus: '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
      split: '<path d="M12 4v4M12 8l-5 5M12 8l5 5"/><circle cx="6" cy="17.5" r="2.6"/><circle cx="18" cy="17.5" r="2.6"/>',
      avg: '<path d="M4 20h16M7 20v-6M12 20V9M17 20V4"/><circle cx="7" cy="11.5" r="2.4"/><circle cx="12" cy="6.5" r="2.4"/><circle cx="17" cy="11.5" r="2.4"/>',
      max: '<path d="M4 20h16"/><path d="M6 16h3V9H6zM10.5 16h3V6h-3zM15 16h3v-4h-3z"/><path d="M17 5.5 19 3.5l2 2"/>',
      mult: '<path d="M6 5v14M6 5h5a3.5 3.5 0 0 1 0 7H6M6 12h6a3.5 3.5 0 0 1 0 7H6"/><path d="M18 4l4 4M22 4l-4 4"/>',
      shield: '<path d="M12 3l7 3v5.5c0 4.6-3 7.9-7 9.5-4-1.6-7-4.9-7-9.5V6z"/><circle cx="12" cy="10" r="1.6"/><path d="M12 11.6V15"/>',
      steps: '<path d="M4 20h4v-4h4v-4h4V8h4"/><circle cx="6" cy="9" r="1.8"/><circle cx="10" cy="5.5" r="1.8"/>',
      bars: '<path d="M5 20V14M10 20v-9M15 20V7M20 20V4"/><path d="M4 12l4-4 4 2 5-6"/>',
      search: '<rect x="3" y="7" width="5" height="4" rx="1"/><rect x="10" y="7" width="5" height="4" rx="1"/><rect x="17" y="7" width="4" height="4" rx="1"/><circle cx="12" cy="17.5" r="4"/><path d="M15.2 14.3 18 11.5"/>',
      venn: '<circle cx="9.5" cy="12" r="5.5"/><circle cx="14.5" cy="12" r="5.5"/>'
    };
    return head + (map[name] || map.plus) + '</svg>';
  }

  /* ---------- SVG فلوچارت تزئینی پس‌زمینه Hero ---------- */
  function heroSvg() {
    const n = (x, y, r) => '<circle class="hnode" cx="' + x + '" cy="' + y + '" r="' + r + '" fill="none" stroke="var(--pri-strong)" stroke-width="1.6" style="animation-delay:' + (x % 5) + 's"/>';
    const b = (x, y, w, h, d) => '<rect class="hnode" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="7" fill="none" stroke="var(--blue)" stroke-width="1.6" style="animation-delay:' + (d || 1) + 's"/>';
    const dm = (x, y, w, h, d) => '<polygon class="hnode" points="' + x + ',' + (y - h / 2) + ' ' + (x + w / 2) + ',' + y + ' ' + x + ',' + (y + h / 2) + ' ' + (x - w / 2) + ',' + y + '" fill="none" stroke="var(--warn)" stroke-width="1.6" style="animation-delay:' + (d || 2) + 's"/>';
    const p = (dstr) => '<path class="hedge" d="' + dstr + '"/>';
    let s = '<svg viewBox="0 0 1200 420" preserveAspectRatio="xMidYMid slice">';
    s += p('M180 80 V160 H300 V190');
    s += p('M340 230 H480 V300');
    s += p('M600 340 H760 V260');
    s += p('M820 220 H960 V150');
    s += p('M1000 110 H1120 V240');
    s += p('M700 200 V120 H900');
    s += p('M420 90 H620 V40');
    s += n(180, 60, 20) + n(700, 220, 16) + n(620, 40, 14) + n(960, 130, 22);
    s += b(240, 190, 100, 44, 0) + b(520, 300, 80, 40, 2) + b(1040, 240, 92, 44, 1);
    s += dm(340, 210, 90, 60, 1) + dm(820, 240, 96, 64, 3) + dm(1120, 300, 80, 56, 2);
    s += '<polygon class="hnode" points="300,385 390,385 375,415 285,415" fill="none" stroke="var(--ok)" stroke-width="1.6"/>';
    s += '<polygon class="hnode" points="880,30 960,30 948,58 868,58" fill="none" stroke="var(--ok)" stroke-width="1.6" style="animation-delay:2s"/>';
    s += '</svg>';
    return s;
  }

  /* ---------- SVG کوچک نمادها ---------- */
  function shapeArt(kind, cls) {
    cls = cls || '';
    if (kind === 'ellipse') return '<svg viewBox="0 0 110 64"><ellipse class="fc-shape st-term ' + cls + '" cx="55" cy="32" rx="46" ry="21"/></svg>';
    if (kind === 'process') return '<svg viewBox="0 0 110 64"><rect class="fc-shape st-proc ' + cls + '" x="16" y="14" width="78" height="36" rx="7"/></svg>';
    if (kind === 'decision') return '<svg viewBox="0 0 110 64"><polygon class="fc-shape st-dec ' + cls + '" points="55,6 100,32 55,58 10,32"/></svg>';
    return '<svg viewBox="0 0 110 64"><polygon class="fc-shape st-io ' + cls + '" points="26,14 96,14 84,50 14,50"/></svg>';
  }

  /* =====================================================
     صفحه اصلی
     ===================================================== */
  function renderHome(app) {
    const favs = getFavs(), completed = getCompleted(), visited = getVisited();
    const D = DATA.DIFF;

    app.innerHTML =
      '<div class="view">' +
      '<section class="hero"><div class="hero-bg"><div class="blob b1"></div><div class="blob b2"></div><div class="hero-fc">' + heroSvg() + '</div></div>' +
      '<div class="container hero-in">' +
      '<div class="hero-txt">' +
      '<span class="hero-kicker"><span class="dot"></span>آزمایشگاه تعاملی الگوریتم</span>' +
      '<h1>دنیای <span class="grad">الگوریتم‌ها</span> را کشف کن</h1>' +
      '<p class="lead">از اولین قدم‌های حل مسئله تا الگوریتم‌های پیچیده، با تجربه‌ای تعاملی و جذاب یاد بگیر. روی فلوچارت کلیک کن، ورودی دلخواهت را بده و اجرای الگوریتم را گام‌به‌گام ببین.</p>' +
      '<div class="hero-cta">' +
      '<a class="btn btn-primary" href="#/algorithm/sum-two">' + icon('play', 17) + 'شروع یادگیری</a>' +
      '<a class="btn btn-ghost" href="#algorithms-section" data-scroll="algorithms">' + icon('grid', 17) + 'مشاهده الگوریتم‌ها</a>' +
      '</div>' +
      '<div class="hero-badges"><span>بدون نیاز به نصب</span><span>کاملاً تعاملی</span><span>مناسب دانش‌آموزان</span></div>' +
      '</div>' +
      '<div class="hero-visual"><div class="lab-card">' +
      '<div class="lab-head"><span class="lab-title">' + icon('grid', 13) + 'فلوچارت زنده — تشخیص زوج و فرد</span><span class="lab-dots"><i></i><i></i><i></i></span></div>' +
      labMiniSvg() +
      '</div></div>' +
      '</div></section>' +

      '<section class="section"><div class="container">' +
      '<div class="stats-grid reveal">' +
      statCard('layers', '', '۱۰', 'الگوریتم آموزشی') +
      statCard('shapes', 'blue', '۴', 'نماد اصلی فلوچارت') +
      statCard('signal', 'warn', '۳', 'سطح دشواری') +
      statCard('play', 'ok', '', 'آموزش تعاملی مرحله‌به‌مرحله') +
      '</div>' +
      '<div class="progress-card reveal" style="margin-top:16px">' +
      '<div class="progress-info"><h3>' + icon('target', 17) + 'نوار پیشرفت یادگیری</h3>' +
      '<p>' + fa(String(completed.length)) + ' الگوریتم از ۱۰ الگوریتم را کامل اجرا کرده‌ای' + (visited.length ? ' و ' + fa(String(visited.length)) + ' الگوریتم را هم بازدید کرده‌ای.' : '.') + '</p>' +
      '<div class="progress-bar"><div class="progress-fill" data-progress-fill style="width:' + (completed.length / DATA.algos.length * 100) + '%"></div></div>' +
      '</div>' +
      '<a class="btn btn-primary" href="#/algorithm/' + nextAlgId(completed) + '">ادامه یادگیری' + icon('arrowL', 16) + '</a>' +
      '</div>' +
      '</div></section>' +

      '<section class="section" id="algorithms-section"><div class="container">' +
      '<div class="sec-head reveal"><span class="sec-kicker">فهرست کامل</span><h2>ده الگوریتم آموزشی</h2>' +
      '<p>از ساده به پیچیده مرتب شده‌اند؛ جست‌وجو کن، فیلتر کن و با کلیک روی هر کارت وارد آزمایشگاه آن الگوریتم شو.</p></div>' +
      '<div class="filters reveal">' +
      '<div class="search-box">' + icon('search', 17) + '<input type="text" id="algSearch" placeholder="جست‌وجوی الگوریتم…"></div>' +
      '<div class="chips" id="diffChips">' +
      '<button class="chip active" data-diff="0">همه</button>' +
      '<button class="chip" data-diff="1">مقدماتی</button>' +
      '<button class="chip" data-diff="2">متوسط</button>' +
      '<button class="chip" data-diff="3">پیشرفته</button>' +
      '<button class="chip fav-chip" data-favonly>علاقه‌مندی‌ها</button>' +
      '</div></div>' +
      '<div class="alg-grid" id="algGrid"></div>' +
      '</div></section>' +

      '<section class="section"><div class="container">' +
      '<div class="sec-head reveal"><span class="sec-kicker">زبان مشترک الگوریتم‌ها</span><h2>نمادهای اصلی فلوچارت</h2>' +
      '<p>چهار شکل استاندارد که همه الگوریتم‌های دنیا با آن‌ها رسم می‌شوند.</p></div>' +
      '<div class="sym-mini-grid reveal">' +
      DATA.symbols.map(s =>
        '<a class="sym-mini" href="#/symbols">' + shapeArt(s.shape === 'ellipse' ? 'ellipse' : s.shape) + '<strong>' + s.name + '</strong><span>' + s.usage.split('؛')[0].split(' (')[0] + '</span></a>'
      ).join('') +
      '</div></div></section>' +
      '</div>';

    /* --- کارت‌ها --- */
    const grid = document.getElementById('algGrid');
    let diffFilter = 0, favOnly = false, query = '';
    function renderGrid() {
      const favsNow = getFavs();
      const q = query.trim();
      const list = DATA.algos.filter(a => {
        if (diffFilter && a.diff !== diffFilter) return false;
        if (favOnly && !favsNow.includes(a.id)) return false;
        if (q && !(a.name.includes(q) || a.short.includes(q))) return false;
        return true;
      });
      if (!list.length) {
        grid.innerHTML = '<div class="empty-state">' + icon('search', 34) + '<p>الگوریتمی با این مشخصات پیدا نشد؛ عبارت جست‌وجو یا فیلتر را تغییر بده.</p></div>';
        return;
      }
      grid.innerHTML = list.map((a, i) =>
        '<article class="alg-card" style="animation-delay:' + (i * 0.05) + 's">' +
        (completed.includes(a.id) ? '<span class="done-dot" title="کامل اجرا شده"></span>' : '') +
        '<div class="alg-card-top">' +
        '<span class="alg-num">' + fa(String(a.num).padStart(2, '0')) + '</span>' +
        '<span class="alg-icon">' + algIcon(a.icon) + '</span>' +
        '<div class="alg-card-top-txt"><h3>' + a.name + '</h3></div>' +
        '<button class="fav-btn' + (favsNow.includes(a.id) ? ' active' : '') + '" data-fav="' + a.id + '" aria-label="افزودن به علاقه‌مندی‌ها" title="علاقه‌مندی">' + icon('star', 17) + '</button>' +
        '</div>' +
        '<p>' + a.short + '</p>' +
        '<div class="alg-card-foot">' +
        '<span class="diff-chip diff-' + a.diff + '"><i></i>' + D[a.diff].label + '</span>' +
        '<a class="btn btn-ghost btn-sm" href="#/algorithm/' + a.id + '">مشاهده الگوریتم' + icon('arrowL', 14) + '</a>' +
        '</div></article>'
      ).join('');
      grid.querySelectorAll('[data-fav]').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.preventDefault(); e.stopPropagation();
          const id = btn.getAttribute('data-fav');
          const isFav = toggleFav(id);
          btn.classList.toggle('active', isFav);
          showToast(isFav ? 'به علاقه‌مندی‌ها اضافه شد' : 'از علاقه‌مندی‌ها حذف شد', isFav ? 'ok' : '');
          if (favOnly) renderGrid();
        });
      });
    }
    renderGrid();

    document.getElementById('algSearch').addEventListener('input', (e) => { query = e.target.value; renderGrid(); });
    document.getElementById('diffChips').addEventListener('click', (e) => {
      const chip = e.target.closest('.chip');
      if (!chip) return;
      document.querySelectorAll('#diffChips .chip').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      if (chip.hasAttribute('data-favonly')) { favOnly = !favOnly; chip.classList.toggle('active', favOnly); }
      else diffFilter = Number(chip.getAttribute('data-diff'));
      renderGrid();
    });

    afterRender(app);
  }

  function statCard(ic, color, num, label) {
    return '<div class="stat-card"><span class="stat-ic ' + color + '">' + icon(ic, 24) + '</span>' +
      '<div><div class="stat-num">' + num + '</div><div class="stat-lbl">' + label + '</div></div></div>';
  }
  function nextAlgId(completed) {
    const a = DATA.algos.find(x => !completed.includes(x.id));
    return a ? a.id : DATA.algos[0].id;
  }

  function labMiniSvg() {
    return '<svg class="mini" viewBox="0 0 330 210">' +
      '<path class="ledge" d="M165 30 V48"/><path class="ledge" d="M165 92 V108"/><path class="ledge" d="M130 140 H100 V158"/><path class="ledge" d="M200 140 H230 V158"/>' +
      '<path class="ledge" d="M100 200 V186 M100 186 H165 V168" opacity="0"/>' +
      '<ellipse class="lshape lterm" cx="165" cy="22" rx="30" ry="12"/>' +
      '<text class="llbl" x="165" y="26" text-anchor="middle">شروع</text>' +
      '<polygon class="lshape lioo" points="152,48 214,48 206,76 144,76"/>' +
      '<text class="lmini" x="179" y="65" text-anchor="middle">دریافت n</text>' +
      '<polygon class="lshape ldec" points="165,108 205,132 165,156 125,132"/>' +
      '<text class="lmini" x="165" y="129" text-anchor="middle">n ÷ ۲</text>' +
      '<text class="lmini" x="112" y="133" text-anchor="middle">بله</text>' +
      '<text class="lmini" x="222" y="133" text-anchor="middle">خیر</text>' +
      '<polygon class="lshape lioo" points="68,158 132,158 124,186 60,186"/>' +
      '<text class="lmini" x="96" y="175" text-anchor="middle">زوج</text>' +
      '<polygon class="lshape lioo" points="198,158 262,158 254,186 190,186"/>' +
      '<text class="lmini" x="226" y="175" text-anchor="middle">فرد</text>' +
      '<ellipse class="lshape lterm" cx="165" cy="196" rx="28" ry="11"/>' +
      '<text class="llbl" x="165" y="200" text-anchor="middle">پایان</text>' +
      '</svg>';
  }

  function afterRender(app) {
    /* ظاهر شدن هنگام اسکرول */
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('seen'); io.unobserve(en.target); } });
    }, { threshold: 0.12 });
    app.querySelectorAll('.reveal').forEach(el => io.observe(el));
  }

  /* =====================================================
     صفحه اختصاصی الگوریتم
     ===================================================== */
  function relations(alg, node) {
    const nm = {};
    alg.chart.nodes.forEach(n => nm[n.id] = n);
    const ins = alg.chart.edges.filter(e => e.t === node.id);
    const outs = alg.chart.edges.filter(e => e.f === node.id);
    const prevTxt = ins.length
      ? ins.map(e => '«' + nm[e.f].title + '»').join(' یا ')
      : '— (این گام نقطه شروع الگوریتم است)';
    let nextTxt;
    if (!outs.length) nextTxt = '— (این گام آخرین گام اجراست)';
    else if (node.type === 'decision') {
      const yes = outs.find(e => e.l === 'بله');
      const no = outs.find(e => e.l === 'خیر');
      nextTxt = (yes ? 'اگر شرط درست باشد به «' + nm[yes.t].title + '»' : '') +
        (yes && no ? ' و ' : '') +
        (no ? 'اگر نادرست باشد به «' + nm[no.t].title + '» می‌رویم' : '');
    } else nextTxt = 'به «' + nm[outs[0].t].title + '» می‌رویم';
    return { prev: prevTxt, next: nextTxt };
  }

  function renderAlgorithm(app, algId) {
    const alg = DATA.algos.find(a => a.id === algId);
    if (!alg) { location.hash = '#/'; return; }
    markVisited(alg.id);
    const D = DATA.DIFF;
    const idx = DATA.algos.indexOf(alg);
    const prevAlg = DATA.algos[idx - 1];
    const nextAlg = DATA.algos[idx + 1];
    const isFav = getFavs().includes(alg.id);

    app.innerHTML =
      '<div class="view"><div class="container">' +

      '<nav class="crumbs" aria-label="مسیر صفحه"><a href="#/">خانه</a><span class="sep">/</span>' +
      '<a href="#/algorithms">الگوریتم‌ها</a><span class="sep">/</span><span>' + alg.name + '</span></nav>' +

      '<header class="alg-hero">' +
      '<span class="alg-icon">' + algIcon(alg.icon, 28) + '</span>' +
      '<div class="alg-hero-txt"><h1>' + fa(String(alg.num)) + '. ' + alg.name + '</h1>' +
      '<div class="meta"><span class="diff-chip diff-' + alg.diff + '"><i></i>' + D[alg.diff].label + '</span>' +
      '<span class="muted" style="font-size:12.5px;color:var(--mut)">الگوریتم شماره ' + fa(String(alg.num)) + ' از ' + fa('10') + '</span></div></div>' +
      '<div class="alg-hero-actions">' +
      '<button class="icon-btn' + (isFav ? ' active' : '') + '" id="algFavBtn" aria-label="علاقه‌مندی" title="علاقه‌مندی">' + icon('star') + '</button>' +
      '<a class="btn btn-ghost btn-sm" href="#/algorithms">' + icon('arrowR', 15) + 'بازگشت به فهرست</a>' +
      '</div></header>' +

      '<div class="layout-2col">' +
      '<section class="panel"><h2><span class="pic">' + icon('info', 16) + '</span>معرفی مسئله</h2><p>' + alg.intro + '</p></section>' +
      '<section class="panel"><h2><span class="pic">' + icon('bulb', 16) + '</span>مثال از زندگی روزمره</h2>' +
      '<div class="life-example">' + alg.realLife + '</div></section>' +
      '</div>' +

      '<div class="io-row">' +
      '<section class="io-card in"><h3>' + icon('arrowL', 16) + 'ورودی الگوریتم <span class="tag">متوازی‌الأضلاع</span></h3><p>' + alg.inputSpec + '</p></section>' +
      '<section class="io-card out"><h3>' + icon('check', 16) + 'خروجی الگوریتم <span class="tag">متوازی‌الأضلاع</span></h3><p>' + alg.outputSpec + '</p></section>' +
      '</div>' +

      '<section class="panel" style="margin-top:18px"><h2><span class="pic">' + icon('layers', 16) + '</span>توضیح مراحل</h2>' +
      '<ol class="steps-list">' + alg.steps.map(s => '<li>' + s + '</li>').join('') + '</ol></section>' +

      '<section class="fc-section">' +
      '<div class="sec-head"><span class="sec-kicker">قلب پروژه</span><h2>فلوچارت تعاملی</h2>' +
      '<p>روی هر شکل کلیک کن تا توضیح کامل آن مرحله، نوع نماد و ارتباطش با مراحل قبل و بعد نمایش داده شود.</p></div>' +
      '<div class="fc-layout">' +
      '<div class="fc-panel">' +
      '<div class="fc-toolbar">' +
      '<span class="tb-group"><button class="tb-btn" id="fcZoomOut" title="کوچک‌نمایی" aria-label="کوچک‌نمایی">' + icon('zoomOut', 16) + '</button>' +
      '<button class="tb-btn" id="fcZoomIn" title="بزرگ‌نمایی" aria-label="بزرگ‌نمایی">' + icon('zoomIn', 16) + '</button>' +
      '<button class="tb-btn" id="fcFit" title="اندازه مناسب صفحه" aria-label="اندازه مناسب">' + icon('fit', 16) + '</button></span>' +
      '<span class="hint">در موبایل با کشیدن جابه‌جا کن؛ با دکمه‌ها بزرگ‌نمایی کن</span>' +
      '</div>' +
      '<div class="fc-vp" id="fcVp"><div class="fc-stage"><div id="fcBox"></div></div></div>' +
      '</div>' +
      '<aside class="fc-info placeholder" id="fcInfo">' +
      '<span class="ic">' + icon('shapes', 26) + '</span>' +
      '<p>روی هر شکل در فلوچارت کلیک کن تا عنوان مرحله، توضیح ساده، نوع نماد و ارتباط آن با مراحل قبل و بعد اینجا نمایش داده شود.</p>' +
      '</aside>' +
      '</div></section>' +

      '<section class="runner" id="runBox"></section>' +

      '<div class="layout-2col" style="margin-top:18px">' +
      '<section class="panel"><h2><span class="pic">' + icon('target', 16) + '</span>نمونه ورودی و خروجی</h2>' +
      '<table class="samples-table"><thead><tr><th>ورودی</th><th>خروجی</th></tr></thead><tbody>' +
      alg.samples.map(s => '<tr><td><span class="code-pill">' + s.inp + '</span></td><td><b>' + s.out + '</b></td></tr>').join('') +
      '</tbody></table></section>' +
      '<section class="panel"><h2><span class="pic">' + icon('bulb', 16) + '</span>نکته آموزشی</h2>' +
      '<div class="tip-callout" style="margin-top:8px"><span class="ic">' + icon('bulb', 22) + '</span><div><p>' + alg.tip + '</p></div></div></section>' +
      '</div>' +

      '<nav class="pager">' +
      (prevAlg
        ? '<a href="#/algorithm/' + prevAlg.id + '" class="prev"><div class="pg-card"><small>' + icon('arrowR', 13) + 'الگوریتم قبلی</small><strong>' + prevAlg.name + '</strong></div></a>'
        : '<span class="prev disabled" style="flex:1"><div class="pg-card"><small>الگوریتم قبلی</small><strong>—</strong></div></span>') +
      (nextAlg
        ? '<a href="#/algorithm/' + nextAlg.id + '" class="next"><div class="pg-card"><small>الگوریتم بعدی' + icon('arrowL', 13) + '</small><strong>' + nextAlg.name + '</strong></div></a>'
        : '<span class="next disabled" style="flex:1"><div class="pg-card"><small>الگوریتم بعدی</small><strong>—</strong></div></span>') +
      '</nav>' +

      '</div></div>';

    /* --- علاقه‌مندی --- */
    document.getElementById('algFavBtn').addEventListener('click', function () {
      const now = toggleFav(alg.id);
      this.classList.toggle('active', now);
      showToast(now ? 'به علاقه‌مندی‌ها اضافه شد' : 'از علاقه‌مندی‌ها حذف شد', now ? 'ok' : '');
    });

    /* --- فلوچارت --- */
    const fcInfo = document.getElementById('fcInfo');
    function showInfo(node) {
      const shape = DATA.SHAPE_INFO[node.type];
      const rel = relations(alg, node);
      fcInfo.className = 'fc-info';
      fcInfo.innerHTML =
        '<h3>' + node.title + '</h3>' +
        '<span class="shape-tag" style="background:var(--pri-soft);color:var(--pri-strong)">' + icon('shapes', 14) + shape.name + '</span>' +
        '<p class="desc">' + node.desc + '</p>' +
        '<div class="rel">' +
        '<div><strong>نقش نماد:</strong> ' + shape.use + '</div>' +
        '<div><strong>مرحله قبل:</strong> ' + rel.prev + '</div>' +
        '<div><strong>مرحله بعد:</strong> ' + rel.next + '</div>' +
        '</div>';
    }
    const fcApi = window.FC.render(document.getElementById('fcBox'), alg.chart, { onSelect: showInfo });
    document.getElementById('fcZoomIn').addEventListener('click', () => fcApi.zoomIn());
    document.getElementById('fcZoomOut').addEventListener('click', () => fcApi.zoomOut());
    document.getElementById('fcFit').addEventListener('click', () => fcApi.fit());

    /* --- محیط اجرا --- */
    runnerApi = window.Runner.mount(document.getElementById('runBox'), alg, {
      onActive: (id) => { if (fcApi) fcApi.setActive(id); },
      onFinish: () => {
        const wasDone = getCompleted().includes(alg.id);
        markCompleted(alg.id);
        showToast(wasDone ? 'اجرای الگوریتم با موفقیت به پایان رسید' : 'عالی! نخستین اجرای کامل این الگوریتم ثبت شد', 'ok');
      }
    });

    afterRender(app);
  }

  /* =====================================================
     صفحه نمادهای فلوچارت
     ===================================================== */
  function renderSymbols(app) {
    app.innerHTML =
      '<div class="view"><div class="container">' +
      '<nav class="crumbs" aria-label="مسیر صفحه"><a href="#/">خانه</a><span class="sep">/</span><span>نمادهای فلوچارت</span></nav>' +
      '<div class="sec-head" style="padding-top:10px"><span class="sec-kicker">مقدمه‌ای بر استاندارد</span><h2>چهار نماد اصلی فلوچارت</h2>' +
      '<p>هر الگوریتم در دنیا، هرچقدر هم پیچیده، با همین چهار شکل استاندارد ترسیم می‌شود. روی هر کارت کلیک کن تا کاربرد، توضیح، مثال واقعی و نمونه استفاده‌اش را ببینی.</p></div>' +
      '<div class="sym-grid">' +
      DATA.symbols.map(s =>
        '<button class="sym-card" data-sym="' + s.id + '">' +
        '<span class="sym-art">' + shapeArt(s.shape === 'ellipse' ? 'ellipse' : s.shape) + '</span>' +
        '<span><h3>' + s.name + '</h3><p>' + s.usage + '</p>' +
        '<span class="more">مشاهده جزئیات' + icon('arrowL', 13) + '</span></span>' +
        '</button>'
      ).join('') +
      '</div>' +
      '<div class="sym-detail" id="symDetail" hidden></div>' +
      '</div></div>';

    document.querySelectorAll('[data-sym]').forEach(card => {
      card.addEventListener('click', () => {
        const sym = DATA.symbols.find(x => x.id === card.getAttribute('data-sym'));
        document.querySelectorAll('[data-sym]').forEach(c => c.classList.remove('active'));
        card.classList.add('active');
        const box = document.getElementById('symDetail');
        box.hidden = false;
        box.innerHTML =
          '<div class="panel"><div class="sym-detail-grid">' +
          '<div class="sym-art">' + shapeArt(sym.shape === 'ellipse' ? 'ellipse' : sym.shape) + '</div>' +
          '<div><h2 style="margin-bottom:6px">' + sym.name + '</h2>' +
          '<ul>' +
          '<li><b>کاربرد:</b><span>' + sym.usage + '</span></li>' +
          '<li><b>توضیح:</b><span>' + sym.desc + '</span></li>' +
          '<li><b>مثال واقعی:</b><span>' + sym.realExample + '</span></li>' +
          '<li><b>نمونه در الگوریتم:</b><span>' + sym.algNote + '</span></li>' +
          '</ul>' +
          '<a class="btn btn-primary btn-sm" style="margin-top:16px" href="#/algorithm/' + sym.algId + '">مشاهده این نماد در فلوچارت واقعی' + icon('arrowL', 14) + '</a>' +
          '</div></div></div>';
        box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    });

    afterRender(app);
  }

  /* =====================================================
     صفحه راهنما
     ===================================================== */
  function renderGuide(app) {
    const steps = [
      ['از فهرست شروع کن', 'در صفحه اصلی، ده الگوریتم از ساده به پیچیده مرتب شده‌اند. با جست‌وجو و فیلتر سطح دشواری، الگوریتم مناسب خودت را پیدا کن و روی کارت آن کلیک کن.'],
      ['مسئله را بشناس', 'در صفحه هر الگوریتم، ابتدا معرفی مسئله و مثال از زندگی روزمره را بخوان؛ وقتی بفهمی مسئله چیست، منطق راه‌حل خیلی طبیعی‌تر به نظر می‌رسد.'],
      ['فلوچارت را لمس کن', 'روی هر شکل فلوچارت کلیک کن تا توضیح کامل آن مرحله نمایش داده شود. شکل‌های مختلف (بیضی، مستطیل، لوزی و متوازی‌الأضلاع) نقش‌های متفاوتی دارند.'],
      ['اجرای زنده را تجربه کن', 'در محیط اجرا، ورودی دلخواهت را وارد کن و با دکمه‌های «مرحله بعد» و «پخش خودکار»، اجرای واقعی الگوریتم را گام‌به‌گام تماشا کن؛ متغیرها و خروجی‌ها زنده به‌روز می‌شوند.'],
      ['مسیر یادگیری‌ات را پیگیری کن', 'الگوریتم‌های موردعلاقه‌ات را ستاره‌دار کن؛ وقتی یک الگوریتم را کامل اجرا کنی، در نوار پیشرفت یادگیری ثبت می‌شود و دفعه بعد از همان‌جا ادامه می‌دهی.']
    ];
    app.innerHTML =
      '<div class="view"><div class="container">' +
      '<nav class="crumbs" aria-label="مسیر صفحه"><a href="#/">خانه</a><span class="sep">/</span><span>راهنمای استفاده</span></nav>' +
      '<div class="sec-head" style="padding-top:10px"><span class="sec-kicker">پنج قدم تا تسلط</span><h2>راهنمای استفاده از سایت</h2>' +
      '<p>حتی اگر هیچ آشنایی قبلی با الگوریتم نداری، همین ترتیب را دنبال کن؛ همه‌چیز با کلیک و تماشا پیش می‌رود.</p></div>' +
      '<div class="guide-grid">' +
      steps.map((s, i) =>
        '<div class="guide-card"><span class="gn">' + fa(String(i + 1)) + '</span><h3>' + s[0] + '</h3><p>' + s[1] + '</p></div>'
      ).join('') +
      '</div>' +
      '<div class="guide-note">' + icon('info', 20) +
      '<div><strong>چند نکته کاربردی:</strong> در موبایل فلوچارت را با انگشت جابه‌جا کن و با دکمه‌های بزرگ‌نمایی روی آن تمرکز کن. با Ctrl + چرخ ماوس (در دسکتاپ) هم می‌توانی زوم کنی. حالت روشن و تاریک از دکمه بالای صفحه قابل تغییر است؛ انتخاب تو ذخیره می‌شود. اگر ورودی نامعتبر بدهی (مثل عدد اعشاری برای زوج و فرد)، خود سایت با پیام راهنما جلوی خطا را می‌گیرد — امتحانش کن!</div></div>' +
      '<div style="margin-top:18px"><a class="btn btn-ghost" href="#/symbols">' + icon('shapes', 17) + 'آشنایی با نمادهای فلوچارت</a></div>' +
      '</div></div>';
    afterRender(app);
  }

  /* =====================================================
     روتر و راه‌اندازی
     ===================================================== */
  function setNav(key) {
    document.querySelectorAll('[data-nav]').forEach(a => {
      a.classList.toggle('active', a.getAttribute('data-nav') === key);
    });
  }

  function route() {
    if (runnerApi) { runnerApi.destroy(); runnerApi = null; }
    const app = document.getElementById('app');
    const h = location.hash || '#/';
    let key = 'home';
    if (h.indexOf('#/algorithm/') === 0) { renderAlgorithm(app, h.split('/')[2]); key = 'algorithms'; }
    else if (h === '#/symbols') { renderSymbols(app); key = 'symbols'; }
    else if (h === '#/guide') { renderGuide(app); key = 'guide'; }
    else {
      renderHome(app);
      if (h === '#/algorithms') {
        setTimeout(() => {
          const el = document.getElementById('algorithms-section');
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 120);
      } else window.scrollTo(0, 0);
    }
    setNav(key);
  }

  /* ---------- تم ---------- */
  function applyTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    Store.set('theme', t);
    const btn = document.getElementById('themeBtn');
    if (btn) {
      btn.innerHTML = t === 'dark' ? icon('sun') : icon('moon');
      btn.title = t === 'dark' ? 'تغییر به حالت روشن' : 'تغییر به حالت تاریک';
    }
  }

  function init() {
    const savedTheme = Store.get('theme', 'dark');
    applyTheme(savedTheme === 'light' ? 'light' : 'dark');
    document.getElementById('themeBtn').addEventListener('click', () => {
      const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(next);
    });

    /* منوی موبایل */
    const navToggle = document.getElementById('navToggle');
    const mainNav = document.getElementById('mainNav');
    navToggle.addEventListener('click', () => {
      const open = mainNav.classList.toggle('open');
      navToggle.setAttribute('aria-expanded', String(open));
    });
    mainNav.addEventListener('click', (e) => {
      if (e.target.closest('a')) { mainNav.classList.remove('open'); navToggle.setAttribute('aria-expanded', 'false'); }
    });

    /* اسکرول نرم به بخش الگوریتم‌ها */
    document.addEventListener('click', (e) => {
      const el = e.target.closest('[data-scroll]');
      if (!el) return;
      e.preventDefault();
      const target = document.getElementById(el.getAttribute('data-scroll') === 'algorithms' ? 'algorithms-section' : el.getAttribute('data-scroll'));
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    window.addEventListener('hashchange', route);
    route();
  }

  init();

  return { route: route, showToast: showToast, icon: icon, algIcon: algIcon, shapeArt: shapeArt };
})();
