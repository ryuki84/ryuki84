/* ===== 조작감 (2026-12-16 사용자: 전체적인 조작감과 UI/UX 개선) =====
   - 자동 조준: 행동 버튼을 누르면 가까운 나무·바위·덤불·광석·작업대·모닥불·침대·밭·장소·주민·과일나무·꽃 쪽으로 돌아서 행동해요
     (정확히 바라보지 않아도 돼요). 몬스터가 가까우면 공격이 먼저라 조준하지 않아요
   - 대상 표시: 지금 행동 버튼이 무엇에 쓰일지 바닥에 둥근 표시
   - 진동(휴대폰): 채집·타격·피격 때 짧게
   - 알림: 같은 알림이 연달아 오면 다시 깜빡이지 않고 시간만 늘려요 */
const FEEL = { tgt: null, t: 0 };
const AIM_CELLS = new Set([1, 2, 3, 4, 5, CELL.FIRE, CELL.BED, CELL.FARM, CELL.BENCH]);
const monNear = () => dun && dun.mons && dun.mons.some(m => !(m.wild && !m.hostile) && Math.hypot(m.x - player.x, m.y - player.y) < 72);
function feelTarget() {   // 월드에서 가장 그럴듯한 대상 {px,py(월드 픽셀), tx,ty}
  if (!(scene === "dun" && dun && dun.kind === "world") || buildSel || fishing || modal || monNear()) return null;
  const P = player, fx = P.x, fy = P.y + 8, ptx = Math.floor(fx / T), pty = Math.floor(fy / T), l = Math.hypot(P.dx, P.dy) || 1, ux = P.dx / l, uy = P.dy / l;
  let best = null, bs = 1e9;
  const consider = (px, py, tx, ty, R) => { const dx = px - fx, dy = py - fy, d = Math.hypot(dx, dy); if (d > R || d < 1) return; const cos = (dx * ux + dy * uy) / d, sc = d * (1.5 - .5 * cos); if (sc < bs) { bs = sc; best = { px, py, tx, ty }; } };
  const V = WORLD.vreg, inV = V && inVreg(ptx, pty);
  for (let y = pty - 2; y <= pty + 2; y++) for (let x = ptx - 2; x <= ptx + 2; x++) {
    if (inVreg(x, y)) continue;
    if (AIM_CELLS.has(wc(x, y)) || interAt(x, y)) consider((x + .5) * T, (y + .5) * T, x, y, T * 1.6);
  }
  for (const v of dun.vil) consider(v.x, v.y + 8, Math.floor(v.x / T), Math.floor((v.y + 8) / T), T * 1.5);
  if (V && (inV || Math.abs(ptx - (V.x + W / 2)) < W / 2 + 3 && Math.abs(pty - (V.y + H / 2)) < H / 2 + 3)) {   // 마을(로컬 좌표 → 월드)
    const ox = V.x * T, oy = V.y * T, R = T * 1.3;
    for (const t of trees) consider(ox + (t.x + .5) * T, oy + (t.y + .5) * T, V.x + t.x, V.y + t.y, R);
    for (const f of flowers) if (!(f.back > 0)) consider(ox + (f.x + .5) * T, oy + (f.y + .5) * T, V.x + f.x, V.y + f.y, R);
    for (const v of villagers) consider(ox + v.x, oy + v.y + 8, V.x + Math.floor(v.x / T), V.y + Math.floor((v.y + 8) / T), R);
    for (const r of [SHOP, CAVE]) consider(ox + (r.x + r.w / 2) * T, oy + (r.y + r.h - .5) * T, V.x + Math.floor(r.x + r.w / 2), V.y + r.y + r.h - 1, T * 1.8);
  }
  return best;
}
function aimAt(t) { const P = player, dx = t.px - P.x, dy = t.py - (P.y + 8), l = Math.hypot(dx, dy) || 1; P.dx = dx / l; P.dy = dy / l; }
{ const a0 = attack; attack = function (held) { if (!(player.vx || player.vy) || held) { const t = feelTarget(); if (t) aimAt(t); } return a0.call(this, held); }; }   // 움직이는 중에는 가는 방향 그대로
// 행동 안내도 같은 대상으로(조준 방향을 잠깐 써서 계산)
{ const h0 = ctxHint; ctxHint = function () { const t = !(player.vx || player.vy) ? feelTarget() : null; if (!t) return h0(); const P = player, ox = P.dx, oy = P.dy; aimAt(t); try { return h0(); } finally { P.dx = ox; P.dy = oy; } }; }
// 대상 표시: 바닥 둥근 표시(건설 중이 아닐 때)
{ const wc0 = worldCursor; worldCursor = function () { wc0.call(this); if (buildSel || modal || !started) return; FEEL.tgt = !(player.vx || player.vy) ? feelTarget() : null; const c = G.cursor; if (FEEL.tgt) { cursorAt(FEEL.tgt.tx, FEEL.tgt.ty, .05); c.material.color.setHex(0xfff3c0); } else c.visible = false; }; }
// 진동(휴대폰, 지원하는 기기만)
const buzz = ms => { try { if (TOUCHY && navigator.vibrate) navigator.vibrate(ms); } catch (_) {} };
{ const g0 = worldGather; worldGather = function () { const r = g0.apply(this, arguments); buzz(8); return r; }; }
{ const d0 = damageP; damageP = function (n) { const h = player.hp; const r = d0.call(this, n); if (player.hp < h) buzz(28); return r; }; }
// 알림: 같은 글이면 다시 깜빡이지 않고 시간만 늘려요
{ const s0 = say; say = function (text, ms = 2600) { const m = $("msg"); if (!m.hidden && m.textContent === text) { clearTimeout(msgTimer); msgTimer = setTimeout(() => m.hidden = true, ms); return; } m.classList.remove("pop"); void m.offsetWidth; m.classList.add("pop"); return s0.call(this, text, ms); }; }
Object.assign(window.__game, { feelTarget: () => feelTarget(), attack: h => attack(h) });   // 테스트도 감싼 최신 attack을 쓰게
