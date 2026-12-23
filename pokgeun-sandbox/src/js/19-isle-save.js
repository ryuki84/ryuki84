/* ===== 예전 저장을 새 섬으로 옮기기 (2026-12-23, S.wver 2 → 3) =====
   땅 모양이 완전히 바뀌어서 밖에 지은 것은 그대로 둘 수 없어요. 그래서
   - 옮기기 전 저장을 통째로 SAVE_KEY + ".before-isle"에 남겨 두고
   - 지은 벽·바닥·작업대 등은 든 재료 그대로, 밖에 놓은 가구는 가구로, 심은 씨앗은 열매로, 따로 심은 나무는 묘목으로 돌려드려요
   - 레벨·가방·장비·집 안·이야기 진행·애완동물은 건드리지 않아요 */
function isleMove() {
  const E = S.wedits || {}, keys = Object.keys(E), got = {}, fin = {}; let n = 0; const mat = (k, v) => { got[k] = (got[k] || 0) + v; };
  if (S.wver === 2) { try { const raw = lsGet(SAVE_KEY); if (raw && !lsGet(SAVE_KEY + ".before-isle")) localStorage.setItem(SAVE_KEY + ".before-isle", raw); } catch (e) {} }
  for (const k of keys) { const c = E[k], b = BUILD.find(b => b.code === c), f = CODE_FURN(c); if (b) { n++; for (const m in b.cost) mat(m, b.cost[m]); } else if (f) { n++; fin[f] = (fin[f] || 0) + 1; if (S.wfloor && S.wfloor[k]) mat("plank", 1); } }
  const crops = Object.keys(S.crops || {}).length; if (crops) mat("berry", crops);
  const extra = S.wver === 2 ? Math.max(0, trees.length - 10) : 0; if (extra) S.inv.sapling = (S.inv.sapling || 0) + extra;
  for (const m in got) S.mat[m] = (S.mat[m] || 0) + got[m]; for (const f in fin) S.fin[f] = (S.fin[f] || 0) + fin[f];
  if (S.wver === 2) trees.splice(0, trees.length, ...seedTrees.map(t => ({ ...t })));
  const keep = (o, k) => o && o[k] ? { [k]: o[k] } : {};
  Object.assign(S, { wver: 3, wedits: {}, wfloor: {}, crops: {}, wpos: null, wspawn: null, disc: "", disc2: "", wp: {}, wcl: keep(S.wcl, "wsummit"), wopen: keep(S.wopen, "wsummitc"), wreg: {} }); delete S.land;
  if (!n && !extra && !crops) return;
  const L = Object.entries(got).map(([k, v]) => `${MAT[k][0]}${v}`); if (Object.keys(fin).length) L.push(`🛋️${Object.values(fin).reduce((a, b) => a + b, 0)}`); if (extra) L.push(`🌱${extra}`);
  setTimeout(() => say(`🏝️ 포근 마을이 새 섬으로 이사했어요! 밖에 지었던 것은 재료로 돌려드렸어요. (${L.join(" ")})`, 9000), 2600);
}
