/* ==========================================================================
   script.js — 사이트의 "동작"
   --------------------------------------------------------------------------
   목차
   0. 공통 도구
   1. 데이터를 화면에 채우기 (projects.js → HTML)
   2. 인트로 (INITIALIZING ARCHIVE)
   3. 하단 무한 캐러셀 (드래그 · 관성 · 휠 · 스와이프 · 키보드)
   4. 작품 상세 화면 (FLIP 확대 전환 · 갤러리)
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
    let hover = false, focusIn = false, holdUntil = 0, paused = false;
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
      paused || hover || focusIn || down || reduced() || document.hidden ||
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
        auto += (want - auto) * Math.min(1, dt * 0.004);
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
     ====================================================================== */
  const Detail = (() => {
    const view = $('#view-home');
    const det = $('#detail');
    const stage = $('#gStage');
    const flyer = $('#flyer');
    const fimg = flyer.querySelector('img');
    const titleEl = $('#dTitle');

    let cur = null;         // 현재 열린 작품
    let gi = 0;             // 갤러리 현재 번호
    let isOpen = false;
    let source = null;      // 클릭한 썸네일
    let token = 0;          // 빠르게 연속 클릭할 때 이전 애니메이션 무시용

    det.inert = true;

    const flipDur = () => (reduced() ? 0 : cssNum('--flip-dur', 820));

    // 이미지가 상자 안에 "contain"으로 들어갔을 때의 실제 위치
    function containRect(box, w, h) {
      if (!w || !h) return { left: box.left, top: box.top, width: box.width, height: box.height };
      const s = Math.min(box.width / w, box.height / h);
      const width = w * s, height = h * s;
      return { left: box.left + (box.width - width) / 2, top: box.top + (box.height - height) / 2, width, height };
    }
    function loadSize(src) {
      return new Promise((res) => {
        const img = new Image();
        const t = setTimeout(() => res([0, 0]), 700);
        img.onload = () => { clearTimeout(t); res([img.naturalWidth, img.naturalHeight]); };
        img.onerror = () => { clearTimeout(t); res([0, 0]); };
        img.src = src;
      });
    }
    const box = (r) => ({ left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });

    // 레이어 하나를 A 위치에서 B 위치로 움직이는 FLIP 전환
    async function fly(src, from, to, dur) {
      fimg.src = src;
      flyer.style.display = 'block';
      flyer.style.opacity = '1';
      const anim = flyer.animate([box(from), box(to)], { duration: dur, easing: 'cubic-bezier(.76,0,.24,1)', fill: 'forwards' });
      try { await anim.finished; } catch (e) { }
      return anim;
    }
    function hideFlyer(delay = 0) {
      setTimeout(() => {
        const a = flyer.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards' });
        a.onfinish = () => { flyer.getAnimations().forEach((x) => x.cancel()); flyer.style.display = 'none'; };
      }, delay);
    }

    // 작품 정보 채우기
    function fill(p) {
      const n = p.media.length;
      const first = p.media[0] || {};
      const ext = ((first.src || '').split('.').pop() || 'file').toUpperCase();   // 첫 번째 미디어의 확장자
      $('#dFileName').textContent = `FILE NO. ${p.id} — ${p.file.toUpperCase()}.${ext}`;
      $('#dId').textContent = `${p.id}_${p.category} / ${pad(p.index + 1)} OF ${pad(TOTAL)}`;
      titleEl.innerHTML = p.title.split(/\s+/).map((w, i) => `<span class="w"><span style="--n:${i}">${esc(w)}</span></span>`).join(' ');
      $('#dMeta').innerHTML = [
        ['CATEGORY', p.category], ['YEAR', p.year], ['TOOLS', (p.tools || []).join(', ')],
        ['FILE', `${p.file}.${ext.toLowerCase()}`], ['MEDIA', `${pad(n, 2)} ITEM${n > 1 ? 'S' : ''}`],
      ].map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('');
      $('#dIntent').textContent = p.intent || '';
      $('#dProcess').innerHTML = (p.process || []).map((s) => `<li>${esc(s)}</li>`).join('');
      $('#dEnd').textContent = p.id;
      $$('.tr', det).forEach((el, i) => el.style.setProperty('--i', i));
      $('#info').scrollTop = 0;
      det.scrollTop = 0;

      // 갤러리
      stage.innerHTML = p.media.map((m, i) => {
        const inner = m.type === 'video'
          ? `<video src="${esc(m.src)}" ${m.poster ? `poster="${esc(m.poster)}"` : ''} muted loop playsinline preload="metadata" controls aria-label="${esc(m.alt || p.title)}"></video>`
          : `<img src="${esc(m.src)}" alt="${esc(m.alt || p.title)}" loading="${i === 0 ? 'eager' : 'lazy'}" decoding="async" draggable="false">`;
        return `<div class="g-item" data-i="${i}">${inner}</div>`;
      }).join('');
      $('#gTicks').innerHTML = n > 1 ? p.media.map((_, i) => `<button type="button" data-g="${i}" aria-label="${i + 1}번째 이미지"></button>`).join('') : '';
      $('#gPrev').disabled = $('#gNext').disabled = n < 2;
      gi = 0;
      show(0);
    }

    // 갤러리 i번째 보여주기
    function show(i) {
      if (!cur) return;
      const n = cur.media.length;
      const dir = i >= gi ? 1 : -1;   // 넘기는 방향
      gi = (i + n) % n;
      $$('.g-item', stage).forEach((el, k) => {
        el.style.setProperty('--from', dir > 0 ? '4%' : '-4%');
        const on = k === gi;
        el.classList.toggle('is-on', on);
        el.setAttribute('aria-hidden', !on);
        const v = $('video', el);
        if (v) { if (on && !reduced()) v.play().catch(() => { }); else v.pause(); }
      });
      $('#gCount').textContent = `${pad(gi + 1, 2)} / ${pad(n, 2)}`;
      $$('#gTicks button').forEach((b, k) => b.classList.toggle('is-on', k === gi));
    }

    async function open(id) {
      const p = byId.get(id);
      if (!p || (isOpen && cur && cur.id === id)) return;
      const my = ++token;
      const wasOpen = isOpen;
      const thumb = Carousel.findThumb(id, source);
      source = null;

      isOpen = true;
      det.inert = false;
      det.setAttribute('aria-hidden', 'false');
      body.classList.add('detail-open');
      Carousel.markActive(id);
      Carousel.hold(flipDur() + 600);

      if (wasOpen) {            // 다른 작품으로 바로 이동: 기존 텍스트 먼저 퇴장
        det.classList.remove('is-in');
        stage.classList.add('is-hidden');
        await wait(reduced() ? 0 : 260);
        if (my !== token) return;
      }

      cur = p;
      fill(p);
      stage.classList.add('is-hidden');
      view.classList.add('is-detail');
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      if (my !== token) return;
      det.classList.add('is-in');

      const dur = flipDur();
      const src = visualOf(p.media[0] || {}) || thumbOf(p);
      if (thumb && dur) {
        // ★ FLIP: 썸네일 위치 → 큰 이미지 위치로 확대
        const from = $('.c-media', thumb).getBoundingClientRect();
        const [w, h] = await loadSize(src);
        if (my !== token) return;
        const to = containRect(stage.getBoundingClientRect(), w, h);
        await fly(src, from, to, dur);
        if (my !== token) return;
        stage.classList.remove('is-hidden');
        hideFlyer(380);
      } else {
        stage.classList.remove('is-hidden');
      }
      setTimeout(() => { if (my === token) titleEl.focus({ preventScroll: true }); }, 60);
    }

    async function close(instant = false) {
      if (!isOpen) return;
      const my = ++token;
      isOpen = false;
      const p = cur;
      det.classList.remove('is-in');
      det.setAttribute('aria-hidden', 'true');
      det.inert = true;
      body.classList.remove('detail-open');
      $$('video', stage).forEach((v) => v.pause());
      Carousel.markActive(null);

      const dur = instant ? 0 : flipDur();
      const thumb = dur && p ? Carousel.findThumb(p.id) : null;
      const curItem = $$('.g-item', stage)[gi];
      const media = curItem && (curItem.querySelector('img') || curItem.querySelector('video'));

      if (thumb && media) {
        // ★ 반대 방향 FLIP: 큰 이미지 → 썸네일 위치로 축소
        Carousel.hold(dur + 600);
        const nw = media.naturalWidth || media.videoWidth, nh = media.naturalHeight || media.videoHeight;
        const from = containRect(stage.getBoundingClientRect(), nw, nh);
        const src = media.currentSrc && media.tagName === 'IMG' ? media.currentSrc : visualOf(p.media[gi]);
        stage.classList.add('is-hidden');
        setTimeout(() => { if (my === token) view.classList.remove('is-detail'); }, dur * 0.25);
        await fly(src, from, $('.c-media', thumb).getBoundingClientRect(), dur * 0.85);
        hideFlyer(0);
      } else {
        view.classList.remove('is-detail');
      }
      if (my === token) { stage.classList.remove('is-hidden'); cur = null; }
    }

    // 버튼 & 제스처
    $('#dClose').addEventListener('click', () => Router.go('home'));
    $('#gPrev').addEventListener('click', () => show(gi - 1));
    $('#gNext').addEventListener('click', () => show(gi + 1));
    $('#gTicks').addEventListener('click', (e) => { const b = e.target.closest('[data-g]'); if (b) show(+b.dataset.g); });
    const step = (d) => {
      if (!cur) return;
      const l = Carousel.list().length ? Carousel.list() : projects;
      let i = l.findIndex((p) => p.id === cur.id);
      if (i < 0) i = 0; else i = (i + d + l.length) % l.length;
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
      if (Math.abs(dx) > 40) show(gi + (dx < 0 ? 1 : -1));
    });
    stage.addEventListener('pointercancel', () => { gx = null; });

    return {
      open, close, show,
      setSource(el) { source = el; },
      get isOpen() { return isOpen; },
      next: () => show(gi + 1), prev: () => show(gi - 1),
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

  // 하단 도크 높이를 CSS 변수로 전달 (HOME 영역 높이 계산용)
  new ResizeObserver(([entry]) => {
    root.style.setProperty('--dock-h', Math.ceil(entry.target.getBoundingClientRect().height) + 'px');
  }).observe($('#dock'));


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
