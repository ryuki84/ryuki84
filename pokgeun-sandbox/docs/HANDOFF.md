# 포근 마을 샌드박스 — 개발 핸드오프

## 한눈에 보기
| 항목 | 내용 |
|---|---|
| 게임 | 채집·제작·건설·생활 중심 샌드박스 생존·제작 RPG (`docs/GAME_DESIGN_DOCUMENT.md`) |
| 시작점 | 기존 게임 `../pokgeun-maeul`(커밋 `12cce9b`)을 복사. 기존 게임은 보존 |
| 저장소·브랜치 | `ryuki84/ryuki84`, 브랜치 `claude/chatgpt-share-link-k3f3we` |
| 코드 | `src/`에서 편집 → `npm run build` → `index.html`(생성 파일, 커밋함) |
| 저장 | `localStorage` 키 `pokgeun-sandbox`(+`.bak1~3`), 형식은 기존 v3 그대로 |
| 테스트 | `npm test` — 시나리오 39개(빌드 최신 확인 후 실행). 묶음 병렬 실행은 `TEST_PORT=3101 npm test -- 이름…`, 시간에 민감한 `player_anim camera_move combat_feel perf_budget feel`은 마지막에 따로. 이 컨테이너는 1초에 몇 장만 그려서 실제 시간을 기다리면 게임 시간이 거의 안 흘러요 → 움직임 시험은 `__game.sim(1/60, 횟수)`로 게임 시간을 직접 흘리기(`feel`이 계속 실패하던 원인이었고 고침) |
| 작업 순서 | `docs/WORK_QUEUE.md` |
| 좌표 | 월드 좌표는 50만 칸대. 그릴 때는 `recenter()`(16-weather.js)가 `S3.position`으로 원점 근처에 옮겨요 → 셰이더의 월드 좌표·투영·레이캐스트는 `S3.position`을 더하고, 구역 메시는 구역 안 좌표(0~16)로 저장 |
| 땅 높이 | `gy(x, z)`(월드 칸) · `wy(x, z)`(지금 장면 좌표, 물에서는 수면) — 19-y-land.js. **게임 판정은 여전히 칸 단위 평면**이고 높이는 그리기·점프·활공에만 써요. `G.dyn`에 넣은 것은 y = 0 기준으로 놓으면 `liftAll()`이 렌더 직전에 한 번에 땅 위로 올려요(직접 더하지 말 것). 장소 둘레는 `landZones`가 평평하게 다져요(`ZR`에 종류별 반지름). 플레이어가 놓은 벽·바닥 밑도 `plats()`가 덩어리마다 평평하게 만들어요(저장 안 함, `setCell`이 `platDirty`로 적어 두면 다음 그리기 때 한 번에 처리). 먼 산은 `farLand()`의 성긴 격자 한 장. `S.land`는 이미 지은 집이 있으면 새 산·호수를 만들지 않으려고 처음 한 번 정한 값 |
| 이야기 | `S.tale = { i, on, have }`, `S.wing`(날개), `S.ruin`(수정 퍼즐) — 24-isle.js |
| 다른 게임과 섞기 | "떠돌이 섬"(`ccr-1279b8cf-m4spgq`) 검토: `docs/MERGE_ISLE_REVIEW.md` |
| 아티팩트 | https://claude.ai/artifact/Aoc5seu2i8uMxrq32mo6mz (14판: 떠돌이 섬과 합침 — 13판 풀밭·나무·바위, 12판 새 그래픽·새 캐릭터, 11판 움직임 부드럽게). `npm run build:artifact` → `dist/artifact/`에서 바뀐 파일만 다시 올림(보통 `index.html` 하나). 게시 서버가 파일을 그대로 내보내서 화면 폭 설정도 파일 안에 있어야 해요 |

## 포근 섬 — 손으로 설계한 지도 (2026-12-23, 사용자 요청 "자유맵이라 다듬을 게 많다" → 섬 하나로)
끝없는 무작위 지도를 없애고 섬 하나(약 200칸)를 손으로 설계했어요. **마을·숲·유적·호수·바람산·해변 모두 1차 완성**이고, 남은 것은 다듬기만 있어요(사용자 확인 뒤 진행).
| 파일 | 내용 |
|---|---|
| `src/js/19-isle-map.js` | 설계도: 해안·개울·물·길·언덕·숲·빈터·꽃밭 표, 높이 `rawH`, 격자 `ISL`. **좌표는 분수(0,0) 기준 칸, x 동쪽·y 남쪽** |
| `src/js/19-isle-place.js` | 마을·숲의 나무·울타리·밭·소품과 장소(`islePois`) 자리 |
| `src/js/19-isle-save.js` | 예전 저장(`S.wver` 2 이하) 이사: 원본은 `pokgeun-sandbox.before-isle`, 지은 것은 재료, 가구는 가구로 환급 |
| `src/js/11-d-garden.js`, `15-u-houses.js` | 식물·소품 모양 / 건물·다리·동굴·유적·내 집 겉모습·마을 동물(모두 자체 제작) |
| `src/js/21-z-isle-chart.js` | 섬 그림 지도: 둥근 미니맵과 지도 화면이 같이 써요 |
- 나무·집 비침: `addFade(재질, near)`(10-render-core.js)는 물체 단위로 옅어져요. 밟고 다니는 것(다리·부두)은 `czDone(L, null, 1)`로 비침을 꺼요.
- 휴대폰 월드 버튼은 행동·점프·구르기·더보기만 늘 보이고, 먹기(배부름 45 미만)·물약(체력 60% 미만)은 필요할 때 나와요.
- 시험: `isle_walk`(광장에서 모든 장소까지 걸어서), `isle_move`(저장 이사). 미궁·성·포털·마왕성은 없앴어요.

## 이동 · 시작 화면 · 직업 (2026-12-23 사용자 요청)
- **좌표 방식 이동** `src/js/32-move.js`: 플레이어·몬스터·동료의 몸은 원(반지름 .26/.24칸), 막는 것은 보이는 모양(원·상자). 닿으면 표면을 따라 미끄러져요. 물가는 칸이 아니라 섬 설계의 물 거리(`mvShore`). 새 장애물은 `mvWorldCell`에 모양을 더하면 돼요. 채집·건설·주민 이동은 여전히 칸 단위예요.
- **시작 화면** `src/js/33-title.js`: 불러오는 진행률 → 제목(이어하기·새로 시작) → 직업. 떠 있는 동안 게임은 멈춰요. 시험은 `window.__AUTO = 1`로 건너뛰고, 시작 화면 시험만 `open({ title: true })`.
- **직업** `JOBS`(01-data.js) 기사·마법사·사냥꾼·개척자. `S.job`, 첫 무기는 직업마다 한 번(`S.jobGift`). 캐릭터 창에서 바꿀 수 있어요. 예전 저장은 모습·장비 그대로 직업만 정해요.
- **처음부터 버그 수정**: 저장을 지워도 자동 백업에서 되살아나 초기화가 안 됐어요. `startOver()`가 `pokgeun-sandbox.fresh` 표시를 남겨 이때만 복구를 건너뛰어요(백업은 남아요).

## 몬스터 · 무기 · 새 캐릭터 (2026-12-24 사용자 요청)
- **몬스터** `src/js/14-z-monsters.js`: 28종(일반 14 · 정예 13 · 대왕 용) 모두 자체 제작. 모양은 `MOB[이름].make(p)`, 움직임은 `mobTick`(걷는 모양 `mv`, 때리는 모양 `atk`). 새로 만들 때는 `MOB` → `MONK`(이모지) → `MONS`(01-data.js, **뒤에만** 추가) → `BIOSPAWN`(19-world-gen.js) 순서.
  - 특기 `ai`(charge·shoot·slam·spore·blink)는 정예와 같은 `eliteAI`를 쓰고 더 약하게(간격 1.5배, 피해 .8배). 다니는 버릇 `way`(hop·zig·orbit·keep)는 `mobWay`.
- **무기** `src/js/12-w-weapons.js`: 표 `WP` 하나에 간격·3단 동작·범위·맞는 순간·효과·색. 검·도끼·망치·창·쌍단검·지팡이·석궁. 동작은 자세 표(`WMO`)를 손 위치 풀이(IK)로 구워 `Attack_*`·`Idle_*`·`Run_*` 클립으로 만들고, 궤적(`WTRAIL`)도 같은 자료에서 나와 날 끝과 꼭 맞아요. 달리며 때리면 윗몸만(`~u`) 움직여요.
  - **공격 방식은 직업이 아니라 든 무기가 정해요.** 예전 저장의 마법사·사냥꾼은 든 무기를 한 번만 지팡이·석궁으로 바꿔요(`S.wpK`).
- **캐릭터** `src/js/12-chibi-kit.js`(모양) · `12-chibi.js`(고르기·조립): 다리가 길어진 2.4등신, 머리 8·옷 7·바지 5·모자 8·망토 5·눈 색 8. KayKit에서는 뼈대(`rogue.glb`)와 기본 동작만 읽고, 예전 무기·몬스터 모델은 불러오지 않아요.
- 시험: `weapons`, `monster_ai`, `monster_models`.

## 달호수 · 바람산 · 남쪽 해변 (2026-12-24 "순차 진행")
- **파일**: 놓는 자리 `19-isle-zones.js`(상승기류 `GUSTS`, 조개 `SHELLS`), 모양 `15-v-zones.js`, 하는 일 `35-zones.js`.
- **땅**: `ISLETS`(호수 안 달섬), `ROADS[6]`의 `cut: 1` = 비탈을 깎아 만든 산길(`isCut`: 길 가운데 높이를 `ISL.RH`에 적고 옆을 평평하게). `ROADS`는 번호로 쓰는 곳이 있으니 **뒤에만** 더하세요.
- **달호수**: 다리·달문(밤마다 한 번 축복)·낚시 오두막. 물고기는 `fishRoll(물, 밤, 축복, 난수)`로 정하고, 달빛 송어는 밤의 호수에서만.
- **바람산**: 상승기류 위에서 날개를 편 채 점프를 누르고 있으면 11칸 높이까지 떠올라요.
- **해변**: 부두(바다 낚시), 난파선 상자, 조개 12개(아침마다 다시), 등대(`S.beacon`).
- **정예** `14-zz-elites.js`(모양: `eliteOf(바탕, 크기, 색 이동, 꾸밈)`) · `36-dragon.js`의 `ELAI`(특기 8가지): 마을에서 55칸 넘게 떨어진 곳(`dpt >= 3`)에서 약 8%, 한 번에 하나만. `FEAT.elite = true`(2026-12-24에 다시 켬).
- **대왕 용** `36-dragon.js`: 동쪽 들판 `NEST_AT`의 둥지(`wnest`, 상자 `wnestc`). 불 뿜기·꼬리 치기(점프로 피하기)·내리꽂기(하늘에 있을 때는 안 맞음)·체력 절반 아래면 불비. 멀리 떠나면 돌아가 회복하고, 쓰러뜨리면 아침 세 번 뒤 상자와 함께 돌아와요(`S.zn.dd`). 피오의 아홉 번째 부탁 `dragon`.
- **자동 장착** `06-w-autogear.js`: `gearPower(eq)`가 그 장비를 꼈을 때의 `pstats`(직업·세트 포함)로 전투력을 계산. 새로 얻은 것(`S.autoId`보다 큰 번호)만 살펴서 직접 고른 장비는 되돌리지 않음. 설정은 `S.auto = { on, any }`, 장비 창의 "가장 좋은 장비로"는 `bestGear`.
- **용 전용** `37-dragon-gear.js`: 등급 5 "용"(`DRAR`), 세트 `dragon`(셋이면 3연속째에 불꽃), 재료 `dscale`과 제작 3종(`RECIPES` 끝), 알 `S.egg.p`(700칸 걷기 또는 모닥불 곁 2분), 아기 용 `DINOS[10]`(`PAL.dragon`, Lv.5부터 타기, 타고 점프를 누르면 활공). 무기·방패는 등급 5일 때 비취색 비늘 모양.
- **부탁**: `TALE`에 누리 1개·소라 2개를 더해 모두 8개, 대왕 용까지 9개. 예전에 5개를 끝낸 저장도 여섯 번째부터 이어져요. 부탁하는 사람의 자리 설명은 `TALE_AT`.

## 동물 친구 · 숲 안쪽 · 유적 (2026-12-24 사용자 요청)
- **동물·공룡 모델** `src/js/14-y-beasts.js`: 강아지·고양이·토끼·여우·곰·도마뱀·멧돼지·파라사우롤로푸스·트리케라톱스·랩터·티라노 모두 자체 제작. `BEAST[이름]`에 부위를 더하면 새 동물이 돼요. 예전 공룡 모델(`assets/dinos`)은 더 이상 불러오지 않아요(파일만 남아 있음).
- **동료** `src/js/34-pals.js`: `DINOS`(01-data.js) 5~9번이 순한 동물(`pal`). `S.pets[].idx`가 이 순서라서 **중간에 끼워 넣지 말고 뒤에만** 더하세요. 동료 창(Y, 휴대폰은 더보기), 최대 6마리, 첫 입양 무료(`S.palFree`).
- **숲**: `ROADS`의 `wood: 1` 두 개가 오솔길(갈림길 → 숨은 샘 → 천년 나무 → 유적 뒤 아치). 새 식물 `bigmush`·`glow`·`boulder`.
- **유적** `mkRuin2`: 기둥·벽·석상 자리는 `RUIN_COL`·`RUIN_WALL`·`RUIN_OWL` 표 하나를 모양과 충돌(32-move.js)이 같이 써요. 수정이 켜지면 `mkRune` 빛줄기가 제단까지 이어져요.
- 휴대폰 창의 ✕가 손잡이에 가려 위쪽이 안 눌리던 문제를 고쳤어요.

## 기존 게임과 달라진 점
- **전투 중심 콘텐츠 끔**: `src/js/01-data.js`의 `FEAT = { arena, demon, story, elite }` 모두 `false`(정예 `elite`는 2026-12-24에 다시 켬)
  - 아레나: 마을 건물·메뉴·단축키 Y 없음 / 마왕성: 월드에 생성 안 함 / 왕명 스토리: 메뉴·단축키 L·안내 없음, 국왕은 일반 대사
  - 코드는 남겨 뒀어요. 지역 보스·희귀 재료 도전 콘텐츠로 재활용할지, 지울지는 P0-8에서 결정
- 테스트: `arena`·`demon_lord`·`elite_monsters` 제거, `sandbox_features` 추가

## 그래픽 개편 (2026-12-23, `docs/WORK_QUEUE.md` GX)
- 렌더링: 그래픽 시안을 따른 "포근 3D"(cozy) 하나 — 외곽선 없음, 색 관리 + 중립 톤매핑, 시간대 빛 `CZ`·`cozyEnv`(15-scene-props.js), 보조광 `fill`. 예전 스타일은 `?style=soft|real|toon|cel|pbr`로만 비교. 2D 모드는 없앴어요
- 사람 캐릭터: **모양은 전부 자체 제작**(`src/js/12-chibi-kit.js`의 `kitBuild()`가 게임이 켜질 때 그래픽 시안 모양으로 만들어요. 모델 파일 없음), 뼈대·동작만 KayKit
  - 고치기: `kitBuild()`에서 부위별 도형·색만 바꾸면 돼요(머리 쪽은 시안 단위 HR = .37, 몸은 KayKit T자 자세 좌표)
  - 부위 이름 `head_0`·`hair_N`·`top_N`·`arms_N`·`legs_N`·`hat_N`·`cape_N`, 재질 이름 `역할:색`(skin·hair·cl1·cl2·eye…). 좌표는 KayKit 뼈대 T자 자세의 glTF 좌표
  - 게임에서 `kitPrep()`(12-chibi.js)가 정점 위치로 뼈를 정해 묶고, `mkChibi()`가 KayKit 뼈대에 붙여요. 메시 이름은 `Kit_부위`
  - spec = `{ head(머리카락), body(웃옷), legs, hat, cape, cc, hc, hr(머리색), sk(피부), tc(웃옷 색), pc(바지 색), prop, prop2, v: 2 }` — 눈 깜빡임은 `kayTick` 감싸기(12-chibi.js), 테스트용 `__game.holdPose(클립, 초)`로 동작 한 순간 멈춰 보기

## 캐릭터 셋 (2026-11-28 재설계 — 2026-12-23부터 사람 모양은 위 자체 제작으로 바뀜)
- 사람: KayKit Adventurers 5종(같은 뼈대)의 부위를 섞어 만들어요 → `src/js/12-chibi.js` `mkChibi(spec, eq, armed)`
  - spec = `{ head, body, legs, hat, cape, cc, hc, prop, prop2 }` (`cbOf`로 범위 보정). 머리·몸·팔·다리는 뼈대에 다시 묶고(`SkinnedMesh.bind`), 모자·망토는 머리·가슴 뼈에 붙여요
  - 플레이어 외형은 `S.cb`, 멀티플레이는 `netLookOf()`로 보내고 서버 `cleanLook`이 head·body·legs·cape·cbk 키를 허용
  - 주민은 `VILLAGERS[].cb`, 촌장·경비는 `CB_NPC`
- 동물: `assets/pets/`(Kenney Cube Pets) — `MTGT`의 `p/…` 키, 클립 이름은 소문자(idle·walk·run)라 `MONCLIP`에 대소문자 무시 추가
- 몬스터·공룡은 Quaternius 그대로

## 휴대폰 화면 (2026-11-28 모바일 개편 v2)
- `body.m2` = 터치 기기 또는 폭 760px 이하. `src/js/29-hud.js`가 HUD를 만들고, `src/style.css` 맨 끝 "모바일 개편 v2" 블록이 배치를 정해요. 데스크톱 화면은 예전 그대로예요.
- 조이스틱: `#jzone`(왼쪽 아래 52%×62%)을 누르면 그 자리에 나타나고 `JOY {x,y,on}`(08-input.js)을 채워요. `update()`가 키 입력이 없으면 `JOY`로 아날로그 이동(세기 0.35~1 → 속도).
- 행동 버튼 `#abtn`(Space 누름/뗌) 아이콘·이름은 `ctxHint()`의 첫 이모지·문구. 월드에서는 `ctxWorld()`가 바라보는 칸을 보고 정해요(데스크톱 안내 문구에도 쓰여요).
- 보조 버튼은 `SUBS[장면]`(out·home·dun·wild·world·building, 더보기=more).
- 화면 전환: `enterDungeon`·`leaveDungeon`·`warpTo`를 감싸 `#fade`. 걸어서 넘는 경계(seamTo…)는 전환 없이 이어져요.
- 지역 이름: `areaName()` → 1초 머물면 `#banner`. 휴대폰에서는 예전 "○○ — 안전지대예요" 알림을 띄우지 않아요(배너와 겹침).

## 생활 시스템 (2026-11-28, GDD P1·P2·P3-1)
| 파일 | 내용 | 저장 |
|---|---|---|
| `src/js/06-tools-craft.js` | 도구(`TOOLDEF`, 돌/철 도끼·곡괭이)·도구별 채집(`gatherHp`·`gatherYield`)·작업대 근처(`nearBench`)·생활 제작법(`CRAFT2`)·제작 창(`bodyCraft2`)·숙련도(`PROF`·`profAdd`) | `S.tools`, `S.prof`, `S.mat.plank` (저장 v4) |
| `src/js/06-u-survival.js` | 배부름·스태미나·먹기(`eatBest`, T)·모닥불 요리(`CRAFT2` food, `nearFire`)·굶주림(최대 체력 25%까지만) | `S.surv.food` (스태미나는 저장 안 함) |
| `src/js/06-v-bag.js` | 장비 가방(`gearUsed`·`gearCap`·`bagFull`)·재료 가방(`matUsed`·`matCap`·`canAddInv`·`matRoom` — `matAdd`가 확인), 가방 창(`bodyBag`)·분해(`gearSalvage`·`BAGINFO`·`furnSalvage`)·팔기(`sellRate`)·버리기, 더 큰 가방 제작법 | `S.bagLv` |
| `src/js/21-build-presets.js` | 완성형 건물 `PRESETS`(블록 조각 틀, `presetCells`·미리보기·`bRot`)·밖에 가구 놓기(칸 40+ `FURN_CODE`)·건설 창(`bodyBuild2`) | 칸은 `S.wedits`, 바닥 위 가구 자리 `S.wfloor` |
- 칸 코드: 22 작업대, 40~(40+가구 수) 밖에 놓은 가구. 서버 `ALLOWED`에도 넣어야 멀티에서 보여요.
- 기존 함수는 덮어쓰지 않고 감싸서(`attack`·`dash`·`sleepAt`·`buildPlace`·`worldRemove`·`worldCursor`·`bodyCraft`·`bodyBuild`) 확장했어요. 파일 이름 순서가 곧 실행 순서라 앞 파일의 상수를 쓰려면 이름이 뒤에 와야 해요(예: `06-u-survival`은 `06-tools-craft` 뒤).

## 마을은 월드 안 (2026-11-29)
- `src/js/30-village-merge.js`: 게임은 시작부터 월드(scene "dun", kind world)예요. 마을 장면 "out"으로 가는 길(시작·동굴에서 나오기·포털)은 `vilToWorld()`가 바로 월드로 바꿔요.
- 마을 기존 코드는 `inVilFrame(fn)` 안에서 돌아요: 플레이어 좌표를 마을 기준으로, scene을 "out"으로 잠깐 바꿨다 되돌려요(fn이 장면을 바꾸면 되돌리지 않음). 마을 시뮬레이션은 `villageTick(dt)`(09-update.js)
- 마을 주민·동물·나무의 좌표는 **마을 기준(로컬)**이에요. 월드 좌표 = 로컬 + `WORLD.vreg * T`.
- 마을 칸 충돌은 `wsolid` 감싸기 → `vilSolid`. `inVreg(x,y)`로 마을 칸인지 확인. 집 안(scene "home")은 그대로 실내 장면.

## 조작감 (2026-12-16)
- 이동은 `player.vx/vy` 속도로(가속 18/s·감속 24/s), 벽에 걸리면 수직으로 5~9px 비켜 가요(09-update.js)
- `src/js/31-feel.js`: `feelTarget()`가 가까운 대상을 골라 `attack`(감싼 것) 전에 그쪽으로 돌려요. `__game.attack`도 감싼 최신 함수로 바꿔 둠

## 꼭 지킬 것 (기존 게임에서 이어짐)
- `src/js/00-boot.js`의 `GLTFLoader` `data:`→`blob:` 보정은 지우지 않기(아티팩트에서 모델 전부 실패)
- 전체 회귀 중 `src/`·`index.html` 수정 금지, 테스트는 "상태가 바뀔 때까지 기다리기"로 작성
- 새 에셋은 `assets/CREDITS.txt`·`docs/ASSET_INVENTORY.md`에 기록(VRoid 샘플은 CC0 아님)
- 사용자는 휴대폰 아티팩트로 확인 → 아티팩트에서 보이는지가 완료 기준

기존 게임의 상세 구현 기록·알려진 문제는 `../pokgeun-maeul/docs/HANDOFF.md`를 보세요.
