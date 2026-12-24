/* ===== 가방 (2026-12-15 분해·버리기·팔기 / 2026-12-16 사용자: 칸 늘리기·재료와 장비 칸 나누기) =====
   - ⚔️ 장비 가방: 장비 1개당 1칸. 처음 30칸 → 작업대 가방으로 40·50·60칸
   - 🧺 재료 가방: 재료·음식은 50개, 수집품(물고기·곤충·화석·조개·꽃·과일·묘목)은 20개까지 한 칸에 겹쳐요. 처음 40칸 → 50·60·80칸
     가구·물약·도구는 칸을 차지하지 않아요
   - 🎒 가방 창: 분류(전체·장비·수집품·음식·재료·가구) → 눌러서 자세히 → 쓰기·🔨 분해·💰 팔기·🗑️ 버리기(수량 선택)
   - 팔기: 상점 옆이면 제값, 그 밖에서는 70%(떠돌이 상인) */
const GEAR_LV = [30, 40, 50, 60], MAT_LV = [40, 50, 60, 80], MSTACK = 50, ISTACK = 20;
S.bagLv = S.bagLv | 0; const bLv = () => Math.min(GEAR_LV.length - 1, S.bagLv);
const gearCap = () => GEAR_LV[bLv()], matCap = () => MAT_LV[bLv()], gearUsed = () => S.bag.length;
const matUsed = () => Object.values(S.mat).reduce((a, v) => a + Math.ceil((v || 0) / MSTACK), 0) + Object.values(S.inv).reduce((a, v) => a + Math.ceil((v || 0) / ISTACK), 0);
const bagFull = () => gearUsed() >= gearCap();   // 장비 가방
const bagCap = gearCap, usedSlots = gearUsed;   // 예전 이름(장비 가방)
function roomFor(cur, st) { return (matCap() - matUsed()) * st + (cur % st ? st - cur % st : 0); }   // 재료 가방에 더 들어갈 수 있는 개수
const canAddInv = (id, n) => n <= roomFor(S.inv[id] || 0, ISTACK);
const matRoom = k => Math.max(0, roomFor(S.mat[k] || 0, MSTACK));
// 분류
const FRUIT = new Set(["apple", "orange", "peach"]), FOODMAT = new Set(FOODS.filter(f => f.src === "mat").map(f => f.k));
const MATP = { wood: 4, stone: 3, fiber: 2, berry: 5, meat: 12, hide: 15, bone: 10, ore: 18, plank: 9, cmeat: 30, soup: 30, gfish: 40 };   // 재료 판매가(벨)
const BAGINFO = {   // 수집품 설명·분해
  crucian: ["연못과 강에서 흔히 잡혀요.", { meat: 1 }], tropical: ["알록달록한 물고기.", { meat: 1 }], puffer: ["가시가 있는 복어.", { meat: 1, bone: 1 }], shark: ["바다의 큰 물고기!", { meat: 3, bone: 2 }],
  moonfish: ["달호수에서 밤에만 잡혀요. 비늘이 은은하게 빛나요.", { meat: 2 }],
  boot: ["누가 버린 낡은 장화.", { hide: 1, fiber: 1 }], butterfly: ["낮에 꽃밭을 날아다녀요.", null], firefly: ["밤에만 반짝여요.", null], fossil: ["땅속에서 찾은 오래된 뼈.", { bone: 3, stone: 1 }],
  shell: ["모래밭에서 주웠어요.", { stone: 2 }], flower: ["마을에 핀 꽃.", { fiber: 1 }], sapling: ["마을 땅에 심으면 과일나무가 돼요.", { wood: 1 }],
  apple: ["먹으면 배부름 +14.", null], orange: ["먹으면 배부름 +14.", null], peach: ["먹으면 배부름 +16.", null],
};
function gearSalvage(it) {
  const r = Math.min(3, it.rar | 0), o = it.slot === "weapon" ? { wood: 1, stone: 1 } : it.slot === "armor" ? { hide: 1, fiber: 1 } : { stone: 1 };
  if (r) o.ore = (o.ore || 0) + r; if (r >= 2) o.bone = (o.bone || 0) + r - 1;
  if (/뼈/.test(it.n)) o.bone = (o.bone || 0) + 1; if (/가죽/.test(it.n)) o.hide = (o.hide || 0) + 1; if (/철/.test(it.n)) o.ore = (o.ore || 0) + 1;
  return o;
}
function furnSalvage(id) { const r = CRAFT2.find(r => r.furn === id); if (!r) return { plank: 2 }; const o = {}; for (const [k, v] of Object.entries(r.cost)) { const h = Math.floor(v / 2); if (h) o[k] = h; } return Object.keys(o).length ? o : { plank: 1 }; }
// 가방 안 물건 목록 → {key, cat, e, n, cnt, unit(1개 판매가), salv(1개 분해 결과)|null, desc, use}
function bagEntries() {
  const out = [];
  S.bag.forEach((it, i) => out.push({ key: "g:" + it.id, cat: "gear", e: it.e, n: it.n, cnt: 1, rc: RD[it.rar], sub: `${RARITY[it.rar].n} · iLv${it.ilvl}`, unit: it.price || 10, salv: gearSalvage(it), desc: statTxt(it.st) || "", use: "착용", gi: i }));
  for (const [k, v] of Object.entries(S.inv)) if (v > 0 && ITEMS[k]) { const inf = BAGINFO[k] || ["", null]; out.push({ key: "i:" + k, cat: FRUIT.has(k) ? "food" : "coll", e: ITEMS[k].e, n: ITEMS[k].n, cnt: v, unit: ITEMS[k].p || 0, salv: inf[1], desc: inf[0], use: FRUIT.has(k) ? "먹기" : k === "sapling" ? "심기" : null, }); }
  if (S.potions > 0) out.push({ key: "p:potion", cat: "food", e: "🧪", n: "물약", cnt: S.potions, unit: 40, salv: null, desc: "체력을 크게 회복해요(F).", use: "마시기" });
  for (const [k, [e, n]] of Object.entries(MAT)) if ((S.mat[k] || 0) > 0) { const food = FOODMAT.has(k), f = FOODS.find(f => f.k === k); out.push({ key: "m:" + k, cat: food ? "food" : "mat", e, n, cnt: S.mat[k], unit: MATP[k] || 3, salv: null, desc: food ? `먹으면 배부름 +${f.f}${f.sta ? " · 스태미나 +" + f.sta : ""}${f.raw ? " (익히면 더 든든)" : ""}` : "제작·건설 재료예요.", use: food ? "먹기" : null }); }
  for (const [k, v] of Object.entries(S.fin)) if (v > 0 && FURN[k]) out.push({ key: "f:" + k, cat: "furn", e: FURN[k].e, n: FURN[k].n, cnt: v, unit: Math.round((FURN[k].p || 100) / 2), salv: furnSalvage(k), desc: "내 집 안이나 지은 집 바닥에 놓을 수 있어요.", use: "놓기" });
  return out;
}
const BCAT = [["all", "전체"], ["gear", "⚔️ 장비"], ["coll", "🐟 수집품"], ["food", "🍙 음식"], ["mat", "🪵 재료"], ["furn", "🛋️ 가구"]];
let bagCat = "all", bagSel = null, bagQty = 1, bagArm = null;
function nearShop() {
  const P = player; if (scene === "out") { const tx = Math.floor(P.x / T), ty = Math.floor((P.y + 8) / T); return Math.abs(tx - (SHOP.x + 1)) <= 4 && Math.abs(ty - (SHOP.y + 1)) <= 4; }
  if (!(scene === "dun" && dun && dun.kind === "world")) return false; const px = Math.floor(P.x / T), py = Math.floor((P.y + 8) / T);
  return poisNear(px - 5, py - 5, px + 5, py + 5).some(p => p.type === "shop" && Math.abs(p.x + p.w / 2 - px) <= 5 && Math.abs(p.y + p.h - 1 - py) <= 5);
}
const sellRate = () => nearShop() ? 1 : .7;
const salvTxt = o => o ? Object.entries(o).map(([k, v]) => `${MAT[k][0]}${v}`).join(" ") : "";
function bodyBag() {
  const all = bagEntries(), list = bagCat === "all" ? all : all.filter(e => e.cat === bagCat), sel = all.find(e => e.key === bagSel) || null;
  if (!sel) bagSel = null;
  const chips = BCAT.map(([k, n]) => { const c = k === "all" ? all.length : all.filter(e => e.cat === k).length; return `<button class="bchip${bagCat === k ? " on" : ""}" data-bcat="${k}">${n} <i>${c}</i></button>`; }).join("");
  const tiles = list.map(e => `<button class="btile${e.key === bagSel ? " on" : ""}" data-bsel="${e.key}" style="${e.rc ? `--rc:${e.rc}` : ""}"><b>${e.e}</b><span>${e.n}</span>${e.cnt > 1 ? `<i>${e.cnt}</i>` : ""}${e.cat === "gear" ? `<em>${e.sub.split(" ·")[0]}</em>${gainBadge(S.bag[e.gi])}` : ""}</button>`).join("") || `<div class="bempty">${bagCat === "all" ? "가방이 비어 있어요. 채집·낚시·사냥으로 물건을 모아 보세요." : "이 분류에는 아직 물건이 없어요."}</div>`;
  let det = `<div class="bdet empty"><small>물건을 누르면 자세히 보고 쓰기·분해·팔기·버리기를 할 수 있어요.</small></div>`;
  if (sel) {
    const q = Math.max(1, Math.min(sel.cnt, bagQty)), rate = sellRate(), price = Math.round(sel.unit * q * rate), arm = bagArm === sel.key;
    const salv = sel.salv ? Object.fromEntries(Object.entries(sel.salv).map(([k, v]) => [k, v * q])) : null;
    det = `<div class="bdet"><div class="bdh"><b>${sel.e}</b><div><h3 style="${sel.rc ? `color:${sel.rc}` : ""}">${sel.n}${sel.cnt > 1 ? ` <small>×${sel.cnt}</small>` : ""}</h3><small>${sel.sub ? sel.sub + " · " : ""}${sel.desc}</small></div></div>${sel.cat === "gear" ? cmpHtml(S.bag[sel.gi]) : ""}
      ${sel.cnt > 1 ? `<div class="bqty"><button data-bq="-">−</button><span>${q}개</span><button data-bq="+">＋</button><button data-bq="half">절반</button><button data-bq="all">전부</button></div>` : ""}
      <div class="bacts">${sel.use ? `<button data-bact="use">✋ ${sel.use}</button>` : ""}
      ${salv ? `<button data-bact="salv">🔨 분해 <small>${salvTxt(salv)}</small></button>` : ""}
      ${sel.unit > 0 ? `<button data-bact="sell">💰 팔기 <small>+${price.toLocaleString()}벨${rate < 1 ? " (70%)" : ""}</small></button>` : ""}
      <button data-bact="drop" class="${arm ? "warn" : "ghost"}">🗑️ ${arm ? "정말 버릴까요? 한 번 더" : "버리기"}</button></div>
      ${rate < 1 && sel.unit > 0 ? `<small class="bnote">상점 옆에서 팔면 제값(100%)을 받아요.</small>` : ""}</div>`;
  }
  const bar = (ic, n, u, c) => `<div class="bcap"><span class="bl">${ic} ${n}</span><div class="bbar"><i style="width:${Math.min(100, u / c * 100).toFixed(0)}%" class="${u >= c ? "full" : ""}"></i></div><span><b>${u}</b>/${c}칸</span></div>`;
  return `<h2>🎒 가방 <small class="bbell">🔔 ${S.bells.toLocaleString()}벨</small></h2>${bar("⚔️", "장비", gearUsed(), gearCap())}${bar("🧺", "재료", matUsed(), matCap())}
    <small class="bhint">장비 1개 1칸 · 재료·음식 50개, 수집품 20개씩 한 칸 · 가구는 칸 밖${S.bagLv < GEAR_LV.length - 1 ? " · 작업대에서 더 큰 가방" : ""}</small>
    <div class="bchips">${chips}</div><div class="bgrid">${tiles}</div>${det}`;
}
function bagTake(sel, q) {   // 가방에서 q개 빼기
  const [t, k] = [sel.key[0], sel.key.slice(2)];
  if (t === "g") { const i = S.bag.findIndex(it => String(it.id) === k); if (i >= 0) S.bag.splice(i, 1); }
  else if (t === "i") S.inv[k] = Math.max(0, (S.inv[k] || 0) - q);
  else if (t === "m") S.mat[k] = Math.max(0, (S.mat[k] || 0) - q);
  else if (t === "f") S.fin[k] = Math.max(0, (S.fin[k] || 0) - q);
  else if (t === "p") S.potions = Math.max(0, S.potions - q);
}
function bagAct(a) {
  const sel = bagEntries().find(e => e.key === bagSel); if (!sel) return;
  const q = Math.max(1, Math.min(sel.cnt, bagQty)), t = sel.key[0], k = sel.key.slice(2);
  if (a === "drop") { if (bagArm !== sel.key) { bagArm = sel.key; return renderGear(); } bagArm = null; bagTake(sel, q); sfx("pick"); say(`🗑️ ${sel.e} ${sel.n} ${q}개를 버렸어요.`, 1600); }
  else if (a === "sell") { const g = Math.round(sel.unit * q * sellRate()); bagTake(sel, q); S.bells += g; sfx("coin"); say(`💰 ${sel.e} ${sel.n} ${q}개 → ${g.toLocaleString()}벨`, 1800); }
  else if (a === "salv") { if (!sel.salv) return; bagTake(sel, q); for (const [m, v] of Object.entries(sel.salv)) S.mat[m] = (S.mat[m] || 0) + v * q; sfx("chop"); profAdd("craft"); say(`🔨 ${sel.e} ${sel.n} ${q}개를 분해했어요: ${salvTxt(Object.fromEntries(Object.entries(sel.salv).map(([m, v]) => [m, v * q])))}`, 2400); }
  else if (a === "use") {
    if (t === "g") { const i = S.bag.findIndex(it => String(it.id) === k); bagSel = null; return equipBag(i); }
    if (t === "f") { closeShop(); return say(`${sel.e} 내 집 안에서 끌어 놓거나, 건설(B) → 가구 놓기로 지은 집에 놓아요.`, 2800); }
    if (t === "p") { if (scene !== "dun") return say("🧪 물약은 모험 중(체력이 줄었을 때)에 마셔요.", 1800); drinkPotion(); }
    else if (k === "sapling") { closeShop(); return say("🌱 마을 땅을 바라보고 🌱 심기(5)를 눌러요.", 2200); }
    else { const f = FOODS.find(f => f.k === k); if (f) { if (S.surv.food >= 97) return say("🙂 배가 불러요.", 1400); bagTake(sel, 1); S.surv.food = Math.min(100, S.surv.food + f.f); if (f.sta) player.sta = Math.min(100, player.sta + f.sta); sfx("potion"); say(`😋 ${f.n}을(를) 먹었어요. 배부름 ${Math.round(S.surv.food)}`, 1600); } }
  }
  if (!bagEntries().some(e => e.key === bagSel)) bagSel = null;
  bagQty = 1; hud(); save(); renderGear();
}
$("gear").addEventListener("click", e => {
  const b = e.target.closest("[data-bcat],[data-bsel],[data-bq],[data-bact]"); if (!b) return; e.stopPropagation(); sfx("ui");
  if (b.dataset.bcat) { bagCat = b.dataset.bcat; bagSel = null; }
  else if (b.dataset.bsel) { bagSel = bagSel === b.dataset.bsel ? null : b.dataset.bsel; bagQty = 1; bagArm = null; }
  else if (b.dataset.bq) { const sel = bagEntries().find(e => e.key === bagSel), n = sel ? sel.cnt : 1, v = b.dataset.bq; bagQty = v === "+" ? Math.min(n, bagQty + 1) : v === "-" ? Math.max(1, bagQty - 1) : v === "half" ? Math.max(1, Math.floor(n / 2)) : n; bagArm = null; }
  else if (b.dataset.bact) return bagAct(b.dataset.bact);
  renderGear();
}, true);
// 더 큰 가방(작업대)
CRAFT2.push(
  { id: "bag1", g: "bag", bench: 1, e: "🎒", n: "가죽 가방", cost: { hide: 4, fiber: 6, plank: 2 }, bag: 1, d: "장비 40칸 · 재료 50칸" },
  { id: "bag2", g: "bag", bench: 1, e: "🎒", n: "튼튼한 가방", cost: { hide: 8, fiber: 10, plank: 4, ore: 2 }, bag: 2, d: "장비 50칸 · 재료 60칸" },
  { id: "bag3", g: "bag", bench: 1, e: "🎒", n: "모험가 가방", cost: { hide: 12, fiber: 14, plank: 6, ore: 4, bone: 4 }, bag: 3, d: "장비 60칸 · 재료 80칸" },
);
window.__bagApi = { used: () => matUsed(), cap: () => matCap(), gearUsed: () => gearUsed(), gearCap: () => gearCap(), rate: () => sellRate(), entries: () => bagEntries() };
