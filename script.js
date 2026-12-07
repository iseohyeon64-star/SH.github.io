/* ==========================================================================
   script.js — 사이트의 "동작"
   --------------------------------------------------------------------------
   목차
   0. 공통 도구 / 0-1. 모션 시스템 (스프링 · 하나의 rAF 루프)
   1. 데이터를 화면에 채우기 (projects.js → HTML)
   2. 인트로 (INITIALIZING ARCHIVE)
   3. 하단 무한 캐러셀 (드래그 · 관성 · 휠 · 스와이프 · 키보드)
   4. 작품 상세 화면 (FLIP 확대 · 마스크 이미지 전환 · 갤러리)
   5. 페이지 전환 & 주소(#about 등) 관리
   6. 커서 라벨 · 좌표 · 시계 등 작은 디테일
   7. 시작!
   ※ 내용(텍스트/이미지)을 바꾸려면 projects.js 를,
     색상/폰트/속도를 바꾸려면 style.css 맨 위 변수를 수정하세요.
   ========================================================================== */
{
  'use strict';

  /* ======================================================================
     0. 공통 도구
     ====================================================================== */
  const D = ARCHIVE;   // projects.js 에 있는 데이터
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const root = document.documentElement;
  const body = document.body;
  const mqReduce = matchMedia('(prefers-reduced-motion: reduce)');
  const reduced = () => mqReduce.matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const pad = (n, l = 3) => String(n).padStart(l, '0');
  // HTML 특수문자 처리 (데이터에 < > 등이 있어도 안전하게)
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // CSS 변수에서 숫자 읽기 (예: --carousel-speed)
  const cssNum = (name, fallback) => {
    const v = parseFloat(getComputedStyle(root).getPropertyValue(name));
    return Number.isFinite(v) ? v : fallback;
  };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  const projects = D.projects;
  const TOTAL = projects.length;
  const byId = new Map(projects.map((p, i) => [p.id, { ...p, index: i }]));
  // 썸네일: thumb 가 없으면 첫 번째 이미지(또는 영상 포스터)를 사용
  const thumbOf = (p) => p.thumb || (p.media.find((m) => m.type === 'image') || {}).src || (p.media[0] || {}).poster || '';
  const visualOf = (m) => (m.type === 'video' ? m.poster : m.src) || '';


  /* ======================================================================
     0-1. 모션 시스템
     ----------------------------------------------------------------------
     · Ticker : 화면을 그리는 루프(requestAnimationFrame)를 하나로 모아서
                여러 움직임이 "같은 프레임"에 계산되게 해요. (따로 노는 현상 방지)
     · spring : 목표값을 향해 부드럽게 따라가는 값. 움직이는 도중에 목표가 바뀌어도
                현재 위치와 속도에서 자연스럽게 방향을 바꿔요. (끊김/튐 방지)
     ====================================================================== */
  const EASE = 'cubic-bezier(.22,1,.36,1)';      // power3.out 계열
  const EASE_IO = 'cubic-bezier(.7,0,.2,1)';     // 이미지 마스크 전환용
  const easeIO = (t) => (t < .5 ? 8 * t ** 4 : 1 - ((-2 * t + 2) ** 4) / 2);

  const Ticker = (() => {
    let jobs = [], running = false, last = 0;
    const remove = (j) => { jobs = jobs.filter((x) => x !== j); };
    function loop(t) {
      const dt = Math.min(0.05, Math.max(0, (t - last) / 1000));
      last = t;
      for (const j of jobs.slice()) if (j.fn(dt, t) === false) remove(j);
      if (jobs.length) requestAnimationFrame(loop);
      else running = false;
    }
    return {
      // order가 작은 것부터 실행 (레이아웃을 바꾸는 쪽 → 위치를 읽는 쪽 순서)
      add(fn, order = 0) {
        const j = { fn, order };
        jobs.push(j);
        jobs.sort((a, b) => a.order - b.order);
        if (!running) { running = true; last = performance.now(); requestAnimationFrame(loop); }
        return () => remove(j);
      },
    };
  })();

  // 임계 감쇠 스프링: 튕기지 않고 목표에 부드럽게 도착
  function spring(initial, onUpdate, omega = 8) {
    let x = initial, v = 0, target = initial, stop = null;
    function step(dt) {
      const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n;
      for (let i = 0; i < n; i++) {
        const a = -omega * omega * (x - target) - 2 * omega * v;
        v += a * h;
        x += v * h;
      }
      if (Math.abs(x - target) < 0.0008 && Math.abs(v) < 0.002) {
        x = target; v = 0; stop = null; onUpdate();
        return false;
      }
      onUpdate();
    }
    return {
      get value() { return x; },
      to(t, instant = false) {
        target = t;
        if (instant || reduced()) {
          x = t; v = 0;
          if (stop) { stop(); stop = null; }
          onUpdate();
          return;
        }
        if (!stop) stop = Ticker.add(step, 0);
      },
    };
  }


  /* ======================================================================
     1. 데이터를 화면에 채우기
     ====================================================================== */
  function fillContent() {
    const o = D.owner;

    $('#logoMark').textContent = o.initials;
    $('#hdrTag').textContent = o.tagline;
    $('#heroTag').textContent = o.tagline;
    $('#heroYear').textContent = o.year;
    $('#heroIntro').textContent = o.intro;
    $('#heroIntroKo').textContent = o.introKo;
    $('#heroField').textContent = o.field;
    $('#heroLoc').textContent = o.location;
    $('#heroTotal').textContent = pad(TOTAL);
    $('#cYear').textContent = o.year;

    // 큰 이름: 줄마다 마스크(span.line) 안에 넣어서 아래→위로 등장
    const name = $('#heroName');
    name.setAttribute('aria-label', o.nameLines.join(' '));
    name.innerHTML = o.nameLines.map((line, i) => {
      const last = i === o.nameLines.length - 1;
      return `<span class="line" style="--n:${i}" aria-hidden="true"><span>${esc(line)}` +
        (i === 0 ? '<sup class="idx">[000]</sup>' : '') +
        (last ? '<span class="cur">.</span>' : '') + '</span></span>';
    }).join('');

    // ABOUT
    const pr = D.profile;
    const now = new Date();
    $('#aDate').textContent = `${now.getFullYear()}.${pad(now.getMonth() + 1, 2)}.${pad(now.getDate(), 2)}`;
    $('#aPhoto').src = pr.photo;
    $('#aPhoto').alt = pr.photoAlt;
    $('#aStatement').textContent = pr.statement;
    $('#aStatementKo').textContent = pr.statementKo;
    $('#aData').innerHTML = pr.data.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('');
    $('#aInterests').innerHTML = pr.interests.map((t) => `<li>${esc(t)}</li>`).join('');
    $('#aPhilo').textContent = pr.philosophy;
    $('#aPhiloKo').textContent = pr.philosophyKo;
    $('#aTools').innerHTML = pr.tools.map((g) =>
      `<div><h3 class="mono">${esc(g.group)}</h3><ul>${g.items.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>`).join('');
    $('#aLog tbody').innerHTML = pr.activities.map((a) =>
      `<tr><td>${esc(a.year)}</td><td>${esc(a.title)}</td><td>${esc(a.type)}</td><td>${esc(a.role)}</td></tr>`).join('');

    // CONTACT
    $('#cLinks').innerHTML = D.contacts.map((c, i) => {
      const external = /^https?:/.test(c.href);
      return `<li class="rv" style="--i:${i + 3}">
        <a href="${esc(c.href)}" ${external ? 'target="_blank" rel="noopener"' : ''}>
          <span class="l-label mono">${pad(i + 1, 2)} — ${esc(c.label)}</span>
          <span class="l-value">${esc(c.value)}</span>
          <span class="l-arrow" aria-hidden="true">↗</span>
        </a>
        ${c.copy ? `<button class="copy mono" type="button" data-copy="${esc(c.value)}">COPY</button>` : ''}
      </li>`;
    }).join('');

    // 바코드 그리기
    $$('[data-barcode]').forEach((el) => drawBarcode(el, el.dataset.barcode));
  }

  // 글자를 2진수로 바꿔서 굵기가 다른 막대로 표현하는 장식용 바코드
  function drawBarcode(el, text) {
    let html = '<i style="width:2px;margin-right:2px"></i><i style="width:1px;margin-right:2px"></i>';
    for (const ch of text) {
      const bits = ch.charCodeAt(0).toString(2).padStart(8, '0');
      for (let i = 0; i < 8; i += 2) {
        const w = bits[i] === '1' ? 2 : 1;
        const g = bits[i + 1] === '1' ? 2 : 1;
        html += `<i style="width:${w}px;margin-right:${g}px"></i>`;
      }
    }
    el.innerHTML = html + '<i style="width:1px;margin-right:2px"></i><i style="width:2px"></i>';
  }


  /* ======================================================================
     2. 인트로 — 최초 1회(브라우저 탭 기준)만 짧게 재생, 클릭/아무 키로 건너뛰기
     ====================================================================== */
  function runIntro(onDone) {
    const intro = $('#intro');
    let seen = false;
    try { seen = sessionStorage.getItem('archive-intro') === '1'; } catch (e) { /* 저장소 사용 불가 시 무시 */ }

    const finish = () => {
      if (finish.done) return;
      finish.done = true;
      try { sessionStorage.setItem('archive-intro', '1'); } catch (e) { }
      intro.classList.add('is-done');
      body.classList.remove('is-intro');
      window.removeEventListener('keydown', onKey);
      setTimeout(() => intro.remove(), 1100);
      onDone();
    };
    const onKey = () => finish();

    if (seen || reduced()) { intro.remove(); body.classList.remove('is-intro'); onDone(); return; }

    const bar = $('#introBar'), pct = $('#introPct'), log = $('#introLog');
    const steps = ['MOUNTING /assets', `INDEXING ${pad(TOTAL)} FILES`, 'READING PROFILE.DAT', 'CALIBRATING GRID', 'READY'];
    const DUR = 1500;   // 인트로 길이(ms)
    const t0 = performance.now();
    const frame = (t) => {
      if (finish.done) return;
      const p = clamp((t - t0) / DUR, 0, 1);
      const e = 1 - Math.pow(1 - p, 3);
      bar.style.width = (e * 100).toFixed(1) + '%';
      pct.textContent = pad(Math.round(e * 100)) + '%';
      log.textContent = steps[Math.min(steps.length - 1, Math.floor(p * steps.length))];
      if (p < 1) requestAnimationFrame(frame);
      else setTimeout(finish, 280);
    };
    requestAnimationFrame(frame);

    $('#introSkip').addEventListener('click', finish);
    intro.addEventListener('click', finish);
    window.addEventListener('keydown', onKey);
  }


  /* ======================================================================
     3. 하단 무한 캐러셀
     ----------------------------------------------------------------------
     원리: 작품 카드를 화면 너비보다 넉넉하게 복제한 뒤, 각 카드의 위치를
     (순서 × 칸 너비 + 이동량)을 전체 길이로 나눈 "나머지"로 계산합니다.
     카드가 왼쪽 밖으로 완전히 나가야 오른쪽 끝으로 옮겨지므로
     화면에서 끊기거나 점프하지 않아요.
     ====================================================================== */
  const Carousel = (() => {
    const strip = $('#strip');
    const track = $('#track');
    const curEl = $('#cur');

    let list = [];        // 현재 필터에 해당하는 작품
    let els = [];         // 화면에 만든 카드(복제 포함)
    let xs = [];          // 각 카드의 현재 x 위치
    let unit = 0;         // 카드 1칸 너비(카드 + 간격)
    let cardW = 0;
    let span = 0;         // 전체 길이
    let pos = 0;          // 이동량
    let vel = 0;          // 관성 속도(px/ms)
    let auto = 0;         // 자동 이동 현재 속도
    let glide = 0;        // 키보드 이동 시 남은 거리
    let lastRendered = NaN;
    let down = false, dragging = false, pointerId = null;
    let sx = 0, lx = 0, samples = [];
    let suppressClick = false;
    let hover = false, focusIn = false, holdUntil = 0, paused = false, hidden = false;
    let onRelease = () => { };
    let hoverId = null, activeId = null, shownId = '';
    let onOpen = () => { };

    // 카드 1개 만들기 (clone = 복제본: 스크린리더/탭 이동에서 제외)
    function makeItem(p, clone) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'c-item';
      b.dataset.id = p.id;
      if (clone) { b.tabIndex = -1; b.setAttribute('aria-hidden', 'true'); }
      else b.setAttribute('aria-label', `${p.id} ${p.category} — ${p.title} 열기`);
      b.innerHTML =
        `<span class="c-media"><img src="${esc(thumbOf(p))}" alt="" width="400" height="300" loading="lazy" decoding="async" draggable="false"></span>` +
        `<span class="c-label mono"><span class="c-id">${esc(p.id)}_${esc(p.category)}</span><span class="c-file">${esc(p.file)}</span></span>`;
      return b;
    }

    function build(items) {
      list = items;
      track.innerHTML = '';
      els = []; xs = [];
      if (!items.length) {
        track.innerHTML = '<p class="empty mono">NO FILES IN THIS CATEGORY</p>';
        return;
      }
      const frag = document.createDocumentFragment();
      items.forEach((p) => { const b = makeItem(p, false); frag.appendChild(b); els.push(b); });
      track.appendChild(frag);
      measure();
      // 화면 너비 + 여유 2칸을 채울 만큼 복제
      const sw = strip.clientWidth || innerWidth;
      const copies = Math.max(2, Math.ceil((sw + unit * 2) / (items.length * unit)));
      const frag2 = document.createDocumentFragment();
      for (let c = 1; c < copies; c++) items.forEach((p) => { const b = makeItem(p, true); frag2.appendChild(b); els.push(b); });
      track.appendChild(frag2);
      span = els.length * unit;
      lastRendered = NaN;
      markActive(activeId);
      render();
    }

    function measure() {
      cardW = els[0] ? els[0].getBoundingClientRect().width : 160;
      const gap = parseFloat(getComputedStyle(strip).getPropertyValue('--thumb-gap')) || 14;
      unit = cardW + gap;
    }

    function render() {
      if (!els.length || pos === lastRendered) return;
      lastRendered = pos;
      for (let k = 0; k < els.length; k++) {
        const x = (((k * unit + pos) % span) + span) % span - unit;
        xs[k] = x;
        els[k].style.transform = `translate3d(${x.toFixed(2)}px,0,0)`;
      }
    }

    const isPaused = () =>
      paused || hidden || hover || focusIn || down || reduced() || document.hidden ||
      body.classList.contains('is-intro') || performance.now() < holdUntil;

    // 매 프레임 실행되는 움직임 계산
    let lastT = performance.now();
    function tick(t) {
      const dt = Math.min(64, t - lastT);
      lastT = t;
      if (els.length && !down) {
        // 키보드 이동
        if (glide) {
          const s = glide * Math.min(1, dt * 0.012);
          pos += s; glide -= s;
          if (Math.abs(glide) < 0.3) { pos += glide; glide = 0; }
        }
        // 드래그 후 관성 (점점 느려짐)
        if (Math.abs(vel) > 0.003) {
          pos += vel * dt;
          vel *= Math.pow(0.945, dt / 16.67);
        } else vel = 0;
        // 자동 이동 (부드럽게 가속/감속)
        const speed = cssNum('--carousel-speed', 26) / 1000;
        const want = isPaused() ? 0 : -speed;
        auto += (want - auto) * Math.min(1, dt * 0.0025);   // 조작이 끝나면 천천히 다시 흘러가기 시작
        if (Math.abs(auto) < 0.0005 && want === 0) auto = 0;
        pos += auto * dt;
        if (span) pos = ((pos % span) + span) % span;   // 숫자가 무한히 커지지 않게
      }
      render();
      updateCount();
      requestAnimationFrame(tick);
    }

    // 하단 "INDEX 003 / 012" 표시
    function updateCount() {
      let id = activeId || hoverId;
      if (!id && els.length) {
        let best = Infinity;
        for (let k = 0; k < els.length; k++) {
          if (xs[k] > -cardW * 0.5 && xs[k] < best) { best = xs[k]; id = els[k].dataset.id; }
        }
      }
      if (id && id !== shownId) { shownId = id; curEl.textContent = id; }
    }

    /* ----- 마우스/터치 드래그 ----- */
    strip.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || !els.length) return;
      down = true; dragging = false; suppressClick = false;
      pointerId = e.pointerId;
      sx = lx = e.clientX;
      vel = 0; glide = 0; samples = [];
    });
    window.addEventListener('pointermove', (e) => {
      if (!down || e.pointerId !== pointerId) return;
      if (!dragging && Math.abs(e.clientX - sx) > 6) {   // 6px 이상 움직여야 드래그로 인정
        dragging = true;
        strip.classList.add('is-dragging');
        try { strip.setPointerCapture(e.pointerId); } catch (err) { }
        pos += e.clientX - sx;
        lx = e.clientX;
        Cursor.mode('drag');
        return;
      }
      if (dragging) {
        const dx = e.clientX - lx;
        pos += dx;
        samples.push({ dx, t: e.timeStamp });
        while (samples.length && e.timeStamp - samples[0].t > 100) samples.shift();
      }
      lx = e.clientX;
    });
    const endDrag = (e) => {
      if (!down || e.pointerId !== pointerId) return;
      down = false;
      if (dragging) {
        suppressClick = true;    // 드래그 직후 클릭(작품 열기)이 실행되지 않게
        const recent = samples.filter((s) => e.timeStamp - s.t < 100);
        if (recent.length > 1 && e.type !== 'pointercancel') {
          const dist = recent.reduce((a, s) => a + s.dx, 0);
          const time = Math.max(16, e.timeStamp - recent[0].t);
          vel = clamp(dist / time, -4, 4);
        }
        strip.classList.remove('is-dragging');
        Cursor.mode(null);
      }
      dragging = false;
      holdUntil = performance.now() + 1500;
      onRelease(e);
    };
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);

    // 클릭 → 작품 열기 (드래그였다면 무시, 키보드 Enter는 항상 허용)
    track.addEventListener('click', (e) => {
      const b = e.target.closest('.c-item');
      if (!b) return;
      if (suppressClick && e.detail !== 0) { suppressClick = false; return; }
      onOpen(b.dataset.id, b);
    });

    /* ----- 트랙패드 / 마우스 휠 ----- */
    strip.addEventListener('wheel', (e) => {
      const m = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? strip.clientWidth : 1;
      const dx = e.deltaX * m, dy = e.deltaY * m;
      const d = Math.abs(dx) > Math.abs(dy) ? dx : dy;
      if (!d || !els.length) return;
      e.preventDefault();
      pos -= d; vel = 0; glide = 0;
      holdUntil = performance.now() + 1500;
    }, { passive: false });

    /* ----- 마우스 올림 / 키보드 포커스 시 자동 이동 정지 ----- */
    strip.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hover = true; });
    strip.addEventListener('pointerleave', () => { hover = false; hoverId = null; });
    strip.addEventListener('pointerover', (e) => {
      const b = e.target.closest('.c-item');
      hoverId = b ? b.dataset.id : null;
    });
    strip.addEventListener('focusin', (e) => {
      focusIn = true;
      const b = e.target.closest('.c-item');
      if (b) ensureVisible(b);
    });
    strip.addEventListener('focusout', () => { focusIn = false; });
    // 포커스 때문에 브라우저가 몰래 스크롤하는 것 방지
    strip.addEventListener('scroll', () => { strip.scrollLeft = 0; });

    /* ----- 키보드: ← → 로 작품 이동, Home/End ----- */
    strip.addEventListener('keydown', (e) => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key) || !list.length) return;
      e.preventDefault();
      const originals = els.slice(0, list.length);
      let i = originals.indexOf(document.activeElement);
      if (i < 0) i = 0;
      else if (e.key === 'ArrowRight') i = (i + 1) % list.length;
      else if (e.key === 'ArrowLeft') i = (i - 1 + list.length) % list.length;
      else if (e.key === 'Home') i = 0;
      else i = list.length - 1;
      originals[i].focus({ preventScroll: true });
      ensureVisible(originals[i]);
    });

    // 카드가 화면 밖에 있으면 보이는 곳까지 부드럽게 이동
    function ensureVisible(el) {
      const k = els.indexOf(el);
      if (k < 0) return;
      const x = xs[k] + glide, sw = strip.clientWidth;
      if (x >= 0 && x + cardW <= sw) return;
      const target = x < 0 ? 0 : sw - cardW;
      let d = target - x;
      d = (((d + span / 2) % span) + span) % span - span / 2;   // 가장 가까운 방향으로
      glide += d;
      vel = 0;
      holdUntil = performance.now() + 2000;
    }

    function markActive(id) {
      activeId = id;
      els.forEach((el) => {
        const on = el.dataset.id === id;
        el.classList.toggle('is-active', on);
        if (el.tabIndex !== -1) on ? el.setAttribute('aria-current', 'true') : el.removeAttribute('aria-current');
      });
      if (!id) shownId = '';
    }

    // 상세 전환 애니메이션의 출발점이 될, 화면에 보이는 썸네일 찾기
    function findThumb(id, preferred) {
      const sw = strip.clientWidth;
      const visible = (k) => xs[k] > -cardW * 0.3 && xs[k] < sw - cardW * 0.7;
      if (preferred && preferred.dataset.id === id) {
        const k = els.indexOf(preferred);
        if (k >= 0 && visible(k)) return preferred;
      }
      let best = null, bd = Infinity;
      els.forEach((el, k) => {
        if (el.dataset.id !== id || !visible(k)) return;
        const d = Math.abs(xs[k] + cardW / 2 - sw / 2);
        if (d < bd) { bd = d; best = el; }
      });
      return best;
    }

    // 화면 크기가 바뀌면 다시 계산
    let lastW = 0;
    new ResizeObserver(() => {
      const w = strip.clientWidth;
      if (!w || w === lastW) return;
      lastW = w;
      if (list.length) build(list);
    }).observe(strip);

    requestAnimationFrame(tick);

    return {
      build,
      list: () => list,
      markActive,
      findThumb,
      ensureVisibleId(id) { const el = els.slice(0, list.length).find((e) => e.dataset.id === id); if (el) ensureVisible(el); },
      setPaused(v) { paused = v; },
      setHidden(v) { hidden = v; },                 // 접혀 있는 동안 자동 이동 정지
      isBusy: () => down,                           // 드래그(누르고 있는) 중인지
      onRelease(fn) { onRelease = fn; },
      hold(ms) { holdUntil = Math.max(holdUntil, performance.now() + ms); },
      onOpen(fn) { onOpen = fn; },
      swap(fn) {   // 필터 변경 시 살짝 사라졌다가 다시 등장
        strip.classList.add('is-swapping');
        setTimeout(() => { fn(); pos = 0; lastRendered = NaN; render(); strip.classList.remove('is-swapping'); }, reduced() ? 0 : 280);
      },
    };
  })();


  /* ----- 카테고리 필터 ----- */
  const Filters = (() => {
    const wrap = $('#filters');
    const cats = [{ id: 'ALL' }, ...D.categories];
    let current = 'ALL';
    const count = (id) => (id === 'ALL' ? TOTAL : projects.filter((p) => p.category === id).length);

    wrap.innerHTML = cats.map((c) =>
      `<button type="button" data-cat="${esc(c.id)}" aria-pressed="${c.id === current}">${esc(c.label || c.id)}<sup>${pad(count(c.id), 2)}</sup></button>`).join('');
    $('#tot').textContent = pad(TOTAL);

    wrap.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-cat]');
      if (!b || b.dataset.cat === current) return;
      current = b.dataset.cat;
      $$('button', wrap).forEach((x) => x.setAttribute('aria-pressed', x === b));
      Carousel.swap(() => Carousel.build(filtered()));
    });

    function filtered() {
      return current === 'ALL' ? projects : projects.filter((p) => p.category === current);
    }
    return { filtered };
  })();


  /* ======================================================================
     4. 작품 상세 화면
     ----------------------------------------------------------------------
     · HOME에서 처음 열 때   : 썸네일이 큰 이미지로 확대 (FLIP)
     · 상세에서 다른 작품으로 : 기존 이미지 위로 새 이미지가 마스크로 덮이며 등장
                              (PREV는 왼쪽에서, NEXT는 오른쪽에서)
     · 텍스트               : 살짝 사라졌다가 번호 → 제목 → 메타 → 설명 순서로 등장
     · 빠르게 연속 클릭해도   : token(번호표)으로 마지막 요청만 반영
     ====================================================================== */
  const Detail = (() => {
    const view = $('#view-home');
    const det = $('#detail');
    const stage = $('#gStage');
    const ctrl = $('#gCtrl');
    const flyer = $('#flyer');
    const fimg = flyer.querySelector('img');
    const titleEl = $('#dTitle');

    let cur = null;          // 현재 작품
    let gi = 0;              // 갤러리 번호
    let isOpen = false;
    let source = null;       // 클릭한 썸네일
    let token = 0;           // 마지막 요청 번호 (연속 클릭 대비)
    let gtoken = 0;          // 갤러리 넘김 번호
    let nextDir = null;      // PREV/NEXT 버튼이 알려주는 방향
    let textTimer = 0;
    let front = null;        // 지금 보이는 이미지 레이어
    let pending = null;      // 진행 중인 마스크 전환

    det.inert = true;
    const FLIP_DUR = () => (reduced() ? 0 : cssNum('--flip-dur', 780));
    const IMG_DUR = () => (reduced() ? 0 : cssNum('--img-dur', 900));
    // 큰 이미지 정렬 기준: 가로 가운데(.5), 위쪽(0) — style.css의 object-position: 50% 0 과 같아야 해요
    const ax = () => .5;

    /* ---------- 이미지 미리 불러오기 (깜빡임 방지) ---------- */
    const sizes = new Map();
    function preload(src) {
      if (!src) return Promise.resolve([0, 0]);
      if (sizes.has(src)) return Promise.resolve(sizes.get(src));
      return new Promise((res) => {
        const img = new Image();
        let done = false;
        const fin = (v) => { if (done) return; done = true; if (v[0]) sizes.set(src, v); res(v); };
        img.onload = () => {
          const ok = () => fin([img.naturalWidth, img.naturalHeight]);
          img.decode ? img.decode().then(ok, ok) : ok();
        };
        img.onerror = () => fin([0, 0]);
        setTimeout(() => fin([0, 0]), 1500);
        img.src = src;
      });
    }
    // 현재 작품의 모든 이미지 + 앞뒤 작품의 첫 이미지를 미리 받아 두기
    function warm(p) {
      p.media.forEach((m) => preload(visualOf(m)));
      const l = Carousel.list().length ? Carousel.list() : projects;
      const i = l.findIndex((x) => x.id === p.id);
      if (i >= 0) [l[(i + 1) % l.length], l[(i - 1 + l.length) % l.length]].forEach((q) => q && q.media[0] && preload(visualOf(q.media[0])));
    }

    /* ---------- 위치 계산 ---------- */
    // 이미지가 상자 안에 contain으로 들어갔을 때의 실제 위치 (axv/ayv: 정렬 기준 0~1)
    function containRect(box, w, h, axv = .5, ayv = .5) {
      if (!w || !h) return { left: box.left, top: box.top, width: box.width, height: box.height };
      const s = Math.min(box.width / w, box.height / h);
      const width = w * s, height = h * s;
      return { left: box.left + (box.width - width) * axv, top: box.top + (box.height - height) * ayv, width, height };
    }
    const lerpRect = (a, b, e) => ({
      left: a.left + (b.left - a.left) * e, top: a.top + (b.top - a.top) * e,
      width: a.width + (b.width - a.width) * e, height: a.height + (b.height - a.height) * e,
    });
    const setBox = (r) => {
      flyer.style.left = r.left + 'px'; flyer.style.top = r.top + 'px';
      flyer.style.width = r.width + 'px'; flyer.style.height = r.height + 'px';
    };

    /* ---------- FLIP: 썸네일 ↔ 큰 이미지 ----------
       도착 위치(toFn)를 매 프레임 다시 읽어서, 캐러셀이 접히며 영역이 커지는 중에도
       정확한 자리로 따라가요. (Ticker 순서 1 = 레이아웃 변경 다음에 실행) */
    let flyStop = null, flyRect = null;
    function abortFly() {
      if (flyStop) { flyStop(); flyStop = null; }
      flyer.getAnimations().forEach((a) => a.cancel());
      flyer.style.display = 'none';
      flyRect = null;
    }
    function fly(src, from, toFn, dur) {
      abortFly();
      fimg.src = src;
      flyer.style.opacity = '1';
      setBox(from);
      flyRect = from;
      flyer.style.display = 'block';
      return new Promise((res) => {
        let t0 = null, done = false;
        const stopJob = Ticker.add((dt, t) => {
          if (t0 === null) t0 = t;
          const p = clamp((t - t0) / dur, 0, 1);
          flyRect = lerpRect(from, toFn(), easeIO(p));
          setBox(flyRect);
          if (p >= 1 && !done) { done = true; res(true); }
        }, 1);
        flyStop = () => { stopJob(); if (!done) { done = true; res(false); } };
      });
    }
    function hideFlyer(delay = 0) {
      const mine = flyStop;
      setTimeout(() => {
        if (mine !== flyStop || !mine) return;
        const a = flyer.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, fill: 'forwards' });
        a.onfinish = () => { if (mine === flyStop) abortFly(); };
      }, delay);
    }

    /* ---------- 이미지 레이어 & 마스크 전환 ---------- */
    function makeLayer(m) {
      const el = document.createElement('div');
      el.className = 'layer';
      if (m.type === 'video') {
        const v = document.createElement('video');
        v.src = m.src; v.muted = true; v.loop = true; v.playsInline = true; v.controls = true; v.preload = 'auto';
        if (m.poster) v.poster = m.poster;
        v.setAttribute('aria-label', m.alt || '');
        el.appendChild(v);
      } else {
        const img = new Image();
        img.src = m.src; img.alt = m.alt || ''; img.decoding = 'async'; img.draggable = false;
        el.appendChild(img);
      }
      return el;
    }
    // 진행 중인 전환을 즉시 끝난 상태로 정리 (연속 클릭 시 충돌 방지)
    function settle() {
      if (!pending) return;
      pending.anims.forEach((a) => a.cancel());
      pending.old.remove();
      pending = null;
    }
    // 새 레이어를 기존 레이어 위에 올리고, clip-path 마스크로 드러내기
    function present(m, dir, dur) {
      settle();
      const layer = makeLayer(m);
      stage.appendChild(layer);
      const old = front;
      front = layer;
      $$('video', stage).forEach((v) => { if (v.parentNode !== layer) v.pause(); });
      const vid = $('video', layer);
      if (vid && !reduced()) vid.play().catch(() => { });
      if (!old) return;
      if (!dur) { old.remove(); return; }
      const s = dir < 0 ? -1 : 1;
      const anims = [
        layer.animate([{ clipPath: s > 0 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0%)' }],
          { duration: dur, easing: EASE_IO }),
        layer.firstElementChild.animate([{ transform: `translate3d(${s * 5}%,0,0)`, opacity: .7 }, { transform: 'none', opacity: 1 }],
          { duration: dur * 1.15, easing: EASE }),
        old.animate([{ transform: 'none', opacity: 1 }, { transform: `translate3d(${-s * 2}%,0,0)`, opacity: .55 }],
          { duration: dur, easing: EASE_IO, fill: 'forwards' }),
      ];
      const mine = { anims, old };
      pending = mine;
      anims[0].finished.then(() => { if (pending === mine) { old.remove(); pending = null; } }, () => { });
    }

    /* ---------- 텍스트 ---------- */
    function writeBar(p) {
      const first = p.media[0] || {};
      const ext = ((first.src || '').split('.').pop() || 'file').toUpperCase();
      $('#dFileName').textContent = `FILE NO. ${p.id} — ${p.file.toUpperCase()}.${ext}`;
    }
    function writeText(p) {
      $('#dId').textContent = `${p.id}_${p.category} / ${pad(p.index + 1)} OF ${pad(TOTAL)}`;
      titleEl.textContent = p.title;
      $('#dMeta').innerHTML = [
        ['CATEGORY', p.category], ['YEAR', p.year], ['TOOLS', (p.tools || []).join(', '), 'wide'],
      ].map(([k, v, c]) => `<div${c ? ` class="${c}"` : ''}><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('');
      $('#dIntent').textContent = p.intent || '';
      $('#dProcess').innerHTML = (p.process || []).map((s) => `<li>${esc(s)}</li>`).join('');
      $('#dEnd').textContent = p.id;
      $('#info').scrollTop = 0;
      det.scrollTop = 0;
      updateCount(p);
    }
    function updateCount(p = cur) {
      if (!p) return;
      const n = p.media.length;
      $('#gCount').textContent = `${pad(gi + 1, 2)} / ${pad(n, 2)}`;
      ctrl.classList.toggle('is-single', n < 2);
    }
    // 새 텍스트를 아래(+10px)에서 시간차로 등장
    function showText(p, base) {
      clearTimeout(textTimer);
      writeText(p);
      det.style.setProperty('--seq-base', base + 's');
      det.classList.add('is-reset');
      det.classList.remove('is-out', 'is-in');
      void det.offsetWidth;                  // 시작 위치 확정
      det.classList.remove('is-reset');
      det.classList.add('is-in');
    }
    // 기존 텍스트를 위로 살짝 사라지게 한 뒤 새 텍스트로 교체
    function swapText(p, my) {
      clearTimeout(textTimer);
      if (reduced()) { showText(p, 0); return; }
      det.classList.remove('is-in');
      det.classList.add('is-out');
      textTimer = setTimeout(() => { if (my === token) showText(p, .08); }, 200);
    }

    // 리스트 안에서 두 작품의 방향 (가까운 쪽)
    function dirBetween(a, b) {
      const l = Carousel.list().length ? Carousel.list() : projects;
      const i = l.findIndex((x) => x.id === a.id), j = l.findIndex((x) => x.id === b.id);
      if (i < 0 || j < 0) return b.index >= a.index ? 1 : -1;
      let d = j - i;
      if (Math.abs(d) > l.length / 2) d -= Math.sign(d) * l.length;
      return d >= 0 ? 1 : -1;
    }

    /* ---------- 열기 ---------- */
    async function open(id) {
      const p = byId.get(id);
      if (!p || (isOpen && cur && cur.id === id)) return;
      const my = ++token;
      const first = !isOpen;
      const prev = cur;
      const dir = nextDir != null ? nextDir : prev ? dirBetween(prev, p) : 1;
      nextDir = null;
      const thumb = first && !Dock.collapsed ? Carousel.findThumb(id, source) : null;
      source = null;

      cur = p; gi = 0; gtoken++;
      isOpen = true;
      det.inert = false;
      det.setAttribute('aria-hidden', 'false');
      body.classList.add('detail-open');
      Carousel.markActive(id);
      Carousel.hold(900);
      writeBar(p);
      warm(p);
      const m = p.media[0] || {};
      const src = visualOf(m) || thumbOf(p);

      // ① 상세 화면에서 다른 작품으로 이동 — 절제된 마스크 전환
      if (!first) {
        if (flyStop) { abortFly(); stage.classList.remove('is-hidden'); }
        swapText(p, my);
        Dock.onSwitch();
        await preload(src);
        if (my !== token) return;
        present(m, dir, IMG_DUR());
        return;
      }

      // ② HOME에서 처음 열기 — 썸네일 확대(FLIP) + 캐러셀 접힘이 동시에
      Dock.enterDetail();
      view.classList.add('is-detail');
      const [w, h] = await preload(src);
      if (my !== token) return;
      settle();
      stage.textContent = '';
      front = null;
      present(m, 0, 0);
      showText(p, thumb && FLIP_DUR() ? .3 : .12);

      if (thumb && w && FLIP_DUR()) {
        stage.classList.add('is-hidden');
        const tb = $('.c-media', thumb).getBoundingClientRect();
        const ok = await fly(src, containRect(tb, w, h), () => containRect(stage.getBoundingClientRect(), w, h, ax(), 0), FLIP_DUR());
        if (!ok || my !== token) return;
        stage.classList.remove('is-hidden');
        hideFlyer(180);
      } else {
        stage.classList.remove('is-hidden');
        if (!reduced()) stage.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, easing: EASE });
      }
      setTimeout(() => { if (my === token) titleEl.focus({ preventScroll: true }); }, 80);
    }

    /* ---------- 닫기 ---------- */
    async function close(instant = false) {
      if (!isOpen) return;
      const my = ++token;
      isOpen = false;
      const p = cur;
      clearTimeout(textTimer);
      const midFlight = flyRect;              // 확대 도중 닫으면 현재 위치에서 되돌아감
      Dock.leaveDetail();
      det.classList.remove('is-in');
      det.classList.add('is-out');
      det.setAttribute('aria-hidden', 'true');
      det.inert = true;
      body.classList.remove('detail-open');
      Carousel.markActive(null);
      $$('video', stage).forEach((v) => v.pause());

      const m = p && p.media[gi];
      const src = m ? visualOf(m) : '';
      const size = sizes.get(src);
      const thumb = !instant && !reduced() && p ? Carousel.findThumb(p.id) : null;

      if (thumb && size && (front || midFlight)) {
        const from = midFlight || containRect(stage.getBoundingClientRect(), size[0], size[1], ax(), 0);
        settle();
        stage.classList.add('is-hidden');
        setTimeout(() => { if (my === token) view.classList.remove('is-detail'); }, 100);
        // 올라오는 캐러셀 속 썸네일 위치를 매 프레임 따라감
        const ok = await fly(src, from, () => containRect($('.c-media', thumb).getBoundingClientRect(), size[0], size[1]), FLIP_DUR() * .95);
        if (ok && my === token) hideFlyer(0);
      } else {
        abortFly();
        view.classList.remove('is-detail');
      }
      // 화면이 완전히 사라진 뒤 정리
      setTimeout(() => {
        if (my !== token || isOpen) return;
        settle();
        stage.textContent = '';
        front = null;
        stage.classList.remove('is-hidden');
        det.classList.remove('is-out');
        cur = null;
      }, 450);
    }

    /* ---------- 갤러리 (한 작품 안의 여러 이미지/영상) ---------- */
    async function show(i, dir) {
      if (!cur || !isOpen) return;
      const n = cur.media.length;
      const ni = ((i % n) + n) % n;
      if (n < 2 || ni === gi) return;
      const d = dir != null ? dir : i > gi ? 1 : -1;
      gi = ni;
      updateCount();
      const my = ++gtoken, m = cur.media[gi];
      await preload(visualOf(m));
      if (my !== gtoken || !isOpen) return;
      present(m, d, IMG_DUR() * .8);
    }

    // 버튼 & 제스처
    $('#dClose').addEventListener('click', () => Router.go('home'));
    $('#gPrev').addEventListener('click', () => show(gi - 1, -1));
    $('#gNext').addEventListener('click', () => show(gi + 1, 1));
    const step = (d) => {
      if (!cur) return;
      const l = Carousel.list().length ? Carousel.list() : projects;
      let i = l.findIndex((p) => p.id === cur.id);
      i = i < 0 ? 0 : (i + d + l.length) % l.length;
      nextDir = d;
      Carousel.ensureVisibleId(l[i].id);
      Router.go('work-' + l[i].id);
    };
    $('#dPrevWork').addEventListener('click', () => step(-1));
    $('#dNextWork').addEventListener('click', () => step(1));

    // 갤러리 스와이프 (터치/마우스)
    let gx = null;
    stage.addEventListener('pointerdown', (e) => { if (e.target.tagName !== 'VIDEO') gx = e.clientX; });
    stage.addEventListener('pointerup', (e) => {
      if (gx === null) return;
      const dx = e.clientX - gx; gx = null;
      if (Math.abs(dx) > 40) show(gi + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
    });
    stage.addEventListener('pointercancel', () => { gx = null; });

    return {
      open, close,
      setSource(el) { source = el; },
      get isOpen() { return isOpen; },
      next: () => show(gi + 1, 1),
      prev: () => show(gi - 1, -1),
    };
  })();

  Carousel.onOpen((id, el) => {
    Detail.setSource(el);
    Router.go('work-' + id);
  });


  /* ======================================================================
     5. 페이지 전환 & 주소 관리
     ----------------------------------------------------------------------
     주소 끝의 #about, #contact, #work-003 으로 화면을 바꿔요.
     (새로고침 없이 전환되고, 뒤로 가기 버튼도 동작합니다)
     ====================================================================== */
  const Router = (() => {
    const views = $$('.view');
    const navLinks = $$('[data-nav]');
    const ind = $('#navInd');
    const dock = $('#dock');
    let current = null;
    let first = true;

    function parse() {
      const h = decodeURIComponent(location.hash.slice(1));
      if (h.startsWith('work-') && byId.has(h.slice(5))) return { view: 'home', work: h.slice(5) };
      if (h === 'about' || h === 'contact') return { view: h };
      return { view: 'home' };
    }

    function moveIndicator() {
      const a = navLinks.find((l) => l.dataset.nav === current);
      if (!a) return;
      ind.style.width = a.offsetWidth + 'px';
      ind.style.transform = `translateX(${a.offsetLeft}px)`;
    }

    function setView(v) {
      if (v === current) return;
      const leavingHome = current === 'home';
      current = v;
      body.dataset.view = v;
      views.forEach((el) => {
        const on = el.dataset.view === v;
        // 들어오는 페이지는 아래(+12px)에서 시작하도록 위치를 먼저 잡아 둠
        if (on && !el.classList.contains('is-active')) { el.classList.add('is-pre'); void el.offsetWidth; el.classList.remove('is-pre'); }
        el.classList.toggle('is-active', on);
        el.inert = !on;
        el.setAttribute('aria-hidden', String(!on));
        if (on) el.scrollTop = 0;
      });
      dock.inert = v !== 'home';
      navLinks.forEach((a) => (a.dataset.nav === v ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
      moveIndicator();
      Carousel.setPaused(v !== 'home');
      // 상세 화면이 열린 채로 다른 페이지로 가면, 화면이 사라진 뒤 조용히 닫기
      if (leavingHome && Detail.isOpen) setTimeout(() => { if (current !== 'home') Detail.close(true); }, cssNum('--t-page', .7) * 1000);
      // 키보드/스크린리더 사용자를 위해 새 페이지 제목으로 포커스 이동
      if (!first) {
        const h = $('.view.is-active [tabindex="-1"]');
        if (h) setTimeout(() => h.focus({ preventScroll: true }), 30);
      }
      first = false;
    }

    function route() {
      const r = parse();
      setView(r.view);
      if (r.view === 'home') {
        if (r.work) Detail.open(r.work);
        else Detail.close();
      }
    }

    function go(hash) {
      if (location.hash === '#' + hash) route();
      else location.hash = hash;
    }

    window.addEventListener('hashchange', route);
    window.addEventListener('resize', moveIndicator);
    return { route, go, moveIndicator, get view() { return current; } };
  })();


  /* ======================================================================
     6. 작은 디테일들
     ====================================================================== */

  // 커서 라벨 (OPEN FILE / DRAG) + 상단 좌표
  const Cursor = (() => {
    const el = $('#cursor');
    const txt = $('#cursorText');
    const coord = $('#coord');
    let x = -200, y = -200, cx = x, cy = y, forced = null, running = false;

    function label(text) {
      if (text) { txt.textContent = text; el.classList.add('is-on'); }
      else el.classList.remove('is-on');
      el.classList.toggle('is-drag', forced === 'drag');
    }
    function loop() {
      cx += (x - cx) * (reduced() ? 1 : 0.28);
      cy += (y - cy) * (reduced() ? 1 : 0.28);
      el.style.transform = `translate3d(${cx.toFixed(1)}px,${cy.toFixed(1)}px,0)`;
      if (Math.abs(x - cx) + Math.abs(y - cy) > 0.2) requestAnimationFrame(loop);
      else running = false;
    }
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      x = e.clientX; y = e.clientY;
      coord.textContent = `X ${pad(Math.round(x), 4)} · Y ${pad(Math.round(y), 4)}`;
      if (!running) { running = true; requestAnimationFrame(loop); }
      if (forced === 'drag') return;
      const item = e.target.closest && e.target.closest('.c-item');
      label(item ? `OPEN FILE — ${item.dataset.id}` : null);
    }, { passive: true });
    document.addEventListener('pointerleave', () => label(null));

    return {
      mode(m) {
        forced = m;
        if (!finePointer) return;
        label(m === 'drag' ? '◀ DRAG ▶' : null);
      },
    };
  })();

  // 이름 위에서 마우스를 움직이면 글자 폭이 미세하게 반응 (가변 폰트)
  (() => {
    const hero = $('#hero');
    const name = $('#heroName');
    if (!finePointer) return;
    name.style.transition = 'font-stretch .9s cubic-bezier(.16,1,.3,1)';
    hero.addEventListener('pointermove', (e) => {
      if (reduced()) return;
      const r = hero.getBoundingClientRect();
      const t = clamp((e.clientX - r.left) / r.width, 0, 1);
      name.style.fontStretch = (104 + t * 12).toFixed(1) + '%';
    });
    hero.addEventListener('pointerleave', () => { name.style.fontStretch = ''; });
  })();

  // 큰 글자가 화면보다 넓으면 자동으로 글자 크기를 줄여서 맞추기 (data-fit)
  // → 이름이 길어도 화면 밖으로 잘리지 않아요
  function fitText() {
    $$('[data-fit]').forEach((el) => {
      el.style.fontSize = '';
      const avail = el.parentElement.clientWidth - parseFloat(getComputedStyle(el.parentElement).paddingLeft) - parseFloat(getComputedStyle(el.parentElement).paddingRight);
      const parts = $$('.line', el);
      const widest = Math.max(...(parts.length ? parts : [el]).map((p) => p.offsetWidth));
      if (avail > 0 && widest > avail) {
        el.style.fontSize = (parseFloat(getComputedStyle(el).fontSize) * (avail / widest) * 0.97).toFixed(1) + 'px';
      }
    });
  }
  let fitTimer;
  window.addEventListener('resize', () => { clearTimeout(fitTimer); fitTimer = setTimeout(fitText, 120); });

  // CONTACT 서울 시계
  (() => {
    const el = $('#clock');
    let fmt;
    try { fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }); }
    catch (e) { fmt = { format: (d) => d.toTimeString().slice(0, 8) }; }
    const tickClock = () => { if (Router.view === 'contact') el.textContent = fmt.format(new Date()); };
    tickClock();
    setInterval(tickClock, 1000);
  })();

  // 이메일 복사 버튼
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-copy]');
    if (!b) return;
    try {
      await navigator.clipboard.writeText(b.dataset.copy);
      b.textContent = 'COPIED';
    } catch (err) {
      b.textContent = 'SELECT ↖';
    }
    b.classList.add('is-done');
    setTimeout(() => { b.textContent = 'COPY'; b.classList.remove('is-done'); }, 1600);
  });

  // 전역 키보드: ESC 닫기, 상세 화면에서 ← → 로 갤러리 넘기기
  window.addEventListener('keydown', (e) => {
    if (body.classList.contains('is-intro')) return;
    if (e.key === 'Escape' && Detail.isOpen) { e.preventDefault(); Router.go('home'); return; }
    if (!Detail.isOpen || Router.view !== 'home') return;
    const inStrip = e.target.closest && e.target.closest('#strip, #filters, input, textarea, video');
    if (inStrip) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); Detail.next(); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); Detail.prev(); }
  });



  /* ======================================================================
     6-1. 상세 화면 하단 캐러셀: 서랍(Drawer)처럼 접히고 펼쳐짐
     ----------------------------------------------------------------------
     · 하나의 스프링 값(d: 0=펼침, 1=접힘)으로 "캐러셀 위치"와 "작품 영역 높이"를
       같은 프레임에 함께 바꿔요 → 따로 움직이거나 어긋나지 않음
     · 도중에 방향이 바뀌어도 현재 위치·속도에서 자연스럽게 이어짐
     · 마우스 감지는 움직이는 요소가 아니라 "고정된 화면 영역"으로 판단해서
       하단바가 반복해서 열리고 닫히는 현상을 막아요
         - 여는 영역: 화면 맨 아래 약 30px (들어오는 순간에만 열림)
         - 유지 영역: 캐러셀 전체 높이 (벗어나면 400ms 후 접힘)
     ====================================================================== */
  const Dock = (() => {
    const inner = $('#dockInner');
    const peek = $('#peek');
    const view = $('#view-home');
    const canHover = matchMedia('(hover: hover) and (pointer: fine)').matches;
    const OPEN_DELAY = 500;    // 상세 진입 후 접히기까지(ms)
    const LEAVE_DELAY = 400;   // 마우스가 벗어난 뒤 접히기까지(ms)
    let dockH = inner.offsetHeight || 220;
    let peekH = cssNum('--peek-h', 25);
    let collapsed = false, timer = 0, timerForce = false, wasHot = false;

    // d·p 값을 실제 화면에 반영 (transform + 작품 영역 아래 경계)
    function apply() {
      const d = dS.value, p = pS.value;
      inner.style.transform = d > 0.0005 ? `translate3d(0,${(d * dockH).toFixed(2)}px,0)` : '';
      view.style.bottom = (dockH * (1 - d) + peekH * p).toFixed(2) + 'px';
      peek.style.opacity = p.toFixed(3);
      peek.style.visibility = p < 0.01 ? 'hidden' : 'visible';
    }
    const omega = 5.2 / Math.max(.2, cssNum('--t-dock', .65));   // --t-dock 으로 속도 조절
    const dS = spring(0, apply, omega);   // 접힘 정도
    const pS = spring(0, apply, omega);   // PROJECT INDEX 트리거 표시 정도
    apply();

    new ResizeObserver(() => {
      dockH = inner.offsetHeight;
      peekH = cssNum('--peek-h', 25);
      root.style.setProperty('--dock-h', dockH + 'px');
      apply();
    }).observe(inner);

    const active = () => Detail.isOpen && Router.view === 'home';
    const keyFocusInside = () => {
      const a = document.activeElement;
      return inner.contains(a) && a.matches(':focus-visible');
    };

    function setCollapsed(c) {
      if (c === collapsed) return;
      collapsed = c;
      dS.to(c ? 1 : 0);
      body.classList.toggle('dock-collapsed', c);
      peek.setAttribute('aria-expanded', String(!c));
      Carousel.setHidden(c);
      if (c) Cursor.mode(null);
    }
    function cancel() { clearTimeout(timer); timer = 0; timerForce = false; }
    // ms 뒤 접기. force=true면 마우스 위치와 상관없이 접음 (작품을 고른 직후)
    function schedule(ms, force = false) {
      if (timer && (timerForce || !force)) return;   // 이미 예약됨 → 미루지 않음
      clearTimeout(timer);
      timerForce = force;
      const run = () => {
        timer = 0;
        if (!active() || collapsed) { timerForce = false; return; }
        if (Carousel.isBusy()) { timer = setTimeout(run, 250); return; }   // 드래그 중이면 보류
        if (!force && keyFocusInside()) { timerForce = false; return; }
        timerForce = false;
        setCollapsed(true);
      };
      timer = setTimeout(run, ms);
    }
    function open() { cancel(); if (active()) setCollapsed(false); }

    /* 마우스: 고정된 화면 영역으로 판단 */
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || !active()) return;
      const H = innerHeight;
      const hot = e.clientY >= H - peekH - 6;            // 여는 영역
      const stay = e.clientY >= H - dockH - peekH;        // 유지 영역
      if (collapsed) { if (hot && !wasHot) open(); }      // 들어오는 순간에만 열기
      else if (stay) { if (timer && !timerForce) cancel(); }
      else if (!Carousel.isBusy()) schedule(LEAVE_DELAY);
      wasHot = hot;
    }, { passive: true });
    document.documentElement.addEventListener('mouseleave', () => {
      wasHot = false;
      if (active() && !collapsed) schedule(LEAVE_DELAY);
    });
    // 드래그가 끝난 순간 커서가 캐러셀 밖이면 접기
    Carousel.onRelease((e) => {
      if (!active() || e.pointerType !== 'mouse') return;
      if (e.clientY < innerHeight - dockH - peekH) schedule(LEAVE_DELAY);
    });

    /* 터치·키보드: PROJECT INDEX를 눌러서 열고 닫기 */
    peek.addEventListener('click', (e) => {
      if (!active()) return;
      if (collapsed) open();
      else if (!canHover || e.detail === 0) { cancel(); setCollapsed(true); }
    });
    // 모바일: 캐러셀 바깥을 터치하면 접기
    document.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' || !active() || collapsed) return;
      if (!inner.contains(e.target)) { cancel(); setCollapsed(true); }
    }, true);
    inner.addEventListener('focusin', (e) => { if (active() && e.target.matches(':focus-visible')) open(); });
    inner.addEventListener('focusout', (e) => {
      if (active() && !inner.contains(e.relatedTarget)) schedule(LEAVE_DELAY);
    });

    return {
      get collapsed() { return collapsed; },
      // HOME → 상세: 트리거 표시 + 잠시 후 접기
      enterDetail() { cancel(); pS.to(1); schedule(OPEN_DELAY, true); },
      // 상세에서 다른 작품 선택: 펼쳐져 있었다면 잠시 후 다시 접기
      onSwitch() { if (!collapsed) { cancel(); schedule(OPEN_DELAY, true); } },
      // 상세 → HOME: 다시 펼치고 트리거 숨김
      leaveDetail() { cancel(); pS.to(0); setCollapsed(false); },
    };
  })();


  /* ======================================================================
     7. 시작!
     ====================================================================== */
  fillContent();
  fitText();
  Carousel.build(Filters.filtered());
  Router.route();
  runIntro(() => { Router.moveIndicator(); });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => { fitText(); Router.moveIndicator(); Carousel.build(Carousel.list()); });
  }
}
