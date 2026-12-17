(() => {
  const root = document.documentElement;
  root.classList.add('js');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Theme ---------- */
  const toggle = document.getElementById('themeToggle');
  const setTheme = (t) => {
    root.dataset.theme = t;
    try { localStorage.setItem('theme', t); } catch (e) {}
    document.querySelector('meta[name="theme-color"]').content = t === 'light' ? '#f7f8fb' : '#0b0f17';
  };
  toggle.addEventListener('click', () => setTheme(root.dataset.theme === 'light' ? 'dark' : 'light'));
  setTheme(root.dataset.theme || 'dark');

  document.getElementById('year').textContent = new Date().getFullYear();

  /* ---------- Nav: background on scroll + active section ---------- */
  const nav = document.getElementById('nav');
  const links = [...document.querySelectorAll('.nav__links a')];
  const onScroll = () => {
    nav.classList.toggle('scrolled', scrollY > 20);
    if (scrollY < innerHeight * 0.6) links.forEach((l) => l.classList.remove('active'));
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const sectionObs = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      links.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === '#' + e.target.id));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  document.querySelectorAll('main section[id]').forEach((s) => sectionObs.observe(s));

  /* ---------- Reveal + counters ---------- */
  const countUp = (el) => {
    const end = +el.dataset.count;
    if (reduced) { el.textContent = end; return; }
    const t0 = performance.now(), dur = 1400;
    const step = (t) => {
      const p = Math.min((t - t0) / dur, 1);
      el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  const revealObs = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target;
      // stagger siblings that appear together
      const delay = Math.min([...el.parentElement.children].indexOf(el), 5) * 70;
      el.style.transitionDelay = delay + 'ms';
      el.classList.add('in');
      el.querySelectorAll('[data-count]').forEach(countUp);
      revealObs.unobserve(el);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  document.querySelectorAll('.reveal').forEach((el) => revealObs.observe(el));
  // hero shows on load, without waiting for the observer
  requestAnimationFrame(() => document.querySelectorAll('.hero .reveal').forEach((el, i) => {
    if (el.classList.contains('in')) return;
    el.style.transitionDelay = i * 70 + 'ms';
    el.classList.add('in');
    el.querySelectorAll('[data-count]').forEach(countUp);
    revealObs.unobserve(el);
  }));

  /* ---------- Journey: pinned story, one slide per scroll step ---------- */
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const story = document.getElementById('journey');
  const slides = [...story.querySelectorAll('.slide')];
  const yearsEl = document.getElementById('years');
  const N = slides.length;
  const yBtns = slides.map((sl, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = sl.querySelector('.y').textContent + '<small>' + sl.querySelector('h3').textContent + '</small>';
    b.addEventListener('click', () => {
      const top = story.getBoundingClientRect().top + scrollY;
      const span = story.offsetHeight - innerHeight;
      scrollTo({ top: top + span * ((i + 0.5) / N), behavior: reduced ? 'auto' : 'smooth' });
    });
    yearsEl.appendChild(b);
    return b;
  });
  let cur = -1;
  const storyUpdate = () => {
    if (reduced) { if (cur === -1) { cur = 0; slides.forEach((s) => s.classList.add('on')); } return; }
    const r = story.getBoundingClientRect();
    const span = story.offsetHeight - innerHeight;
    const p = clamp(-r.top / Math.max(1, span), 0, 1);
    const i = Math.min(N - 1, Math.floor(p * N));
    yearsEl.style.setProperty('--p', p.toFixed(3));
    if (i === cur) return;
    cur = i;
    slides.forEach((s, k) => { s.classList.toggle('on', k === i); s.classList.toggle('past', k < i); });
    yBtns.forEach((b, k) => (k === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')));
  };

  /* ---------- Footer name: rises in, then fills with the last scroll ---------- */
  const giant = document.getElementById('giant');
  const lines = [...giant.children];
  const giantUpdate = () => {
    const top = giant.getBoundingClientRect().top + scrollY;
    const maxS = root.scrollHeight - innerHeight - 2;
    const oS = top - innerHeight, oE = Math.max(oS + 1, Math.min(top - innerHeight * 0.35, maxS));
    let o = reduced ? 1 : clamp((scrollY - oS) / (oE - oS), 0, 1);
    if (o > 0.985) o = 1;
    giant.style.setProperty('--o', o.toFixed(3));
    if (o === 1) { giant.style.opacity = ''; giant.style.transform = ''; giant.style.filter = ''; }
    else {
      const e = 1 - o * o;
      giant.style.opacity = (0.15 + 0.85 * o).toFixed(3);
      giant.style.transform = `translateY(${(e * 56).toFixed(1)}px) scale(${(0.92 + 0.08 * o).toFixed(4)})`;
      giant.style.filter = `blur(${(e * 8).toFixed(2)}px)`;
    }
    const start = top - innerHeight * 0.9, end = Math.max(start + 1, maxS);
    const p = reduced ? 1 : clamp((scrollY - start) / (end - start), 0, 1);
    lines.forEach((el, i) => {
      const lp = clamp(p * lines.length - i, 0, 1);
      el.style.setProperty('--f', (lp * 100).toFixed(1) + '%');
      el.classList.toggle('full', lp > 0.995);
    });
  };

  let ticking = false;
  const onScrollFx = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { storyUpdate(); giantUpdate(); ticking = false; });
  };
  addEventListener('scroll', onScrollFx, { passive: true });
  addEventListener('resize', onScrollFx);
  storyUpdate(); giantUpdate();

  /* ---------- Helper: run an animation only while its element is on screen ---------- */
  const whileVisible = (el, start, stop) => {
    let inView = false;
    const sync = () => (inView && !document.hidden && !reduced ? start() : stop());
    new IntersectionObserver(([e]) => { inView = e.isIntersecting; sync(); }, { rootMargin: '100px' }).observe(el);
    document.addEventListener('visibilitychange', sync);
  };
  const css = (name) => getComputedStyle(root).getPropertyValue(name).trim();

  /* ---------- Hero: WebGL shader, slow "liquid light" in the site colours ---------- */
  (() => {
    const c = document.getElementById('shader');
    const gl = c.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: false });
    if (!gl) { c.remove(); return; }
    document.querySelector('.hero').classList.add('has-gl');
    const vs = 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }';
    const fs = `precision mediump float;
    uniform vec2 r; uniform float t; uniform float calm;
    uniform vec3 base; uniform vec3 deep; uniform vec3 vio; uniform vec3 cyan;
    float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float n(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3. - 2.*f);
      return mix(mix(h(i), h(i + vec2(1,0)), u.x), mix(h(i + vec2(0,1)), h(i + vec2(1,1)), u.x), u.y); }
    float fbm(vec2 p){ float v = 0., a = .5; mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
      for (int i = 0; i < 5; i++){ v += a * n(p); p = m * p; a *= .5; } return v; }
    void main(){
      vec2 uv = (gl_FragCoord.xy - .5 * r) / r.y;
      float T = t * .045;
      vec2 q = vec2(fbm(uv * 1.4 + T), fbm(uv * 1.4 - T + 4.2));
      vec2 w = vec2(fbm(uv * 1.7 + 3. * q + vec2(1.7, 9.2) + T * 1.3), fbm(uv * 1.7 + 3. * q + vec2(8.3, 2.8) - T));
      float f = fbm(uv * 1.2 + 2.6 * w);
      vec3 col = mix(base, deep, smoothstep(.2, .8, f));
      col = mix(col, vio, smoothstep(.5, .9, f * length(w)) * .7);
      col = mix(col, cyan, pow(smoothstep(.58, 1., f + .25 * q.x), 3.) * .8);
      float vig = smoothstep(1.2, .15, length(uv * vec2(.8, 1.)));
      col = mix(base, col, mix(.35, 1., vig));
      col = mix(col, base, calm);
      gl_FragColor = vec4(col, 1.);
    }`;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { c.remove(); document.querySelector('.hero').classList.remove('has-gl'); return; }
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p');
    gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = (n) => gl.getUniformLocation(pr, n);
    const uR = U('r'), uT = U('t'), uC = U('calm');
    const PALETTE = {
      dark:  { base: [.043, .059, .09], deep: [.13, .16, .45], vio: [.6, .5, 1], cyan: [.36, .78, 1] },
      light: { base: [.969, .973, .984], deep: [.84, .89, 1], vio: [.70, .64, 1], cyan: [.55, .84, 1] },
    };
    const setPalette = () => {
      const p = PALETTE[root.dataset.theme === 'light' ? 'light' : 'dark'];
      Object.entries(p).forEach(([k, v]) => gl.uniform3fv(U(k), v));
    };
    const scale = 0.5; // blurry light anyway: half resolution is plenty and cheap
    const size = () => { c.width = c.clientWidth * scale; c.height = c.clientHeight * scale; gl.viewport(0, 0, c.width, c.height); };
    const t0 = performance.now();
    const draw = (now = t0) => {
      gl.uniform2f(uR, c.width, c.height);
      gl.uniform1f(uT, (now - t0) / 1000 + 20);
      gl.uniform1f(uC, Math.min(scrollY / innerHeight, 1) * 0.6);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    let raf = 0, running = false;
    const loop = (now) => { draw(now); raf = requestAnimationFrame(loop); };
    size(); setPalette(); draw();
    addEventListener('resize', () => { size(); draw(); });
    new MutationObserver(() => { setPalette(); draw(); }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    whileVisible(c, () => { if (!running) { running = true; raf = requestAnimationFrame(loop); } }, () => { running = false; cancelAnimationFrame(raf); });
  })();

  /* ---------- CV research card: live detector feed ---------- */
  document.querySelectorAll('[data-feed]').forEach((feed) => {
    const cv = feed.querySelector('canvas'), ctx = cv.getContext('2d');
    const fno = feed.querySelector('[data-frame]');
    const CLASSES = [['car', 1.9, .9], ['person', .45, 1.15], ['bicycle', 1.15, .8], ['truck', 2.5, 1.05]];
    let W, H, objs = [], frame = 0, raf = 0, running = false, nextId = 1;
    const rand = (a, b) => a + Math.random() * (b - a);
    const spawn = (onScreen) => {
      const [cls, ar, sz] = CLASSES[Math.floor(Math.random() * CLASSES.length)];
      const lane = rand(.35, 1);
      const h = (16 + 46 * lane) * sz, w = h * ar, dir = Math.random() < .5 ? 1 : -1;
      const o = { id: nextId++, cls, w, h, y: H * (.2 + .78 * lane) - h, x: onScreen ? rand(0, W - w) : (dir > 0 ? -w : W),
        vx: dir * rand(.35, 1) * (.4 + lane), conf: rand(.86, .98), trail: [] };
      o.bx = o.x; o.by = o.y; // new objects start with their box on them (was NaN before)
      return o;
    };
    const init = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      objs = Array.from({ length: W < 500 ? 3 : 5 }, () => spawn(true));
    };
    const draw = () => {
      const cols = [css('--accent'), css('--accent-2'), css('--wait')];
      ctx.clearRect(0, 0, W, H);
      ctx.strokeStyle = css('--grid'); ctx.lineWidth = 1;
      for (let i = 0; i < 9; i++) { const y = H * (.12 + Math.pow(i / 8, 1.7) * .88); ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
      for (let i = -8; i <= 8; i++) { ctx.beginPath(); ctx.moveTo(W / 2 + i * 22, H * .12); ctx.lineTo(W / 2 + i * 170, H); ctx.stroke(); }
      ctx.font = '500 9px "JetBrains Mono", monospace';
      objs.forEach((o, k) => {
        const col = cols[o.id % 3];
        const g = ctx.createRadialGradient(o.x + o.w / 2, o.y + o.h / 2, 1, o.x + o.w / 2, o.y + o.h / 2, Math.max(o.w, o.h) * .6);
        g.addColorStop(0, 'rgba(140,155,185,.28)'); g.addColorStop(1, 'rgba(140,155,185,0)');
        ctx.fillStyle = g; ctx.fillRect(o.x - o.w * .2, o.y - o.h * .2, o.w * 1.4, o.h * 1.4);
        ctx.strokeStyle = col; ctx.globalAlpha = .35; ctx.beginPath();
        o.trail.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke(); ctx.globalAlpha = 1;
        ctx.lineWidth = 1.4; ctx.strokeRect(o.bx, o.by, o.w, o.h);
        const label = `${o.cls} #${String(o.id).padStart(2, '0')} ${o.conf.toFixed(2)}`;
        const tw = ctx.measureText(label).width + 7;
        ctx.fillStyle = col; ctx.fillRect(o.bx - .7, o.by - 13, tw, 13);
        ctx.fillStyle = '#06121c'; ctx.fillText(label, o.bx + 3, o.by - 3.5);
      });
    };
    const step = () => {
      frame++;
      objs.forEach((o, i) => {
        o.x += o.vx;
        if (frame % 3 === 0) { o.tx = o.x; o.conf = Math.min(.99, Math.max(.8, o.conf + rand(-.01, .01))); } // detector: every 3rd frame
        o.bx += ((o.tx ?? o.x) - o.bx) * .5; o.by = o.y;                                                   // tracker in between
        if (frame % 4 === 0) { o.trail.push([o.bx + o.w / 2, o.by + o.h]); if (o.trail.length > 20) o.trail.shift(); }
        if (o.x > W + 30 || o.x + o.w < -30) objs[i] = spawn(false);
      });
      draw();
      if (fno) fno.textContent = String(frame).padStart(6, '0');
      raf = requestAnimationFrame(step);
    };
    init(); draw();
    addEventListener('resize', () => { init(); draw(); });
    new MutationObserver(draw).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    whileVisible(feed, () => { if (!running) { running = true; raf = requestAnimationFrame(step); } }, () => { running = false; cancelAnimationFrame(raf); });
  });

  /* ---------- EPAM card: replay of the agent-pipeline proof of concept ---------- */
  document.querySelectorAll('[data-term]').forEach((term) => {
    const log = term.querySelector('.term__log');
    const LINES = [
      ['<span class="t-dim">$</span> <span class="t-hl">migrate</span> --spec data-product.yaml', 0],
      ['<span class="t-k">[plan]</span>      objects · dependency graph', 0],
      ['<span class="t-k">[pre-pass]</span>  <span class="t-ok">most objects resolved without LLM calls</span>', 1],
      ['<span class="t-k">[llm]</span>       remaining objects → LLM', 0],
      ['<span class="t-k">[groom]</span>     tasks synced to Jira / Azure DevOps · Git', 0],
      ['<span class="t-k">[qa]</span>        automated checks <span class="t-ok">✓</span>', 0],
      ['<span class="t-k">[deploy]</span>    end-to-end <span class="t-ok">✓</span>', 2],
      ['<span class="t-k">[report]</span>    <span class="t-hl">cost ↓ · output tokens ↓ · runtime ↓</span>', 0],
    ];
    const meters = [];
    const setMeters = (k) => meters.forEach(([id, a, b, f]) => {
      const v = a + (b - a) * k;
      term.querySelector(`[data-m="${id}"]`).textContent = f(v);
      term.querySelector(`[data-t="${id}"]`).style.setProperty('--w', (v / a) * 100 + '%');
    });
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    let active = false, started = false;
    const typeLine = async (html) => {
      const div = document.createElement('div'); log.appendChild(div);
      const tmp = document.createElement('div'); tmp.innerHTML = html; const text = tmp.textContent;
      for (let i = 1; i <= text.length; i += 2) { div.textContent = text.slice(0, i); await wait(14); }
      div.innerHTML = html;
    };
    const run = async () => {
      for (;;) {
        while (!active) await wait(300);
        log.innerHTML = ''; setMeters(0); await wait(500);
        for (const [html, stage] of LINES) {
          await typeLine(html);
          if (stage === 1) setMeters(0.75);
          if (stage === 2) setMeters(1);
          await wait(350);
        }
        await wait(6000);
      }
    };
    if (reduced) { log.innerHTML = LINES.map(([h]) => `<div>${h}</div>`).join(''); setMeters(1); return; }
    setMeters(0);
    whileVisible(term, () => { active = true; if (!started) { started = true; run(); } }, () => { active = false; });
  });
})();
