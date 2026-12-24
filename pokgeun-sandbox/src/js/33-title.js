/* ===== 시작 화면 · 직업 고르기 (2026-12-23 사용자: 시작 화면은 떠돌이 섬처럼, 직업 선택) =====
   - 시작 화면: 섬이 천천히 돌아 보이고 그 위에 제목·소개·이어하기/새로 시작. 모델을 불러오는 동안은 푸른 배경과 진행률
   - 직업(JOBS, 01-data.js): 고르는 카드에 따라 광장의 내 캐릭터가 바로 갈아입어요. S.job에 저장
   - 새로 시작은 저장을 지우고 다시 불러와서 직업 화면부터(지우기 전에 자동 백업)
   시험·자동화는 window.__AUTO = 1이면 시작 화면 없이 바로 들어가요. */
const TITLE = { on: false, mode: "title", want: !window.__AUTO, pick: "", keep: null, bl: 0, from: null, fresh: false, late: "" };
const TEL = $("title"), JOBK = Object.keys(JOBS);
const jobNow = () => JOBS[S.job] || null;
function jobGive(k, fresh) {   // 직업 정하기. fresh: 새로 시작이라 옷차림과 장비도 그 직업으로
  const J = JOBS[k]; S.job = k; S.jobGift ??= {}; const it = { id: uid(), slot: "weapon", rar: 0, ilvl: 1, price: 10, ...J.wpn };
  if (fresh) { S.cb = { ...J.cb, v: 2 }; S.eq.weapon = it; S.eq.armor = J.armor ? { id: uid(), slot: "armor", rar: 0, ilvl: 1, price: 10, ...J.armor } : null; S.jobGift[k] = 1; if (J.tools) { S.tools.axe = { t: 1, d: 60 }; S.tools.pick = { t: 1, d: 60 }; } player.hp = pstats().maxhp; }
  else if (!S.jobGift[k] && !bagFull()) { S.bag.push(it); S.jobGift[k] = 1; }
}
/* 직업 특기: 능력치 배율 + 원거리 기본 공격 */
{ const p0 = pstats; pstats = function () { const b = p0(), J = jobNow(); if (J) { b.maxhp = Math.round(b.maxhp * (J.hp || 1)); b.armor += J.armorUp || 0; b.crit = Math.min(80, r1(b.crit + (J.crit || 0))); b.ms *= J.ms || 1; } return b; }; }
{ const g0 = gatherYield; gatherYield = function (c, b) { const r = g0.call(this, c, b), J = jobNow(); if (J && J.gather) matAdd(c === 1 ? "wood" : c === 2 ? "stone" : c === 4 ? "ore" : "fiber", 1); return r; }; }
function shotTarget() {   // 쏠 상대: 덤비는 몬스터는 어느 쪽이든, 순한 것은 바라볼 때만
  const P = player, l = Math.hypot(P.dx, P.dy) || 1; let best = null, bs = 1e9;
  for (const m of dun.mons) { const dx = m.x - P.x, dy = m.y - P.y, d = Math.hypot(dx, dy) || 1, cos = (dx * P.dx + dy * P.dy) / (d * l), calm = m.wild && !m.hostile; if (d > (calm ? 150 : 270) || calm && cos < .85) continue; const s = d * (1.6 - .6 * cos); if (s < bs) { bs = s; best = m; } }
  return best;
}
{ const a0 = attack; attack = function (held) {   // 지팡이·석궁: 가까운 상대를 자동으로 겨눠요
  const P = player, w = wpNow(); if (!w.shot || scene !== "dun" || modal || !dun || buildSel || fishing) return a0.call(this, held);
  const m = shotTarget(); if (!m || Math.hypot(m.x - P.x, m.y - P.y) > 128 && dun.kind === "world" && feelTarget()) return a0.call(this, held);   // 쏠 상대가 없거나 멀면 채집·말 걸기가 먼저
  if (P.atkCd > 0) return; const st = pstats(), dx = m.x - P.x, dy = m.y - P.y, l = Math.hypot(dx, dy) || 1, s = nextSwing(), dur = Math.max(.28, w.cd / st.as + .05); P.dx = dx / l; P.dy = dy / l; P.atkCd = w.cd / st.as; pAnim(s.c, dur); sfx(w.shot.kind === "arrow" ? "swing" : "orb");
  dun.arcs.push({ clip: s.c, w, t: dur, t0: dur, r: 58, whirl: false, yaw: Math.atan2(P.dx, P.dy) }); P.shotT = s.hit * dur; P.shotM = m; P.shotS = s;
}; }
{ const u0 = updateDun; updateDun = function (dt) {
  const P = player, w = wpNow(); if (P.shotT > 0 && (P.shotT -= dt) <= 0 && w.shot) { const m = P.shotM, q = w.shot, s = P.shotS || w.combo[0], big = s === w.combo[2]; if (m && dun.mons.includes(m)) { const l = Math.hypot(m.x - P.x, m.y - P.y) || 1; P.dx = (m.x - P.x) / l; P.dy = (m.y - P.y) / l; } P.shotM = null; const l = Math.hypot(P.dx, P.dy) || 1, a0 = Math.atan2(P.dy / l, P.dx / l), yaw = Math.atan2(P.dx, P.dy);
    const fire = (a, k, o) => dun.proj.push({ x: P.x + Math.cos(a) * 14, y: P.y + Math.sin(a) * 14, vx: Math.cos(a) * q.v, vy: Math.sin(a) * q.v, m: q.m * k, life: 300 / q.v, pierce: false, hit: new Set(), kind: q.kind, col: q.col, sz: q.sz, ...o });
    if (q.kind === "arrow") { if (big) { fire(a0, .9, { pierce: true }); fire(a0 - .24, .55); fire(a0 + .24, .55); } else fire(a0, 1); for (let i = 0; i < (big ? 3 : 1); i++) wfx("puff", P.x + Math.cos(a0) * 26, P.y + Math.sin(a0) * 26, { c: 0xc8f090, r: big ? .7 : .45, yaw: yaw + (i ? (i > 1 ? .24 : -.24) : 0), h: .95 }); }
    else { fire(a0, big ? 1.3 : 1, big ? { sz: 1.45, boom: 52, col: 0xc89aff } : {}); wfx("rune", P.x + Math.cos(a0) * 30, P.y + Math.sin(a0) * 30, { c: big ? 0xc89aff : 0x8fa8ff, r: big ? .85 : .5, yaw, h: 1 }); if (big) burst(P.x + Math.cos(a0) * 30, P.y + Math.sin(a0) * 30, 12, ["#e6d0ff", "#8fa8ff", "#fff"], 90, .5, -20, 1); } }
  return u0.call(this, dt); }; }
/* 예전 저장: 마법사·사냥꾼은 어떤 무기든 지팡이·석궁으로 보였어요. 이제 무기 종류대로 싸우니, 끼고 있던 무기를 직업 무기로 한 번 바꿔 줘요 */
if (S.job && !S.wpK) { const J = JOBS[S.job], q = S.eq.weapon; S.wpK = 1; if (J && (J.wpn.e === "🪄" || J.wpn.e === "🏹") && q && !WP[q.e]?.shot) { q.e = J.wpn.e; q.n = q.n.replace(/검|도끼|망치|칼/, WP[J.wpn.e].n); } }
/* 캐릭터 창: 직업 바꾸기 */
{ const b0 = bodyChar; bodyChar = function () { const J = jobNow(); return b0.call(this).replace("<h3>능력치</h3>", `<h3>직업</h3><div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><span>${J ? `${J.e} <b>${J.n}</b><br><small>${J.perk.join(" · ")}</small>` : "아직 고르지 않았어요"}</span><button style="margin:0;padding:3px 12px" data-jobopen="1">${J ? "바꾸기" : "고르기"}</button></div><h3>능력치</h3>`); }; }
$("gear").addEventListener("click", e => { if (e.target.closest("[data-jobopen]")) { closeShop(); titleShow("job", false); } });

/* ----- 화면 ----- */
function titleShow(mode, fresh) {
  if (!TITLE.on) { TITLE.on = true; TITLE.keep = { cb: S.cb, eq: S.eq, dx: player.dx, dy: player.dy }; TITLE.clock ??= clock; clock = 9.5; keys.clear(); JOY.on = false; }
  modal = true; TITLE.mode = mode; TITLE.fresh = fresh; TEL.hidden = false; TEL.className = mode + " ready"; document.body.classList.add("titling"); if (mode === "job") { player.dx = 0; player.dy = 1; jobPick(S.job || JOBK[0], true); } titleDraw();
}
function jobPick(k, quiet) {   // 카드에 맞춰 광장의 캐릭터를 갈아입혀요(이어하는 사람은 모습은 그대로, 무기만)
  const J = JOBS[k]; TITLE.pick = k; S.cb = TITLE.fresh ? { ...J.cb, v: 2 } : TITLE.keep.cb; S.eq = { ...TITLE.keep.eq, weapon: { e: J.wpn.e }, armor: TITLE.fresh ? J.armor || null : TITLE.keep.eq.armor }; if (!quiet) { sfx("ui"); setTimeout(() => { if (TITLE.on && TITLE.pick === k) pAnim("Cheer", 1.4); }, 160); }
}
function titleDraw() {
  const saved = SAVE.from !== "new", box = $("tbody");
  if (TITLE.mode === "title") { box.innerHTML = `<h1>포근 마을</h1><p class="sub">탐험 · 채집 · 제작 · 마을살이</p>
    <ul><li>🧭 직업을 고르고 나만의 모험을 시작하세요</li><li>🪓 재료를 모아 도구와 집을 만드세요</li><li>🏡 마을 주민 모코와 피오의 부탁을 들어주세요</li><li>🏛️ 숲속 유적을 풀면 활공 날개를 얻어요</li><li>🌙 밤에는 모닥불 곁이 안전해요</li></ul>
    <div class="btns">${saved ? `<button data-t="go">이어하기 <small>Lv.${S.lv}${jobNow() ? " " + jobNow().n : ""}</small></button><button data-t="new" class="alt">새로 시작</button>` : '<button data-t="new">새로 시작</button>'}</div>
    <p class="keys">${M2 ? "왼쪽을 누르고 밀어 이동 · 오른쪽을 끌어 시점 회전 · 두 손가락 확대<br>✋ 행동·공격(자동 조준) · 🦘 점프(길게: 활공) · 💨 구르기" : "WASD 이동 · 마우스 끌기 시점 회전 · 휠 확대 · 스페이스 행동·공격<br>Shift 점프(길게: 활공) · E 구르기 · H 도움말"}</p>`; return; }
  const J = JOBS[TITLE.pick]; box.innerHTML = `<h2>직업을 골라 주세요</h2><div class="jobs">${JOBK.map(k => `<button data-job="${k}" class="${k === TITLE.pick ? "on" : ""}" aria-pressed="${k === TITLE.pick}"><b>${JOBS[k].e}</b><span>${JOBS[k].n}</span></button>`).join("")}</div>
    <div class="jinfo"><p>${J.d}</p><ul>${J.perk.map(p => `<li>${p}</li>`).join("")}</ul></div><div class="btns"><button data-t="pick">${J.n}${TITLE.fresh ? "로 시작" : "로 정하기"}</button><button data-t="back" class="alt">${TITLE.fresh ? "뒤로" : "나중에"}</button></div><p class="keys">직업은 나중에 캐릭터 창에서 바꿀 수 있어요${TITLE.fresh ? "" : " · 지금 옷차림과 장비는 그대로예요"}</p>`;
}
function titleEnd() {   // 카메라가 캐릭터 뒤로 부드럽게 넘어가며 시작
  TITLE.on = false; modal = false; clock = TITLE.fresh ? 9 : TITLE.clock ?? clock; TITLE.clock = undefined;   /* 고르는 동안은 늘 밝은 아침, 새로 시작하면 아침 9시부터 */ saveHold = false; S.cb = S.cb || TITLE.keep.cb; player.dx = 0; player.dy = -1; camYaw = 0; TITLE.bl = 1; TITLE.from = { p: cam.position.clone(), q: cam.quaternion.clone() };
  TEL.hidden = true; document.body.classList.remove("titling"); save(); hud(); if (TITLE.late) { const t = TITLE.late; TITLE.late = ""; setTimeout(() => say(t, 9000), 1200); }
}
let newArm = 0;
TEL.addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b || !TITLE.on) return; const t = b.dataset.t;
  if (b.dataset.job) { jobPick(b.dataset.job); return titleDraw(); } sfx("ui");
  if (t === "go") { if (S.job) titleEnd(); else titleShow("job", false); }
  else if (t === "new") {
    if (SAVE.from === "new") return titleShow("job", true);
    if (Date.now() - newArm > 8000) { newArm = Date.now(); b.textContent = "지금 기록을 지울까요? 한 번 더"; setTimeout(() => { if (b.isConnected) b.textContent = "새로 시작"; }, 8000); return; }
    startOver();
  }
  else if (t === "pick") { S.cb = TITLE.keep.cb; S.eq = TITLE.keep.eq; jobGive(TITLE.pick, TITLE.fresh); titleEnd(); const J = jobNow(); say(`${J.e} ${J.n}! ${J.hello}`, 4200); }
  else if (t === "back") { S.cb = TITLE.keep.cb; S.eq = TITLE.keep.eq; if (TITLE.fresh) { player.dy = -1; titleShow("title", false); } else titleEnd(); }
});
addEventListener("keydown", e => {   // 시작 화면에서는 게임 단축키를 막고, 화살표·Enter로 고르기
  if (!TITLE.want && !TITLE.on) return; if (["Tab", "Shift"].includes(e.key) || e.ctrlKey || e.metaKey) { e.stopImmediatePropagation(); return; } e.stopImmediatePropagation(); if (!TITLE.on || e.target.closest?.("#title button")) return;
  if (e.key === "Enter") TEL.querySelector(".btns button")?.click(); else if (TITLE.mode === "job" && /^Arrow(Left|Right)$/.test(e.key)) { const i = JOBK.indexOf(TITLE.pick), n = JOBK.length; jobPick(JOBK[(i + (e.key === "ArrowRight" ? 1 : n - 1)) % n]); titleDraw(); }
}, true);
{ const s0 = say; say = function (t, ms) { if (TITLE.want || TITLE.on) { if (/이사|백업/.test(t)) TITLE.late = t; return; } return s0.call(this, t, ms); }; }   // 시작 화면 뒤에 가려질 알림은 모았다가
/* 카메라: 16-weather.js finish()가 부르고, 자리를 정했으면 끝나요 */
function titleCam(Y) {
  if (TITLE.want || TITLE.on) {
    const x = camT.x, z = camT.z, wide = cam.aspect >= 1.1;
    if (TITLE.mode === "job" && curPE) { const h = curPE.g.position, ox = wide ? 1.35 : 0; cam.position.set(h.x + ox, h.y + (wide ? 1.75 : 1.5), h.z + (wide ? 5 : 6.6)); cam.lookAt(h.x + ox, h.y + (wide ? .95 : -.75), h.z); }
    else { const a = .5 + performance.now() / 1000 * .06; cam.position.set(x + Math.sin(a) * 17, Y + 8.5, z - 4 + Math.cos(a) * 17); cam.lookAt(x, Y + 1.4, z - 4); }
    return;
  }
  if (TITLE.bl > 0) { TITLE.bl = Math.max(0, TITLE.bl - DT / 1.3); const k = smooth01(0, 1, TITLE.bl); cam.position.lerp(TITLE.from.p, k); cam.quaternion.slerp(TITLE.from.q, k); }
}
/* 불러오기 진행률 → 준비되면 배경이 걷히고 버튼이 나와요 */
if (TITLE.want) {
  document.body.classList.add("titling"); saveHold = SAVE.from === "new"; TITLE.clock = clock; clock = 9.5; const t0 = performance.now(), bar = $("tload"); let lo = 0, tot = 1, shown = 0, calm = 0;
  const M = THREE.DefaultLoadingManager, o0 = M.onProgress; M.onProgress = (u, l, t) => { lo = l; tot = t; if (o0) o0(u, l, t); };
  (function wait() {
    const el = performance.now() - t0, ok = (KAY.ready || KAY.failed) && (MONM.ready || el > 9000) && scene === "dun" && curPE, target = ok ? 1 : Math.min(.95, lo / Math.max(tot, 40)); shown = Math.max(shown, shown + (target - shown) * .2);
    bar.textContent = `섬을 불러오는 중… ${Math.round(shown * 100)}%`; $("tbar").style.transform = `scaleX(${shown})`; if (scene === "dun") modal = true;   /* 불러오는 동안 야생에서 맞지 않게 멈춰 둬요 */ if (ok) calm++;   // 첫 장면을 몇 번 그려 둔 다음 보여 줘요
    if (calm > 6) { TITLE.want = false; return SAVE.fresh ? titleShow("job", true) : titleShow("title", false); } requestAnimationFrame(wait);
  })();
} else TEL.hidden = true;
Object.assign(window.__game, { TITLE, JOBS, jobGive: (k, f) => jobGive(k, f), titleShow: (m, f) => titleShow(m, f), pstats: () => pstats(), shotTarget: () => shotTarget(), attack: h => attack(h) });
