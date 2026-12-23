#!/usr/bin/env node
// 포근 마을 시나리오 테스트 실행기
//   npm test               전체 실행
//   npm test -- arena maze 이름으로 골라 실행
//   npm run test:quick     서버·실사 시나리오를 빼고 빠르게
// 각 시나리오는 별도 node 프로세스로 실행되고 "@@RESULT {json}" 한 줄을 출력해요. 여기서 그 값을 판정해요.
const { spawn } = require('child_process'), path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '..'), OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
const SERVER_PORT = +process.env.TEST_PORT || 3099;   // 여러 묶음을 동시에 돌릴 때는 TEST_PORT를 다르게
const T = { toon: { QS: '?style=toon' } };

// 판정: 실패 사유 목록을 돌려줘요(빈 배열 = 통과)
const need = (cond, msg) => cond ? [] : [msg];
const S = [
  { name: 'sandbox_features', env: T.toon, check: r => [...need(r.feat && Object.values(r.feat).every(v => v === false), '전투 중심 기능·멀티플레이 꺼짐'), ...need(r.dock?.length && !r.dock.includes('king') && !r.dock.includes('arena'), '메뉴에 왕국·아레나 없음'), ...need(r.panelOpened === false, 'L·Y 단축키로 창 안 열림'), ...need(r.world?.demon === false && r.world?.towns > 0, '월드에 마왕성 없음·마을 유지'), ...need(r.elite?.made === 1500 && r.elite?.n === 0, '기본 몬스터 생성·정예 없음'), ...need(r.storyLine === 0, '왕국 스토리 안내 없음')] },
  { name: 'world_cave_portal', env: T.toon, check: r => [...need(r.cave?.inDun?.scene === 'dun', '동굴 입장'), ...need(r.cave?.after?.kind === 'world', '월드 복귀'), ...need(r.portal?.scene === 'dun' && r.portal?.inV, '포털로 마을(월드 안)'), ...need(r.save?.bytes > 0, '저장')] },
  { name: 'graphics_quality', env: T.toon, check: r => [...need(r.cycle?.length === 3, '화질 3단계 순환'), ...need(r.saved === 'high', '화질 저장'), ...need(!!r.mobileDefault, '모바일 기본값')] },
  { name: 'player_anim', env: T.toon, check: r => [...need(r.runOk, '달리기 전환'), ...need(r.stopOk, '멈춤 전환'), ...need(r.atkOk, '공격 동작'), ...need(r.afterOk, '공격 후 무기 대기'), ...need(r.hitOk, '피격 동작')] },
  { name: 'camera_move', env: T.toon, check: r => [...need(r.yaw0_up?.[1] < 0 && Math.abs(r.yaw0_up?.[0]) < 4, '카메라 0°: 위=북'), ...need(r.yaw90_up?.[0] < 0 && Math.abs(r.yaw90_up?.[1]) < 4, '카메라 90°: 위=서'), ...need(r.yaw90_right?.[1] < 0 && Math.abs(r.yaw90_right?.[0]) < 4, '카메라 90°: 오른쪽=북'), ...need(r.yaw0_right?.[0] > 0, '카메라 0°: 오른쪽=동')] },
  { name: 'seamless_regions', env: T.toon, check: r => [...need(r.start?.sc === 'dun' && r.start?.inV, '시작부터 월드 안의 마을'), ...need(r.leftOk && r.left?.sc === 'dun' && !r.left?.inV, '마을→바깥 걸어서(장면 그대로)'), ...need(r.inHome?.sc === 'home' && r.outHome?.sc === 'dun', '집 들어갔다 나오기'), ...need(r.backOk && r.back?.inV && r.back?.sc === 'dun', '광장→마을 걸어서'), ...need(r.scenesWhileWalking?.length === 1 && r.scenesWhileWalking[0] === 'dunworld', '걷는 동안 장면이 바뀌지 않음'), ...need(/포근 마을/.test(r.area || ''), '마을 이름')] },
  { name: 'seamless_regions_real', file: 'seamless_regions', args: ['real'], env: { QS: '?style=real' }, slow: true, check: r => [...need(r.start?.sc === 'dun' && r.leftOk && r.left?.sc === 'dun', '마을→바깥(실사)'), ...need(r.inHome?.sc === 'home', '집(실사)'), ...need(r.backOk && r.back?.inV, '바깥→마을(실사)')] },
  { name: 'ui_dock', env: T.toon, check: r => [...need(r.gear, '메뉴로 장비창 열기'), ...need(r.closed, '✕로 닫기'), ...need(r.dash, '스킬 바 클릭')] },
  { name: 'drag_drop', env: T.toon, check: r => [...need(r.weaponNow === '테스트 도끼', '무기 칸에 끌어 착용'), ...need(r.ringWrongSlot === null, '맞지 않는 칸 거부'), ...need(r.ringNow === '테스트 반지', '반지 착용'), ...need(r.ringAfterUnequip?.[0] === null, '가방으로 끌어 해제'), ...need(r.sold?.[0] === 0 && r.sold?.[1] > 0, '판매대로 끌어 판매'), ...need(r.furn?.[0] === 1, '가구 끌어 배치')] },
  { name: 'maze', env: T.toon, check: r => [...need(r && r.mons > 0, '미궁 몬스터'), ...need(r && r.clear, '소탕 처리')] },
  { name: 'dino_models', env: T.toon, check: r => need(r === 5, '공룡 5마리 배치') },
  { name: 'pbr_probe', env: { QS: '?style=real' }, slow: true, check: r => [...need(r.env === true, '실사 환경광 유지'), ...need(r.url === '', '툰으로 강제 전환 안 됨')] },
  { name: 'save_system', env: T.toon, check: r => [...need(r.migrate?.sv === 4 && r.migrate?.tools === true && r.migrate?.bells === 777 && r.migrate?.lv === 5 && r.migrate?.room === 1 && r.migrate?.apple === 2, '예전 저장 마이그레이션(내용 보존)'), ...need(r.migrate?.oldDisc === false, '예전 지도 문자열 정리'), ...need(r.corrupt?.bells === 555 && /bak1/.test(r.corrupt?.from) && r.corrupt?.kept, '손상 시 백업 복구·원본 보관'), ...need(r.quota?.ok === false && r.quota?.warned, '저장 실패 알림'), ...need(typeof r.badImport === 'string' && r.badImport.length > 0, '잘못된 파일 거부'), ...need(r.afterImport?.bells === 4321, '내보내기→가져오기 왕복'), ...need(r.afterImport?.baks >= 1, '가져오기 전 자동 백업'), ...need(r.ui, '저장 관리 화면')] },
  { name: 'monster_models', env: T.toon, check: r => { const six = ['Idle', 'Walk', 'Run', 'Attack', 'Hit', 'Death']; return [...need(r.models?.length >= 12 && r.models.every(m => six.every(k => m.clips[k])), '일반 7종+정예 5종 모델·6동작 클립'), ...need(r.ents?.length === 7 && r.ents.every(e => e.mon && e.cur === 'Idle'), '모델 표시·대기'), ...need(r.walkOk && r.runOk, '걷기·달리기'), ...need(r.windStarted && r.duringWind?.hp === 5000 && r.hitLanded, '공격 예비 동작 후 피해'), ...need(r.attackAnim, '공격 동작'), ...need(r.hitAnim, '피격 동작'), ...need(r.death?.inDead && r.deathAnim && r.deathGone, '죽음 동작 후 제거')]; } },
  { name: 'combat_feel', env: T.toon, check: r => [...need(r.noIntro, '소개 창 없이 바로 시작'), ...need(r.swing?.immediate && r.swing?.pend, '버튼 즉시가 아니라 휘두름 중에 판정'), ...need(r.landed, '타격 적용'), ...need(r.stopSeen, '히트스톱')] },
  { name: 'villager_models', env: T.toon, check: r => [...need(r.models && r.list?.length === 4 && r.list.every(v => v.cbk), '마을 주민 4명 치비 모델(대장장이·탐험가는 광장)'), ...need(new Set((r.list || []).map(v => v.sig)).size === 4, '주민마다 다른 부위 조합'), ...need(r.list?.every(v => v.st === 'Unarmed_Idle'), '서 있을 때 대기'), ...need(r.critters, '돌아다니는 동물(Cube Pets)'), ...need(r.talk, '말 걸면 반기는 동작')] },
  { name: 'npc_models', env: T.toon, check: r => [...need(r.models, '촌장·광장 주민·경비병 치비 모델'), ...need(r.square?.chief && r.square?.jobs === 2 && r.square?.guards === 0, '마을 광장: 촌장·대장장이·탐험가, 경비병 없음'), ...need(r.castle?.guards >= 4 && r.castle?.dist > 80, '포근성은 북쪽으로 떨어져 있고 경비병')] },
  { name: 'artifact_copy', env: {}, check: r => [...need(r.mon && r.kay && r.dino, '아티팩트 사본에서 모델 로드(몬스터·캐릭터·공룡)'), ...need(r.vil, '아티팩트 사본에서 치비 주민'), ...need(r.chibi, '아티팩트 사본에서 치비 플레이어'), ...need(!r.csp?.length, '보안 정책 위반 없음')] },
  { name: 'near_village', env: T.toon, check: r => [...need(r.near >= 5, '마을 근처에 몬스터 등장'), ...need(r.weak >= r.near * .5, '대부분 약한 새 몬스터'), ...need(r.inV === 0 && r.inH === 0, '마을·집 안에는 안 생김')] },
  { name: 'chibi_player', env: T.toon, check: r => [...need(r.loaded && r.parts0?.includes('Kit_head_0') && r.parts0?.includes('Kit_hair_0'), '치비 플레이어 기본 적용(여행자)'), ...need(r.idle && r.run, '대기·달리기'), ...need(r.armed && r.weapon >= 1 && r.attack, '무기 들고 공격'), ...need(r.custom && r.cb?.head === 2 && r.cb?.hat === 2, '외형 창에서 부위 섞기'), ...need(r.preset, '기본 캐릭터 고르기'), ...need(r.rand, '무작위'), ...need(r.saved, '외형 저장'), ...need(r.near, '원점 근처에서 그리기(정밀도)'), ...need(r.tint, '옷·바지 색 바꾸기'), ...need(r.blink, '눈 깜빡임')] },
  { name: 'perf_budget', env: {}, slow: true, check: r => [...need(r.village?.tris < 1500000 && r.world?.tris < 2000000, `삼각형 예산(마을 ${r.village?.tris} < 150만, 월드 ${r.world?.tris} < 200만)`), ...need(r.village?.calls < 1300 && r.world?.calls < 1300, `드로우콜 예산(마을 ${r.village?.calls}, 월드 ${r.world?.calls} < 1300)`), ...need(r.village?.dpr <= 1.5, '휴대폰 해상도 상한'), ...need(r.nature?.bad.length === 0, `자연물 모양(${r.nature?.bad})`), ...need(r.nature?.grass > 500, `둘레 풀(${r.nature?.grass})`)] },
  { name: 'crafting_tools', env: T.toon, check: r => [...need(r.handTree?.n === 4 && r.handTree.gone && r.handTree.got.wood >= 2, '맨손 나무 4번'), ...need(r.handOre && !r.handOre.gone && !r.handOre.got.ore, '곡괭이 없으면 철광석 못 캠'), ...need(r.panel && r.tools?.axe?.t === 1 && r.tools?.pick?.t === 1, '돌도끼·돌곡괭이 제작'), ...need(/작업대/.test(r.benchNeeded || ''), '판자는 작업대 필요'), ...need(r.axeTree?.n === 2 && r.axeTree.got.wood >= 3, '돌도끼로 나무 2번·목재 더'), ...need(r.pickOre?.gone && r.pickOre.got.ore >= 1, '돌곡괭이로 철광석'), ...need(r.dur < 120, '도구 내구도 줄어듦'), ...need(r.bench === 22 && r.benchOn, '작업대 설치·근처 인식'), ...need(r.made?.plank >= 7 && r.made?.chair === 1, '판자·의자 제작'), ...need(r.repaired === 120, '도구 고치기'), ...need(r.prof?.chop >= 2 && r.prof?.craft >= 4 && r.prof?.build >= 1, '숙련도'), ...need(r.saved?.sv === 4 && r.saved?.axe === 1, '저장 v4')] },
  { name: 'survival', env: T.toon, check: r => [...need(r.start > 99, '처음 배부름 100'), ...need(r.world > r.village * 2 && r.world > .8, '밖에서 더 빨리 배고파짐'), ...need(r.eat?.food === 56 && r.eat?.berry === 1, '열매 먹기'), ...need(r.nothing, '먹을 것 없으면 그대로'), ...need(r.sta?.afterAtk === 97.5 && r.sta.slow > r.sta.norm * 2 && r.sta.noDash && r.sta.dashCost <= 35.1, '스태미나: 공격·지침·구르기'), ...need(r.cook?.without === 0 && r.cook?.withFire === 1 && r.cook?.food === 76, '모닥불 옆에서만 요리·구운 고기'), ...need(r.starve && r.starve.hp < 100 && r.starve.hp >= r.starve.min - .01, '굶주림: 체력 25% 아래로 안 내려감'), ...need(r.saved === 42.5, '배부름 저장'), ...need(r.rpg, '체력 창에 배부름')] },
  { name: 'build_presets', env: T.toon, check: r => [...need(r.listed >= 5 && r.sel === 'hut', '완성형 건물 목록·고르기'), ...need(r.preview?.n === 20 && r.preview.walls === 13 && r.preview.floors === 7, '미리보기 칸(벽 13·바닥 7)'), ...need(r.rot, '돌리기'), ...need(r.blocked, '막힌 칸 있으면 안 지어짐'), ...need(r.built?.placed && r.built.used === r.built.cost && r.built.cleared, '한 번에 짓기·재료 계산'), ...need(r.furn?.placed && r.furn.left === 1 && r.furn.back && r.furn.onFloor && r.furn.floorBack, '밖에 가구 놓기·집기·바닥 복원'), ...need(r.saved >= 13, '지은 집 저장')] },
  { name: 'bag', env: T.toon, check: r => [...need(r.slots?.gear === 1 && r.slots?.mat === 7 && r.slots?.gcap === 30 && r.slots?.mcap === 40, '장비·재료 가방 따로(장비 30칸·재료 40칸)'), ...need(r.open && r.chips === 6 && r.collTiles === 3, '가방 창(Tab)·분류'), ...need(r.salv?.fossil === 0 && r.salv?.bone === 9 && r.salv?.stone === 3, '수집품 분해'), ...need(r.sellFar === 490, '상점 밖 70% 팔기'), ...need(r.gearSalv?.bag === 0 && r.gearSalv?.ore >= 2 && r.gearSalv?.wood >= 1, '장비 분해'), ...need(r.dropArm?.shell === 12 && r.dropArm?.warn && r.dropped === 11, '버리기 두 번 확인(기본 1개)'), ...need(r.ate?.food === 86 && r.ate?.cmeat === 1, '가방에서 먹기'), ...need(r.sellNear === 1, '상점 옆 제값'), ...need(r.full?.used === 40 && r.full?.added === false && r.full?.cap === 40, '재료 가방 가득 차면 못 주움'), ...need(r.bigger?.cap === 50 && r.bigger?.gcap === 40 && r.bigger?.lv === 1 && r.bigger?.add === true, '더 큰 가방(장비 40·재료 50)'), ...need(r.saved === 1 && /\/40/.test(r.pill || '') && /\/50/.test(r.pill || ''), '저장·위 가방 표시(장비·재료)')] },
  { name: 'feel', env: T.toon, check: r => [...need(r.aim && r.aim.dx < -.5 && r.aim.dy > .5 && r.aim.hit >= 1, '자동 조준(뒤 대각선 나무 베기)'), ...need(r.noAimNearMon, '몬스터 가까우면 조준 안 함'), ...need(r.accel && r.accel.early < r.accel.full && r.accel.full >= 100 && r.accel.stop === 0, '가속·감속'), ...need(r.corner && r.corner.moved > 32, '벽 모서리 비켜 가기')] },
  { name: 'hills_jump', env: {}, check: r => [...need(r.town === 0 && r.village === 0, '시작 마을은 높이 0'), ...need(r.peak > 12 && r.lake < r.sea - 1, `산과 호수(정상 ${r.peak}, 호수 바닥 ${r.lake})`), ...need(r.onHill && Math.abs(r.onHill.model - r.onHill.g) < .06 && r.onHill.cam > .8, `산에서 발이 땅에(차이 ${r.onHill?.model - r.onHill?.g}), 카메라는 땅 위`), ...need(r.hop?.top > 1.2 && r.hop?.top < 1.8 && r.hop?.land && r.hop?.t < .9, `점프(높이 ${r.hop?.top}, ${r.hop?.t}초)`), ...need(r.rock?.walk === false && r.rock?.jump === true, '바위: 걸어서는 막히고 점프로 넘기'), ...need(r.noWing?.dist < 12 && r.wing?.dist > r.noWing?.dist * 3 && r.wing?.vz >= -1.7 && r.wing?.vis, `활공(날개 없이 ${r.noWing?.dist}칸, 날개로 ${r.wing?.dist}칸)`), ...need(r.splash?.back && r.splash?.dry, '물에 빠지면 물가로 돌아오기'), ...need(r.plat?.before > .5 && r.plat?.built < .05 && r.plat?.after === r.plat?.before, `비탈에 지은 집 밑은 평평하게(높이 차 ${r.plat?.before} → ${r.plat?.built} → 헐면 ${r.plat?.after})`), ...need(r.keep?.lake === false && r.keep?.mtn === true, '지어 둔 집 자리에는 호수를 만들지 않음')] },
  { name: 'isle_story', env: {}, check: r => [...need(r.start?.i === 0 && r.start?.box && r.accept?.on === 1 && /나무 0\/10/.test(r.accept?.box), '모코에게 말 걸어 첫 부탁 받기·알림판'), ...need(r.wood?.have === 10 && r.wood?.i === 1 && r.wood?.paid >= 150, '나무 10개 → 보상'), ...need(r.slime?.have === 5 && r.slime?.i === 2, '슬라임 5마리'), ...need(r.fire?.have === 1 && r.fire?.i === 3, '모닥불 짓기'), ...need(r.fire?.min > 2.4 && r.fire?.open < 1.3, `모닥불이 몬스터를 막음(불 있을 때 ${r.fire?.min}칸, 없을 때 ${r.fire?.open}칸)`), ...need(r.ruin?.on && r.ruin?.locked && r.ruin?.late, '수정이 꺼지면 제단은 닫힌 채'), ...need(r.ruin?.solved && r.ruin?.t < 8.5 && r.ruin?.wing === 1 && r.ruin?.i === 4, `걸어서 수정 3개(${r.ruin?.t}초) → 날개`), ...need(r.golem && r.golem.ground > 0 && r.golem.jump === 0, `골렘 내리찍기: 서 있으면 ${r.golem?.ground}, 점프하면 ${r.golem?.jump}`), ...need(r.golem?.i === 5 && r.golem?.box && r.golem?.cleared, '골렘 → 이야기 끝'), ...need(r.combo?.clip && r.combo['🗡️']?.[2] === '1HStab' || r.combo?.['🗡️']?.[2] === '1H_Stab', '검 3번째는 찌르기'), ...need(r.saved?.i === 5 && r.saved?.wing === 1 && r.saved?.ruin === 1, '저장'), ...need(r.shown === 2 && r.cover?.length === 0, `알림판이 버튼을 덮지 않음(보인 횟수 ${r.shown}, 덮은 것 ${r.cover})`)] },
  { name: 'mobile_hud', env: T.toon, check: r => [...need(r.noIntro, '소개 창 없이 바로 시작'), ...need(r.lvLabel, '머리 위 레벨'), ...need(r.hud, '공통 HUD(상태 카드·행동 버튼)'), ...need(r.joyOn && r.moved && r.joyOff && r.dir?.[0] > 10 && r.dir?.[1] < -10, '아날로그 조이스틱으로 대각선 이동'), ...need(r.villageArea && r.sameName && r.worldArea, '지역 이름 안내(마을·광장은 같은 이름)'), ...need(r.ctxTree, '나무 앞에서 행동 버튼이 나무 베기로'), ...need(r.subs?.length >= 3, '월드 보조 버튼'), ...need(r.miniTap && r.mapOpen && r.tabsNoKeys, '미니맵 누르면 지도·탭에 단축키 없음'), ...need(r.landPanel && r.landPanel.right >= r.landPanel.w - 2 && r.landPanel.left > r.landPanel.w * .3, '가로 화면 패널은 오른쪽')] },
];

function runOne(t, timeoutMs) {
  return new Promise(res => {
    const t0 = Date.now(), file = path.join(__dirname, 'scenarios', (t.file || t.name) + '.js');
    const ch = spawn(process.execPath, [file, ...(t.args || [])], { cwd: ROOT, env: { ...process.env, ...(t.env || {}), TEST_SERVER_PORT: String(SERVER_PORT) } });
    let out = '', err = ''; ch.stdout.on('data', d => out += d); ch.stderr.on('data', d => err += d);
    const kill = setTimeout(() => ch.kill('SIGKILL'), timeoutMs);
    ch.on('close', code => {
      clearTimeout(kill); const sec = Math.round((Date.now() - t0) / 1000), line = out.split('\n').find(l => l.startsWith('@@RESULT '));
      if (!line) return res({ name: t.name, pass: false, sec, why: [code === null ? `시간 초과(${timeoutMs / 1000}s)` : '결과 없음: ' + ((err.match(/(\w*Error)[^\n]*\n[\s\S]*?at [^\n]*scenarios[\/\\][^\n]*/) || [])[0] || err.trim().slice(-300)).replace(/\s+/g, ' ').slice(0, 300)] });
      let data; try { data = JSON.parse(line.slice(9)); } catch (e) { return res({ name: t.name, pass: false, sec, why: ['결과 해석 실패'] }); }
      let why = []; try { why = t.check(data.r); } catch (e) { why = ['판정 오류: ' + e.message]; }
      if (data.errs?.length) why.push('페이지 오류: ' + data.errs.slice(0, 2).join(' | '));
      res({ name: t.name, pass: !why.length, sec, why, r: data.r });
    });
  });
}
async function withServer(fn) {
  const dataDir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'pokgeun-test-'));
  const sv = spawn(process.execPath, [path.join(ROOT, 'server', 'server.js')], { env: { ...process.env, PORT: String(SERVER_PORT), DATA_DIR: dataDir }, stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 1500));
  try { return await fn(); } finally { sv.kill(); }
}
(async () => {
  const args = process.argv.slice(2), quick = args.includes('--quick'), only = args.filter(a => !a.startsWith('--'));
  let list = S.filter(t => only.length ? only.includes(t.name) : !(quick && t.slow));
  if (!list.length) { console.log('실행할 시나리오가 없어요. 이름:', S.map(t => t.name).join(', ')); process.exit(2); }
  console.log(`포근 마을 시나리오 테스트 — ${list.length}개 (소프트웨어 WebGL 기준, 실제 기기 성능과 다를 수 있어요)\n`);
  const results = [];
  for (const t of list) {
    process.stdout.write(`▶ ${t.name} ... `);
    const r = t.server ? await withServer(() => runOne(t, 600000)) : await runOne(t, t.slow ? 600000 : 420000);
    results.push(r); console.log(`${r.pass ? '✅ 통과' : '❌ 실패'} (${r.sec}s)${r.pass ? '' : '\n   - ' + r.why.join('\n   - ')}`);
  }
  const ok = results.filter(r => r.pass).length;
  console.log(`\n결과: ${ok}/${results.length} 통과`);
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify({ when: new Date().toISOString(), results }, null, 1));
  process.exit(ok === results.length ? 0 : 1);
})();
