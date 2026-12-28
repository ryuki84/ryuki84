/* 게임 진행: 레벨, 기록, 힌트, 공식 보기, 버튼 */
{
  const E = Engine, $ = id => document.getElementById(id), KEY = 'cube-playground-v1';
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const STAR = on => `<svg viewBox="0 0 24 24" class="${on ? 'on' : ''}" aria-hidden="true"><path d="M12 1.8l3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 17.9l-6.4 3.5L7 14.300l-5.300-5 7.200-.900z"/></svg>`;
  const stars = n => `<span class="stars" role="img" aria-label="별 ${n}개">${[1, 2, 3].map(i => STAR(i <= n)).join('')}</span>`;
  const clock = ms => { const s = Math.floor(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

  let save = { id: 'c3', ses: {}, lv: {}, best: {}, letters: false, sound: true, color: false };
  let puz, P, demo = null, plan = null, reveal = false, tab = 'level', auto = false, thinking = 0, mark = null, won = false, view;
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (_) {} };
  const S = () => demo || save.ses[save.id];
  const state = () => E.run(P, P.home, [...S().scr, ...S().hist]);

  /* ---------- 소리 ---------- */
  let ac;
  function click(f = 1) {
    if (!save.sound) return;
    try {
      ac = ac || new AudioContext(); const t = ac.currentTime, b = ac.createBuffer(1, 1400, ac.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / 160);
      const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); q.type = 'bandpass'; q.frequency.value = 1500 * f; g.gain.value = .35; s.buffer = b; s.connect(q).connect(g).connect(ac.destination); s.start(t);
    } catch (_) {}
  }
  function chime() {
    if (!save.sound || !ac) return;
    [523, 659, 784, 1047].forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * .1; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(.16, t); g.gain.exponentialRampToValueAtTime(.001, t + .5); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .5); });
  }

  /* ---------- 판 시작 ---------- */
  function mix(depth) {
    if (!depth) { const q = E.scramble(P, puz.len); if (P.id === 'pyra' || P.id === 'mpyra') for (const t of 'ulrb') { const k = Math.floor(Math.random() * 3); if (k) q.push(t + (k === 2 ? "'" : '')); } return E.solved(P, E.run(P, P.home, q)) ? mix(depth) : q; }
    const small = ['floppy', 'pyra', 'c2', 'tower', 'skewb', 'diamond'].includes(P.id); let q;
    for (let i = 0; i < 25; i++) { // 겉보기보다 쉽게 풀리는 섞기는 버린다
      q = E.scramble(P, depth); if (!small && depth > 4) break;
      const a = Solver.shortest(P, E.run(P, P.home, q)); if (!a || a.length >= depth) break;
    }
    return q;
  }
  function start(lv, scr) {
    halt(); demo = null; won = false; reveal = false; plan = null;
    save.ses[save.id] = { lv, scr: scr || mix(lv < 0 ? 0 : puz.levels[lv]), hist: [], redo: [], t: 0, hint: false, auto: false, done: false };
    store(); show();
  }
  function show() { // 현재 판을 화면에 올린다
    view.load(P); view.setNow([...S().scr, ...S().hist]); view.setColor(!puz.mirror || save.color); $('win').hidden = true; refresh(); 
  }
  function choose(id) {
    halt(); demo = null; plan = null; reveal = false; won = false; mark = null; save.id = id; puz = Data.PUZ.find(p => p.id === id); P = E.make(id);
    document.documentElement.style.setProperty('--g1', puz.ground[0]); document.documentElement.style.setProperty('--g2', puz.ground[1]);
    for (const b of $('picker').children) { b.setAttribute('aria-current', b.dataset.id === id); if (b.dataset.id === id) $('picker').scrollLeft = b.offsetLeft - $('picker').clientWidth / 2 + 40; }
    $('body').scrollTop = 0;
    const s = save.ses[id]; if (!s || s.done) start(s ? s.lv : 0); else { store(); show(); }
  }

  /* ---------- 돌리기 ---------- */
  const amt = E.tname;
  function follow(name) { // 풀이 안내를 한 칸 옮긴다
    if (!plan) return; const c = plan.flat[plan.k];
    if (!c) { plan = null; return; }
    if (c.turn === name) { plan.k++; return; }
    const a = P.turns[c.turn], b = P.turns[name];
    if (a.layer === b.layer) { c.turn = amt(P.layers[a.layer], a.k - b.k); return; }
    plan = null;
  }
  function commit(name) { const s = S(); s.hist.push(name); s.redo = []; follow(name); click(); store(); }
  function act(name, ms) { view.setRing(null); commit(name); return view.turn(name, ms).then(after); }
  function after() { if (view.busy) return; if (!check()) refresh(); }
  function undo() {
    const s = S(); if (!s.hist.length || auto || won) return; const t = s.hist.pop(); s.redo.push(t);
    if (plan) { if (plan.k && plan.flat[plan.k - 1].turn === t) plan.k--; else plan = null; }
    view.setRing(null); click(.8); store(); view.turn(E.inv(t), 160).then(after);
  }
  function redo() { const s = S(), t = s.redo.pop(); if (!t || auto || won) return; const r = s.redo; act(t, 160); s.redo = r; store(); }
  function check() {
    const s = S(); if (demo || s.done || !s.hist.length || !E.solved(P, state())) return false;
    s.done = true; won = true; auto = false; plan = null; finish(s); return true;
  }
  function finish(s) {
    const lv = s.lv < 0 ? null : Data.level(puz, s.lv), n = s.hist.length; let body, got = 0;
    if (lv && !s.auto) {
      const hit = lv.moves ? n <= lv.moves : s.t <= lv.time * 1000; got = 1 + !s.hint + hit;
      const r = save.lv[save.id] = save.lv[save.id] || {}, o = r[s.lv]; r[s.lv] = { s: Math.max(got, o ? o.s : 0), m: Math.min(n, o ? o.m : 1e9), t: Math.min(s.t, o ? o.t : 1e12) };
      const line = (ok, t) => `<li>${ok ? '별 획득' : '아직'}: ${t}</li>`;
      body = `${stars(got)}<ul>${line(1, '큐브 완성')}${line(!s.hint, '힌트 없이')}${line(hit, lv.goal)}</ul>`;
    } else if (s.auto) body = '<p>자동 풀이로 끝까지 봤어요. 기록에는 남기지 않았으니 이번엔 직접 돌려 보세요.</p>';
    else {
      const o = save.best[save.id], rec = !s.hint && (!o || s.t < o); if (rec) save.best[save.id] = s.t;
      body = `<p>${rec ? '자유 연습 최고 기록이에요.' : s.hint ? '힌트를 쓴 판은 최고 기록에 넣지 않아요.' : `최고 기록은 ${clock(o)}입니다.`}</p>`;
    }
    store(); refresh();
    const more = lv && !s.auto && s.lv < puz.levels.length - 1;
    $('win').innerHTML = `<div><h2>${s.auto ? '풀이 끝' : '맞췄어요!'}</h2><p>${n}수, ${clock(s.t)}</p>${body}<div class="row">${more ? '<button class="hot" data-go="next">다음 레벨</button>' : ''}<button data-go="again" ${more ? '' : 'class="hot"'}>${lv ? '이 레벨 다시' : '새로 섞기'}</button></div></div>`;
    if (!s.auto) { $('win').insertAdjacentHTML('beforeend', Array.from({ length: 36 }, (_, i) => `<i class="bit" style="left:${Math.random() * 100}%;background:${COLORS[i % 6]};animation-delay:${(Math.random() * .9).toFixed(2)}s"></i>`).join('')); chime(); }
    $('win').hidden = false; $('win').querySelector('button').focus({ preventScroll: true });
  }

  /* ---------- 힌트 ---------- */
  function think() { // 지금 상태의 풀이를 구한다
    if (plan || demo || won || thinking) return;
    thinking = setTimeout(() => {
      thinking = 0; if (view.busy || demo || won) return refresh();
      const s = S(), easy = s.lv >= 0 && puz.levels[s.lv] > 0, steps = Solver.solve(P, state(), [...s.scr, ...s.hist], easy);
      setPlan(steps); refresh();
    }, 30);
  }
  const setPlan = steps => { plan = { steps, k: 0, flat: steps.flatMap((x, i) => x.turns.map(turn => ({ turn, i }))) }; };
  function halt() { auto = false; if (view) view.flush(); }
  async function play(whole) {
    if (auto) { auto = false; return refresh(); }
    if (!plan) return; const at = plan.flat[plan.k]; if (!at) return;
    auto = true; if (!demo) { S().hint = true; reveal = true; if (whole) S().auto = true; }
    refresh();
    while (auto && plan && plan.flat[plan.k] && (whole || plan.flat[plan.k].i === at.i)) await act(plan.flat[plan.k].turn, demo ? 420 : whole ? 150 : 300);
    if (auto) { auto = false; if (!won) refresh(); }
  }
  function needHint() { return (tab === 'hint' || reveal) && !demo && !won; }

  /* ---------- 공식 보기 ---------- */
  function openAlg(a) {
    halt(); const turns = E.parse(a.alg);
    demo = { a, lv: -2, scr: E.invert(turns), hist: [], redo: [], t: 0 }; reveal = false; won = false; setPlan([{ stage: '', turns, focus: [] }]);
    show(); $('body').scrollTop = 0;
  }
  function closeAlg() { halt(); const id = demo.a.id; demo = null; plan = null; mark = id; tab = 'guide'; if (S().done) start(S().lv); else show(); showMark(); }
  const showMark = () => { const m = document.querySelector('.alg.mark'); if (m) m.scrollIntoView({ block: 'center' }); };

  /* ---------- 화면 그리기 ---------- */
  const TABS = { cubes: '큐브', level: '레벨', hint: '힌트', guide: '공식', pad: '버튼' };
  const chips = (list, from, to, k) => `<div class="chips">${list.slice(from, to).map((c, i) => `<span class="${from + i < k ? 'past' : from + i === k ? 'cur' : ''}">${c.turn}</span>`).join('')}</div>`;
  function refresh() {
    const s = S(), lv = s.lv >= 0 && Data.level(puz, s.lv);
    $('ttl').textContent = demo ? demo.a.name : lv ? `${puz.name} 레벨 ${s.lv + 1}` : `${puz.name} 자유 연습`;
    $('goal').textContent = demo ? '공식 보기' : lv ? `${lv.name}, ${lv.goal}` : '시간 제한 없이 마음껏';
    $('nums').hidden = !!demo; $('mv').textContent = s.hist.length + '수'; $('tm').textContent = clock(s.t);
    $('undo').disabled = !s.hist.length || auto || won; $('redo').disabled = !s.redo.length || auto || won; $('reset').disabled = auto || (!demo && !s.hist.length);
    $('hintgo').textContent = demo ? '돌아가기' : '힌트';
    const cur = plan && plan.flat[plan.k], guided = cur && (reveal || demo);
    $('tipline').textContent = won ? '' : demo && !cur ? '공식 끝! 모양이 제자리로 돌아왔어요.' : guided ? `${cur.turn}: ${Data.say(P, cur.turn)}` : !demo && s.lv === 0 && !s.hist.length ? '조각을 끌어서 돌려 보세요. 빈 곳을 끌면 둘러볼 수 있어요.' : '';
    view.setRing(guided && !auto && !view.busy ? cur.turn : null);
    view.focus(reveal && !demo && cur && plan.flat.findIndex(f => f.i === cur.i) === plan.k ? plan.steps[cur.i].focus : []);
    view.letters(save.letters || !!guided || !!demo || tab === 'pad');
    for (const b of $('tabs').children) b.setAttribute('aria-selected', b.dataset.tab === tab);
    const html = demo ? demoPane() : { cubes: cubesPane, level: levelPane, hint: hintPane, guide: guidePane, pad: padPane }[tab]();
    if ($('body').dataset.html !== html) { const open = [...document.querySelectorAll('#body details')].map(d => d.open), y = $('body').scrollTop, same = $('body').dataset.tab === tab + !!demo + save.id; $('body').innerHTML = html; $('body').dataset.html = html; $('body').dataset.tab = tab + !!demo + save.id; if (same) { document.querySelectorAll('#body details').forEach((d, i) => { if (open[i]) d.open = true; }); $('body').scrollTop = y; } else $('body').scrollTop = 0; }
    if (needHint() && !plan && !view.busy) think();
  }

  function levelPane() {
    const r = save.lv[save.id] || {}, total = puz.levels.reduce((n, _, i) => n + (r[i] ? r[i].s : 0), 0), best = save.best[save.id];
    return `<div><h2>${puz.full}</h2><p class="mute">난이도 ${puz.hard}/7, 모은 별 ${total}/${puz.levels.length * 3}</p></div><p>${puz.intro}</p>
      <ol class="lv">${puz.levels.map((_, i) => { const l = Data.level(puz, i), ok = !i || r[i - 1]; return `<li><button data-lv="${i}" ${ok ? '' : 'disabled'} aria-current="${S().lv === i}"><i>${i + 1}</i><span><b class="lvname">${l.name}</b><small>${ok ? l.goal + (r[i] ? `, 최고 ${l.moves ? r[i].m + '수' : clock(r[i].t)}` : '') : '앞 레벨을 맞추면 열려요'}</small></span>${stars(r[i] ? r[i].s : 0)}</button></li>`; }).join('')}
      <li><button data-lv="-1" aria-current="${S().lv === -1}"><i>∞</i><span><b class="lvname">자유 연습</b><small>${best ? '최고 기록 ' + clock(best) : '완전히 섞어서 시간 재기'}</small></span><span></span></button></li></ol>
      <p class="mute">별은 완성하면 하나, 힌트 없이 풀면 하나, 목표 안에 풀면 하나예요.</p>
      <div>${puz.mirror ? sw('color', '색으로 보기') : ''}${sw('letters', '면 이름 항상 보기')}${sw('sound', '소리')}</div>`;
  }
  const got = p => Object.values(save.lv[p.id] || {}).reduce((n, x) => n + x.s, 0), icon = {};
  function cubesPane() {
    const G = [['입문', 1, 2], ['중급', 3, 4], ['고급', 5, 5], ['고수', 6, 7]];
    return `<div><h2>큐브 ${Data.PUZ.length}종</h2><p class="mute">위 목록을 옆으로 밀어도 고를 수 있어요.</p></div>${G.map(([n, a, b]) => `<div><h3>${n}</h3><div class="shelf">${Data.PUZ.filter(p => p.hard >= a && p.hard <= b).map(p => `<button data-puz="${p.id}" aria-current="${p.id === save.id}">${icon[p.id]}<span>${p.name}</span><small>별 ${got(p)}/${p.levels.length * 3}</small></button>`).join('')}</div></div>`).join('')}`;
  }
  const sw = (k, t) => `<label class="sw"><input type="checkbox" id="opt-${k}" data-opt="${k}" ${save[k] ? 'checked' : ''}>${t}</label>`;

  function hintPane() {
    if (won) return '<p>다 맞췄어요. 다음 판을 시작하면 힌트를 볼 수 있어요.</p>';
    if (!plan) return '<p>푸는 길을 찾는 중이에요.</p>';
    const cur = plan.flat[plan.k]; if (!cur) return '<p>이미 맞춰진 상태예요.</p>';
    const st = plan.steps[cur.i], [name, desc] = puz.stageText(st.stage), list = puz.stages, left = plan.flat.length - plan.k;
    const ix = list ? list.indexOf({ ollpar: 'ocross', pllpar: 'pcorner' }[st.stage] || st.stage) : -1;
    const from = plan.flat.findIndex(f => f.i === cur.i), to = from + st.turns.length;
    const bar = ix >= 0 ? `<div><div class="steps" role="img" aria-label="${list.length}단계 중 ${ix + 1}단계">${list.map((_, i) => `<span class="${i < ix ? 'done' : i === ix ? 'now' : ''}"></span>`).join('')}</div><p class="mute">${list.length}단계 중 ${ix + 1}단계</p></div>` : '';
    let g = null; if (st.alg) for (const x of puz.guide) { const a = x.algs.find(a => a.id === st.alg); if (a) { g = a; break; } }
    return `${bar}<div><h2>${name}</h2></div><p>${desc}</p>
      ${reveal ? `<p class="say">${cur.turn}: ${Data.say(P, cur.turn)}</p>${chips(plan.flat, from, to, plan.k)}<p class="mute">분홍 화살표 방향으로 직접 돌려도 되고, 아래 버튼으로 돌려도 돼요.</p>` : ''}
      <div class="row">${auto ? '<button class="hot" data-do="stop">멈추기</button>' : `${reveal ? '<button class="hot" data-do="one">한 수 돌리기</button>' : '<button class="hot" data-do="reveal">다음 수 보기</button>'}<button data-do="step">${ix >= 0 ? '이 묶음 재생' : '재생'}</button>${ix >= 0 || plan.steps.length > 1 ? '<button data-do="all">끝까지 자동 풀이</button>' : ''}`}</div>
      <p class="mute">완성까지 ${left}수 남았어요.${S().hint ? '' : ' 다음 수를 보면 "힌트 없이" 별은 받을 수 없어요.'}</p>
      ${g ? `<div><h3>지금 쓰는 공식</h3>${algCard(g)}</div>` : ''}
      ${puz.mirror ? sw('color', '색으로 보기') : ''}`;
  }

  const pics = {};
  const pic = a => pics[puz.id + a.id] = pics[puz.id + a.id] || cubeSVG(P, E.run(P, P.home, E.invert(E.parse(a.alg))), a.view);
  const algCard = a => `<div class="alg ${mark === a.id ? 'mark' : ''}">${pic(a)}<div><h3>${a.name}</h3><p>${a.note}</p></div><code>${esc(a.alg)}</code><button data-alg="${a.id}">움직임 보기</button></div>`;
  function guidePane() {
    return `<div><h2>${puz.full} 푸는 법</h2></div>${notation()}${puz.mirror ? '<p>그림은 알아보기 쉽게 색을 입혀 보여 줘요. 순서와 공식은 3x3과 같습니다.</p>' : ''}
      ${puz.guide.map((g, i) => `<details ${i === 0 || g.algs.some(a => a.id === mark) ? 'open' : ''}><summary>${g.title}</summary><p>${g.text}</p>${g.tip ? `<p>${g.tip}</p>` : ''}${g.algs.map(algCard).join('')}</details>`).join('')}`;
  }
  function notation() {
    const more = {
      mpyra: [['R', '오른쪽 꼭짓점 쪽 두 층을 시계 방향 120°'], ["R'", '반시계 방향 120°'], ['Rw', '세 층을 함께'], ['r', '꼭짓점 조각만'], ['U L R B', '위, 왼쪽, 오른쪽, 뒤 꼭짓점']],
      mega: [['R', '오른쪽 윗면을 시계 방향 72°'], ["R'", '반시계 방향 72°'], ['R++ R--', '시계 방향, 반시계 방향으로 두 칸(144°)'], ['U F R L', '위, 앞, 오른쪽, 왼쪽'], ['BR BL', '윗줄의 오른쪽 뒤, 왼쪽 뒤'], ['DR DL', '아랫줄의 오른쪽 앞, 왼쪽 앞'], ['DBR DBL DB D', '아랫줄의 뒤쪽 세 면과 밑면']],
      octa: [['R', '오른쪽 아랫면을 시계 방향 120°'], ["R'", '반시계 방향 120°'], ['U F D', '위, 앞, 밑'], ['R L B', '아랫줄 오른쪽, 왼쪽, 뒤'], ['BR BL', '윗줄 오른쪽 뒤, 왼쪽 뒤']],
      heli: [['UF2', '윗면과 앞면 사이 모서리를 반 바퀴'], ['U D R L F B', '위, 아래, 오른쪽, 왼쪽, 앞, 뒤 면']],
      dino: [['F', '위쪽 앞 꼭짓점을 시계 방향 120°'], ["F'", '반시계 방향 120°'], ['f', '바로 아래 꼭짓점'], ['F R B L', '앞, 오른쪽, 뒤, 왼쪽']]
    }; more.kilo = more.mega; more.ultimate = more.diamond = [['F', '위쪽 앞 축으로 절반을 시계 방향 120°'], ["F'", '반시계 방향 120°'], ['f', '바로 아래쪽 축으로'], ['F R B L', '앞, 오른쪽, 뒤, 왼쪽 축']];
    const d = more[P.id] ? more[P.id] : P.id === 'pyra' ? [['R', '오른쪽 꼭짓점 쪽 두 층을 시계 방향 120°'], ["R'", '같은 층을 반시계 방향 120°'], ['r', '꼭짓점 조각만'], ['U L R B', '위, 왼쪽, 오른쪽, 뒤 꼭짓점']]
      : P.id === 'skewb' ? [['F', '위쪽 앞 꼭짓점을 축으로 시계 방향 120°'], ["F'", '반시계 방향 120°'], ['f', '바로 아래 꼭짓점을 축으로'], ['F R B L', '앞, 오른쪽, 뒤, 왼쪽 꼭짓점']]
      : P.id === 'floppy' ? [['R2', '오른쪽 면을 반 바퀴'], ['R L F B', '오른쪽, 왼쪽, 앞, 뒤']]
      : [['R', '오른쪽 면을 시계 방향 90°'], ["R'", '반시계 방향 90°'], ['R2', '반 바퀴'], ['U D R L F B', '위, 아래, 오른쪽, 왼쪽, 앞, 뒤'], ...(P.layers.r ? [['r', '오른쪽에서 두 번째 층만']] : []), ...(P.layers['3R'] ? [['3R', '오른쪽에서 세 번째 층만']] : []), ...(P.layers.Rw ? [['Rw', '오른쪽 두 층을 함께']] : []), ...(P.id === 'c3' ? [['M', '좌우 가운데 층을 L과 같은 방향으로']] : [])];
    return `<details><summary>기호 읽는 법</summary><p>방향은 그 면을 정면에서 바라볼 때 기준이에요.</p><dl class="legend">${d.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl></details>`;
  }
  function demoPane() {
    const cur = plan && plan.flat[plan.k], a = demo.a;
    return `<div><h2>${a.name}</h2></div><p>${a.note}</p>${plan ? chips(plan.flat, 0, plan.flat.length, plan.k) : '<p>공식과 다른 방향으로 돌렸어요. 처음부터 다시 해 보세요.</p>'}
      ${cur ? `<p class="say">${cur.turn}: ${Data.say(P, cur.turn)}</p>` : ''}
      <div class="row">${auto ? '<button class="hot" data-do="stop">멈추기</button>' : cur ? '<button class="hot" data-do="all">재생</button><button data-do="one">한 수 앞으로</button>' : ''}<button data-do="again" ${demo.hist.length ? '' : 'disabled'}>처음부터</button><button data-do="close">내 큐브로 돌아가기</button></div>
      <p class="mute">화살표를 따라 직접 돌리며 손에 익혀 보세요. 풀던 큐브는 그대로 보관돼 있어요.</p>`;
  }
  function padPane() {
    const g = Object.values(P.layers).filter(L => !L.wide), row = ls => ls.length ? `<div class="pad">${ls.flatMap(L => L.amts.length === 1 ? [amt(L, 2)] : [L.name, L.name + "'"]).map(t => `<button data-turn="${t}" aria-label="${esc(t)} ${Data.say(P, t)}">${t}</button>`).join('')}</div>` : '';
    const inner = g.filter(L => L.inner || L.tip);
    return `<div><h2>버튼으로 돌리기</h2></div>${row(g.filter(L => !L.inner && !L.tip))}${inner.length ? `<h3>${P.layers.u && P.layers.u.tip ? '꼭짓점만' : '안쪽 층'}</h3>${row(inner)}` : ''}
      <details><summary>키보드</summary><p>${{ heli: '이 큐브는 화면을 끌거나 버튼으로 돌려요. ', dino: 'F R B L 글자 키로 돌려요. ' }[P.id] || (P.layers.U ? '기호와 같은 글자 키(U R F 등)로 돌려요. ' : 'F R B L 글자 키로 돌려요. ')}Shift를 함께 누르면 반대 방향입니다. 화살표 키는 시점, Ctrl+Z는 되돌리기, H는 힌트예요.</p></details>${notation()}`;
  }

  /* ---------- 누르기 ---------- */
  function setTab(t) { tab = t; mark = null; if (t !== 'hint') reveal = false; refresh(); }
  $('tabs').innerHTML = Object.entries(TABS).map(([k, v]) => `<button role="tab" id="tab-${k}" data-tab="${k}">${v}</button>`).join('');
  $('tabs').onclick = e => { const t = e.target.dataset.tab; if (!t) return; if (demo) closeAlg(); setTab(t); };
  $('body').onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.puz) { tab = 'level'; return choose(d.puz); }
    if (d.lv) return start(+d.lv);
    if (d.alg) { for (const g of puz.guide) { const a = g.algs.find(a => a.id === d.alg); if (a) return openAlg(a); } }
    if (d.turn && !auto && !won) return void act(d.turn, 170);
    const cur = plan && plan.flat[plan.k];
    if (d.do === 'reveal') { reveal = true; S().hint = true; store(); refresh(); }
    if (d.do === 'one' && cur && !view.busy) { if (!demo) S().hint = true; act(cur.turn, 280); }
    if (d.do === 'step') play(false);
    if (d.do === 'all') play(true);
    if (d.do === 'stop') { auto = false; refresh(); }
    if (d.do === 'again') openAlg(demo.a);
    if (d.do === 'close') closeAlg();
  };
  $('body').onchange = e => { const k = e.target.dataset.opt; if (!k) return; save[k] = e.target.checked; store(); view.setColor(!puz.mirror || save.color); refresh(); };
  $('undo').onclick = undo; $('redo').onclick = redo; $('cam').onclick = () => view.home();
  $('reset').onclick = () => { if (demo) return openAlg(demo.a); const s = S(); if (won) return start(s.lv, s.scr); halt(); const h = s.hint; s.redo = []; s.hist = []; plan = null; s.hint = h; s.auto = false; store(); show(); };
  const askHint = () => { if (demo) return closeAlg(); if (won) return; if (tab === 'hint') { reveal = true; S().hint = true; store(); refresh(); } else setTab('hint'); };
  $('hintgo').onclick = askHint;
  $('win').onclick = e => { const g = e.target.dataset.go; if (g) start(S().lv + (g === 'next' ? 1 : 0)); };
  addEventListener('keydown', e => {
    if (e.target.matches('input')) return;
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') { e.preventDefault(); return e.shiftKey ? redo() : undo(); }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const o = { ArrowLeft: [-.2, 0], ArrowRight: [.2, 0], ArrowUp: [0, -.2], ArrowDown: [0, .2] }[e.key];
    if (o && !e.target.closest('#body,#tabs')) { e.preventDefault(); return view.orbit(...o); }
    if (e.code === 'KeyH') return askHint();
    const L = /^Key[UDRLFB]$/.test(e.code) && P.layers[e.code[3]]; if (!L || auto || won || e.repeat) return;
    act(amt(L, L.only2 ? 2 : e.shiftKey ? -1 : 1), 150);
  });
  let last = performance.now();
  setInterval(() => { const n = performance.now(), d = n - last; last = n; if (demo || won || document.hidden || !S()) return; const s = S(); if (s.hist.length && !s.done) { s.t += Math.min(d, 1000); $('tm').textContent = clock(s.t); } }, 250);
  document.addEventListener('visibilitychange', store); addEventListener('pagehide', store);

  /* ---------- 시작 ---------- */
  function boot(d) {
    let old = null; try { old = JSON.parse(localStorage.getItem(KEY)); } catch (_) {}
    if (!old && d && d.save) old = d.save; if (old) save = { ...save, ...old };
    if (!E.ids.includes(save.id)) save.id = 'c3';
    $('picker').innerHTML = Data.PUZ.map(p => { const Q = E.make(p.id); icon[p.id] = cubeSVG(Q, Q.home, null, p.mirror ? '#e9b93c' : ''); return `<button data-id="${p.id}">${icon[p.id]}<span>${p.name}</span></button>`; }).join('');
    $('picker').onclick = e => { const b = e.target.closest('button'); if (b) choose(b.dataset.id); };
    $('picker').addEventListener('wheel', e => { if (!e.deltaX) { $('picker').scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
    try { view = CubeView($('cv'), { can: () => !auto && !won, turned: n => { if (n) commit(n); after(); } }); }
    catch (_) { $('load').textContent = '이 브라우저에서는 3D 화면을 열 수 없어요. 다른 브라우저로 열어 주세요.'; return; }
    choose(save.id); $('load').hidden = true;
  }
  const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) hot.snapshot(() => ({ save }));
  hot && hot.ready ? hot.ready(boot) : boot(hot && hot.data);
  window.__game = { get view() { return view; }, get s() { return S(); }, get P() { return P; }, get plan() { return plan; } }; // 시험용
}
