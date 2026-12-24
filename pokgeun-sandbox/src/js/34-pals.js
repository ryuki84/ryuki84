/* ===== 동물 친구 (2026-12-24 사용자: 공룡이 아니어도 강아지·고양이도 동료로) =====
   - 순한 동물(DINOS의 pal)은 때릴 수 없어요. 행동 버튼(또는 V)으로 먹이를 주면 친해지고, 다 채우면 동료가 돼요
   - 동료 창(Y, 휴대폰은 더보기)에서 강아지·고양이·토끼를 입양할 수 있어요. 첫 친구는 무료
   - 같이 다니면 종류마다 좋은 점이 있어요(perk) */
const PET_MAX = 6, isPal = m => !!(m && m.pal && m.wild && !m.hostile), petIs = i => { const p = activePet(); return !!p && p.idx === i; };
const PAL = { dog: 5, cat: 6, bunny: 7, fox: 8, bear: 9, dragon: 10 };
function petSpawn() { if (scene === "dun" && dun) dun.pet = activePet() ? { x: player.x - 20, y: player.y, cd: 0 } : null; player.mounted = false; player.hp = Math.min(player.hp, pstats().maxhp); }
function petGo(i) { S.petA = S.pets[i] ? i : -1; petSpawn(); }
function petAdopt(idx) {
  const b = DINOS[idx], cost = S.palFree ? b.adopt : 0; if (!b.adopt) return; if (S.pets.length >= PET_MAX) return say(`동료가 가득 찼어요 (최대 ${PET_MAX}).`, 2000); if (S.bells < cost) return say(`🔔 ${cost}벨이 필요해요.`, 2000);
  S.bells -= cost; S.palFree = 1; S.pets.push({ idx, lv: 1, xp: 0 }); petGo(S.pets.length - 1); sfx("tame"); say(`${b.e} ${obj(b.n)} 가족으로 맞았어요! ${b.perk}.`, 3600); save();
}
let freeArm = -1, freeT = 0;
function petFree(i) {   // 두 번 눌러야 보내줘요
  if (!S.pets[i]) return; if (freeArm !== i || vtimeNow() - freeT > 6) { freeArm = i; freeT = vtimeNow(); return; }
  freeArm = -1; const b = DINOS[S.pets[i].idx]; S.pets.splice(i, 1); if (S.petA === i) { S.petA = -1; petSpawn(); } else if (S.petA > i) S.petA--; say(`${b.e} ${obj(b.n)} 자연으로 돌려보냈어요. 안녕!`, 2400); save();
}
const vtimeNow = () => performance.now() / 1000;
function bodyPets() {
  const st = "display:flex;justify-content:space-between;align-items:center;gap:8px;padding:4px 0", bt = (a, t, x = "") => `<button style="margin:0;padding:3px 11px;${x}" ${a}>${t}</button>`;
  return `<h2>🐾 동료 <small>${S.pets.length}/${PET_MAX}</small></h2>${S.pets.map((p, i) => { const b = DINOS[p.idx], arm = freeArm === i && vtimeNow() - freeT < 6; return `<div style="${st}"><span>${b.e} ${b.n} Lv.${p.lv}<br><small>공격 ${Math.round(b.dmg * (.8 + .25 * p.lv))}${b.ride ? p.idx === PAL.dragon && p.lv < 5 ? " · Lv.5부터 탈 수 있어요" : " · 탈 수 있어요" : ""}${b.perk ? " · " + b.perk : ""}</small></span><span style="display:flex;gap:6px;flex:none">${bt(`data-pet="${i}"`, S.petA === i ? "쉬게 하기" : "동행", S.petA === i ? "background:#dff0c4" : "")}${bt(`data-petfree="${i}"`, arm ? "정말 보낼까요?" : "보내기", "opacity:.8")}</span></div>`; }).join("")}
    ${S.pets.length < PET_MAX ? `<h3>🏡 동물 친구 입양 <small class="hintsm">${S.palFree ? `가진 벨 ${S.bells}` : "첫 친구는 무료예요"}</small></h3>${DINOS.map((b, i) => b.adopt ? `<div style="${st}"><span>${b.e} ${b.n}<br><small>${b.perk}</small></span>${bt(`data-adopt="${i}" ${S.palFree && S.bells < b.adopt ? "disabled" : ""}`, S.palFree ? `🔔 ${b.adopt}` : "무료 입양")}</div>` : "").join("")}` : ""}
    <div><small>들판과 숲에서 만난 동물·공룡에게 먹이(🫐/🥩)를 줘도 동료가 돼요. 여우와 곰은 숲에서만 만날 수 있어요. 대왕 용의 둥지에는 알이 있대요.</small></div>`;
}
{ const h0 = hitMon; hitMon = function (m, mult) { if (isPal(m)) return; return h0.call(this, m, mult); }; }
{ const s0 = shotTarget; shotTarget = function () { const L = dun.mons; dun.mons = L.filter(m => !isPal(m)); try { return s0.call(this); } finally { dun.mons = L; } }; }
function palNear() {   // 행동 버튼이 닿는 순한 동물. 더 가까운 나무·주민이 있으면 그쪽이 먼저예요
  if (!(scene === "dun" && dun && dun.kind === "world") || buildSel || fishing || modal || monNear()) return null; const P = player; let best = null, bd = 62;
  for (const m of dun.mons) if (isPal(m)) { const d = Math.hypot(m.x - P.x, m.y - P.y); if (d < bd) { bd = d; best = m; } }
  if (best) { const t = feelTarget(); if (t && Math.hypot(t.px - P.x, t.py - P.y - 8) < bd) return null; } return best;
}
{ const w0 = worldAct; worldAct = function () {
  const m = palNear(); if (!m) return w0.call(this); const P = player, l = Math.hypot(m.x - P.x, m.y - P.y) || 1; P.dx = (m.x - P.x) / l; P.dy = (m.y - P.y) / l;
  if (S.mat.berry > 0 || S.mat.meat > 0) feed(); else if (!(m.patT > vtime)) { m.patT = vtime + 1.2; m.wt = 2; m.wvx = m.wvy = 0; pAnim("Interact", .6); burst(m.x, m.y - 18, 6, ["#f28cb0", "#ffd0dc"], 40, .7, -50); say(`${m.e} ${obj(m.n)} 쓰다듬었어요. 🫐 열매나 🥩 고기를 주면 친구가 될 수 있어요.`, 2600); }
  return true; }; }
{ const c0 = ctxHint; ctxHint = function () { const m = started && palNear(); return m ? `${m.e} ${S.mat.berry > 0 || S.mat.meat > 0 ? "먹이주기" : "쓰다듬기"}` : c0.call(this); }; }
/* 같이 다닐 때 좋은 점 */
{ const p0 = pstats; pstats = function () { const b = p0(); if (petIs(PAL.cat)) b.crit = Math.min(80, r1(b.crit + 5)); if (petIs(PAL.bunny)) b.ms *= 1.06; if (petIs(PAL.bear)) b.maxhp = Math.round(b.maxhp * 1.1); return b; }; }
{ const g0 = gainXp; gainXp = function (n) { return g0.call(this, petIs(PAL.fox) ? Math.round(n * 1.1) : n); }; }
{ const g0 = gatherYield; gatherYield = function (c, b) { const r = g0.call(this, c, b); if (petIs(PAL.dog) && Math.random() < .3) matAdd(c === 1 ? "wood" : c === 2 ? "stone" : c === 4 ? "ore" : "fiber", 1); return r; }; }
Object.assign(window.__game, { beastsShown: () => dun.mons.map(m => ENT.get(m)).filter(e => e && e.beast && e.g.parent), BEASTK, mkBeast: k => mkBeast(k), mkDino: (...a) => mkDino(...a), petAdopt: i => petAdopt(i), petGo: i => petGo(i), petFree: i => petFree(i), palNear: () => palNear(), bodyPets: () => bodyPets(), pstats: () => pstats(), hint: () => ctxHint(), whirl: () => whirl(), feed: () => feed(), toggleMount: () => toggleMount() });
