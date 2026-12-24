/* ===== 장비 비교 · 자동 장착 (2026-12-24 사용자: 비교해서 좋은 걸 자동으로) =====
   - 전투력 gearPower(eq): 그 장비를 꼈을 때의 pstats(직업·세트·동료 효과 포함)로 공격과 버티는 힘을 함께 계산해요
   - 새로 얻은 장비(S.autoId보다 번호가 큰 것)만 자동으로 껴요. 그래서 직접 바꿔 낀 장비를 제멋대로 되돌리지 않아요
   - 무기는 지금 쓰는 종류만. S.auto.any를 켜면 다른 종류도 껴요 */
S.auto = { on: 1, any: 0, ...S.auto }; S.autoId ??= 0;
const STATN = { dmg: "공격력", maxhp: "체력", armor: "방어", crit: "치명타", as: "공속", ms: "이속", ls: "흡혈" };
function statsWith(eq) { const o = S.eq; S.eq = eq; try { return pstats(); } finally { S.eq = o; } }
function gearPower(eq = S.eq) { const b = statsWith(eq), off = b.dmg * (1 + b.crit / 100) * b.as * (1 + b.ls * .012), def = b.maxhp * (1 + b.armor / 100); return Math.pow(off, .55) * Math.pow(def, .45) * Math.pow(b.ms, .3); }
const wear = (it, eq = S.eq) => ({ ...eq, [it.slot]: it }), kindOk = it => S.auto.any || it.slot !== "weapon" || !S.eq.weapon || it.e === S.eq.weapon.e;
const gearGain = it => gearPower(wear(it)) / gearPower() - 1;   // 끼면 전투력이 얼마나 달라지는지(비율)
function gainBadge(it) { const g = Math.round(gearGain(it) * 100); return `<em class="gup ${g > 0 ? "up" : g < 0 ? "dn" : ""}">${g > 0 ? "▲" : g < 0 ? "▼" : "="}${g ? Math.abs(g) + "%" : ""}</em>`; }
function statDiff(a, b) { return Object.keys(STATN).map(k => { const m = k === "as" || k === "ms" ? 100 : 1, x = Math.round(a[k] * m * 10) / 10, y = Math.round(b[k] * m * 10) / 10; return x === y ? null : { k, x, y, d: r1(y - x), u: k === "dmg" || k === "maxhp" || k === "armor" ? "" : "%" }; }).filter(Boolean); }
function cmpHtml(it) {   // 가방 자세히 보기: 지금 낀 것과 비교
  const cur = S.eq[it.slot], L = statDiff(statsWith(S.eq), statsWith(wear(it)));
  return `<div class="gcmp"><div><small>지금: ${cur ? `${cur.e} ${cur.n}` : "비어 있음"}</small> ${gainBadge(it)}</div>${L.map(q => `<span class="${q.d > 0 ? "up" : "dn"}">${STATN[q.k]} ${q.x}→<b>${q.y}</b>${q.u}</span>`).join("") || "<small>능력치가 같아요</small>"}</div>`;
}
function wearAll(eq) {   // 가방과 바꿔 끼기. 가방 칸 수는 늘지 않아요(빈 칸에 끼면 오히려 줄어요)
  const L = []; for (const k of ["weapon", "armor", "ring"]) { const it = eq[k], old = S.eq[k]; if (it === old || !it) continue; const i = S.bag.indexOf(it); if (i < 0) continue; S.bag.splice(i, 1); if (old) S.bag.push(old); S.eq[k] = it; L.push(it); } return L;
}
function autoSay(L, a, b) { const t = statDiff(a, b).filter(q => q.d > 0).slice(0, 3).map(q => `${STATN[q.k]} +${q.d}${q.u}`).join(" · "); sfx("gear"); say(`⚡ ${L.length > 1 ? `장비 ${L.length}개` : `${L[0].e} ${L[0].n}`} 자동 장착!${t ? ` ${t}` : ""}`, 3400); }
function autoGear() {   // 새로 얻은 장비 살피기
  const fresh = S.bag.filter(it => it.id > S.autoId); if (!fresh.length) return; S.autoId = Math.max(S.autoId, ...fresh.map(it => it.id)); if (!S.auto.on) return;
  const a = statsWith(S.eq), on = new Set();
  for (const it of fresh) {
    if (!kindOk(it)) continue; let best = null, bp = gearPower() * 1.004; const tryEq = eq => { const p = gearPower(eq); if (p > bp) { bp = p; best = eq; } }; tryEq(wear(it));
    if (it.set) {   // 같은 세트 짝이 가방에 있으면 함께 꼈을 때도 재요
      const mates = S.bag.filter(o => o !== it && o.set === it.set && o.slot !== it.slot && kindOk(o)); for (const m of mates) { tryEq(wear(m, wear(it))); for (const n of mates) if (n.slot !== m.slot) tryEq(wear(n, wear(m, wear(it)))); }
    }
    if (best) wearAll(best).forEach(x => on.add(x));
  }
  const L = [...on].filter(it => S.eq[it.slot] === it); if (L.length) { afterGear(); autoSay(L, a, statsWith(S.eq)); }
}
function bestGear() {   // "가장 좋은 장비로" 단추: 가방 전체에서 가장 센 조합
  const pick = k => { const L = S.bag.filter(it => it.slot === k && kindOk(it)).map(it => [it, gearPower(wear(it))]).sort((x, y) => y[1] - x[1]); return [S.eq[k], ...L.filter(([it], i) => i < 5 || it.set).slice(0, 14).map(q => q[0])]; };
  const a = statsWith(S.eq); let best = null, bp = gearPower() * 1.0001; for (const weapon of pick("weapon")) for (const armor of pick("armor")) for (const ring of pick("ring")) { const eq = { weapon, armor, ring }, p = gearPower(eq); if (p > bp) { bp = p; best = eq; } }
  const L = best ? wearAll(best) : []; if (!L.length) { say("👍 이미 가장 좋은 장비를 끼고 있어요.", 1800); return 0; } afterGear(); autoSay(L, a, statsWith(S.eq)); return L.length;
}
const autoBar = () => `<div class="autob"><button data-auto="best">⚡ 가장 좋은 장비로</button><button data-auto="on" class="tg${S.auto.on ? " on" : ""}">자동 장착 ${S.auto.on ? "켜짐" : "꺼짐"}</button><button data-auto="any" class="tg${S.auto.any ? " on" : ""}">${S.auto.any ? "무기 종류도 바꾸기" : "쓰던 무기 종류만"}</button></div>`;
$("gear").addEventListener("click", e => { const b = e.target.closest("[data-auto]"); if (!b) return; e.stopPropagation(); sfx("ui"); const k = b.dataset.auto; if (k === "best") bestGear(); else { S.auto[k] = S.auto[k] ? 0 : 1; save(); } renderGear(); }, true);
{ const u0 = updateDun; updateDun = function (dt) { const r = u0.call(this, dt); if (dun && !TITLE.on && !modal && (dun.agT = (dun.agT || 0) + dt) > .3) { dun.agT = 0; autoGear(); } return r; }; }
