/* ===== 마을을 월드 안으로 합치기 (2026-11-29 사용자: 맵 넘어갈 때 이상함 → 진행) =====
   예전: 마을은 따로 된 장면(scene "out")이라 경계를 넘을 때 카메라·조명·버튼·사람이 바뀌었어요.
   이제: 마을 장면에 들어가지 않고 늘 넓은 세상(월드) 안에 있어요. 마을의 기존 코드(과일나무·꽃·연못 낚시·곤충·화석·상점·동굴·주민)는
   그대로 두고, 월드에서 '마을 좌표계'로 잠깐 바꿔서(inVilFrame) 실행해요. 마을 지형·건물은 원래도 월드 위치에 그려지고 있었어요.
   집 안(scene "home")은 그대로예요(문으로 걸어 들어가는 실내). */
const VMERGE = true;
const inVreg = (x, y) => { const V = WORLD && WORLD.vreg; return !!V && x >= V.x && x < V.x + W && y >= V.y && y < V.y + H; };
// 마을 좌표계에서 fn 실행: 플레이어 좌표를 마을 기준으로, scene을 "out"으로 잠깐 바꿨다가 돌려놓아요.
// fn이 장면을 바꾸면(동굴 입장 등) 되돌리지 않아요.
function inVilFrame(fn) {
  const V = WORLD.vreg, ox = V.x * T, oy = V.y * T, P = player, sc = scene, sd = dun;
  P.x -= ox; P.y -= oy; scene = "out"; dun = null;
  try { return fn(); }
  finally { if (scene === "out") { scene = sc; dun = sd; P.x += ox; P.y += oy; } }
}
// 마을 칸이 막혀 있는지(연못·건물·나무·바위) — 장면과 상관없이
const vilSolid = (x, y) => terrain[y][x] === "w" || inRect(HOUSE, x, y) || inRect(SHOP, x, y) || inRect(CAVE, x, y) || !!treeAt(x, y) || !!rockAt(x, y);
{ const ws = wsolid; wsolid = function (x, y) { if (VMERGE && inVreg(x, y)) return vilSolid(x - WORLD.vreg.x, y - WORLD.vreg.y); return ws.call(this, x, y); }; }
const inWorld = () => scene === "dun" && dun && dun.kind === "world";
function vilFacing() { if (!VMERGE || !inWorld() || !WORLD || !WORLD.vreg) return false; const P = player; return inVreg(Math.floor((P.x + P.dx * 26) / T), Math.floor((P.y + 8 + P.dy * 26) / T)); }
// 월드 행동: 마을 쪽을 바라보면 마을 행동(도구 자동). 몬스터가 가까우면 공격이 먼저
{ const wa = worldAct; worldAct = function () {
  if (!fishing && !buildSel && vilFacing() && !dun.mons.some(m => !(m.wild && !m.hostile) && Math.hypot(m.x - player.x, m.y - player.y) < 72)) { inVilFrame(() => act()); if (fishing && inWorld() && !fishing.wv) { fishing.tx += WORLD.vreg.x; fishing.ty += WORLD.vreg.y; fishing.wv = 1; } return true; }   // 마을 연못 낚시는 월드 낚시로 이어서 처리
  return wa.call(this); }; }
// 마을 안에는 건설 금지
{ const bp = buildPlace; buildPlace = function (tx, ty) { if (inVreg(tx, ty)) return say("마을 안에는 지을 수 없어요.", 1400); return bp.call(this, tx, ty); }; }
// 마을 장면으로 들어가는 모든 길(시작·동굴에서 나오기·포털)은 바로 월드로
function vilToWorld() { if (VMERGE && scene === "out" && started) { getWorld(); seamToWorld(); } }
/* 그리기: 마을 주민·동물·나무·꽃·곤충을 마을 좌표계로 그리고, 이름표는 월드 좌표로 옮겨요 */
function drawVillageEntsW() {
  if (!VMERGE || !inWorld()) return drawVillageEnts(false);
  const n0 = labels.length, P = player, V = WORLD.vreg, near = Math.abs(P.x / T - (V.x + W / 2)) < W && Math.abs((P.y + 8) / T - (V.y + H / 2)) < H;
  inVilFrame(() => { drawVillageEnts(near); if (near) { labelT("다람쥐 상점", SHOP.x + SHOP.w / 2, SHOP.y + SHOP.h + .3, .3); labelT("던전 입구", CAVE.x + CAVE.w / 2, CAVE.y + CAVE.h + .35, .3); labelT("🏠 내 집 ←", G.gateX, G.gateZ + .3, .3); labelT("🏘️ 마을 광장 ↑", 15, -.6, .3); } });
  for (let i = n0; i < labels.length; i++) { labels[i].x += V.x; labels[i].z += V.y; }
}
// 데스크톱: 5 = 묘목 심기(마을 땅을 바라볼 때)
addEventListener("keydown", e => { if (e.code === "Digit5" && !e.repeat && started && !modal && !buildSel && vilFacing()) { e.stopImmediatePropagation(); if (!(S.inv.sapling > 0)) return say("🌱 묘목이 없어요. 다람쥐 상점에서 살 수 있어요.", 1800); inVilFrame(() => { player.tool = 4; act(); player.tool = 0; }); } }, true);
Object.assign(window.__game, { KIT, holdPose: (clip, t) => { if (curPE) curPE.hold = clip ? { clip, t } : null; }, clipNames: () => Object.keys(KAY.clips), mkChibi: (...a) => mkChibi(...a), setLookYaw: v => { lookYaw = v; lookManT = vtime + 999; }, labelTexts: () => LAST_LABELS, inVreg, vilFacing, inVilFrame: f => inVilFrame(f), villageTick: dt => villageTick(dt) });
// 처음 소개 창 없이 바로 시작(2026-12-16). 소개 창 안의 그래픽 정보(#gfxinfo)는 설정에서 쓰려고 그대로 둬요
$("help").hidden = true; begin();
