/* 퍼즐 목록, 레벨, 단계 설명, 공식. 공식은 test/data.test.js가 전부 시뮬레이션으로 확인한다. */
const Data = (() => {
  const A = (id, name, alg, note, view) => ({ id, name, alg, note, view });

  /* ---------- 단계 설명 (힌트와 공식 탭이 함께 쓴다) ---------- */
  const STAGE = {
    center: ['센터 모으기', '면 가운데 조각을 같은 색끼리 모아요. 바깥 모서리는 아직 신경 쓰지 않아도 됩니다.'],
    pair: ['엣지 짝 맞추기', '색이 같은 엣지 조각을 나란히 붙여요. 다 붙으면 3x3처럼 풀 수 있습니다.'],
    ollpar: ['패리티: 엣지 하나 뒤집힘', '3x3에서는 나올 수 없는 모양이에요. 짝수 층 큐브에서 생기는 패리티라 전용 공식 한 번이면 해결됩니다.'],
    pllpar: ['패리티: 엣지 두 쌍 바뀜', '마주 보는 엣지 두 쌍만 바뀐 상태예요. 짧은 패리티 공식으로 자리를 바꿉니다.'],
    cross: ['흰색 십자', '흰색 센터 둘레에 흰색 엣지 네 개를 붙여요. 옆면 색도 옆면 센터와 맞아야 합니다.'],
    corner1: ['흰색 코너', '흰색 코너를 제자리 바로 위로 옮긴 뒤 아래로 넣어요. 끝나면 흰색 층이 완성됩니다.'],
    edge2: ['가운데 층 엣지', '노란색이 없는 엣지를 윗층에서 찾아 가운데 층으로 내려 넣어요.'],
    ocross: ['노란색 십자', '윗면 엣지 네 개를 노란색이 위로 오게 뒤집어요. 점, ㄴ자, 일자 모양에 따라 공식을 1~3번 씁니다.'],
    oface: ['노란색 면', '윗면 코너의 노란색을 모두 위로 돌려 노란 면을 채워요.'],
    pcorner: ['윗층 코너 자리', '노란 면을 유지한 채 코너의 자리를 맞춰요. 옆면에 같은 색 두 개가 나란한 면을 찾는 것이 요령입니다.'],
    pedge: ['윗층 엣지 자리', '마지막 단계예요. 남은 엣지를 돌려 넣으면 완성입니다.'],
    mgStar: ['흰색 별', '아랫면 센터 둘레에 흰색 엣지 다섯 개를 붙여요. 옆면 색도 옆 센터와 맞아야 합니다.'],
    mgLow: ['둘째 줄 엣지', '아래쪽 면끼리 만나는 자리의 엣지 다섯 개를 넣어요. 코너는 아직 섞여 있어도 됩니다.'],
    mgMid: ['허리 엣지', '위쪽 면과 아래쪽 면이 만나는 지그재그 자리의 엣지 열 개를 채워요.'],
    mgUp: ['윗줄 엣지', '윗면 바로 아래의 엣지 다섯 개를 넣어요. 빈 자리는 윗면과 그 옆 면에만 남습니다.'],
    mgTop: ['윗면 엣지', '윗면 엣지 다섯 개의 방향과 자리를 맞춰요. 끝나면 엣지 서른 개가 모두 제자리입니다.'],
    mgCorner: ['코너 스무 개', '엣지는 그대로 두고 코너만 셋씩 돌려 맞춰요. 준비 회전, 교환자 8수, 준비 회전 되돌리기의 반복입니다.'],
    klBase: ['흰색 면', '아랫면 코너 다섯 개를 옆 색까지 맞춰 붙여요.'],
    klLow: ['아래 허리', '그 위의 코너 다섯 개를 넣어요. 자리가 아직 넉넉해서 짧은 동작이면 됩니다.'],
    klHigh: ['위 허리', '윗면 바로 아래의 코너 다섯 개를 넣어요.'],
    klTop: ['윗면 코너', '남은 다섯 개를 코너 셋 돌리기로 마무리해요.'],
    ocCorner: ['꼭짓점 여섯 개', '색이 네 개인 꼭짓점 조각을 먼저 맞춰요. 전체의 뼈대가 됩니다.'],
    ocEdge: ['엣지 열두 개', '꼭짓점을 지키면서 색이 두 개인 엣지를 넣어요.'],
    ocCenter: ['삼각 센터', '남은 삼각형 조각을 셋씩 돌려 같은 색끼리 모아요.'],
    dnLow: ['아랫면 엣지', '아랫면 둘레의 엣지 네 개를 맞춰요.'], dnMid: ['허리 엣지', '세로로 선 엣지 네 개를 맞춰요.'], dnTop: ['윗면 엣지', '마지막 네 개를 셋씩 돌려 맞춰요.'],
    hlCorner: ['코너 여덟 개', '모서리를 반 바퀴씩 돌려 코너부터 맞춰요. 센터는 나중에 봅니다.'],
    hlCenter: ['삼각 센터', '코너를 그대로 두고 센터 조각만 바꾸는 수순으로 색을 모아요.'],
    ulCorner: ['코너 여덟 개', '색이 세 개인 조각의 자리와 방향을 맞춰요.'], ulCenter: ['큰 조각 여섯 개', '코너를 지키면서 큰 조각을 셋씩 돌려요.'],
    mpCenter: ['면 가운데', '면마다 한가운데 삼각형 하나씩을 기준으로 삼아 맞춰요.'], mpCore: ['꼭짓점 안쪽', '꼭짓점 바로 안쪽의 세 색 조각을 면 가운데 색과 맞춰요.'],
    mpMid: ['가운데 엣지', '모서리 한가운데의 엣지 여섯 개를 넣어요.'], mpWing: ['날개 엣지', '남은 엣지를 셋씩 돌려 넣어요.'], mpTip: ['꼭짓점', '꼭짓점 네 개를 돌려 색을 맞추면 끝입니다.'],
    short: ['가장 짧은 길', '이 상태에서 완성까지 가장 적게 돌리는 방법을 찾았어요.'],
    back: ['지름길', '얕게 섞인 상태라 단계를 밟지 않고 바로 풀 수 있어요.']
  };
  const LBL = ['cross', 'corner1', 'edge2', 'ocross', 'oface', 'pcorner', 'pedge'];

  /* ---------- 3x3 공식 ---------- */
  const cornerAlgs = [
    A('f2lA', '흰색이 오른쪽을 볼 때', "R U R'", '코너가 넣을 자리 바로 위에 있어야 해요.'),
    A('f2lB', '흰색이 앞을 볼 때', "F' U' F", '위 공식의 거울 모양입니다.'),
    A('f2lC', '흰색이 위를 볼 때', "R U2 R' U' R U R'", '먼저 코너를 돌려 세운 뒤 넣어요.')];
  const edgeAlgs = [
    A('edgeR', '오른쪽 아래로 넣기', "U R U' R' U' F' U F", '엣지의 옆면 색을 앞 센터와 맞춘 다음 시작해요.'),
    A('edgeL', '왼쪽 아래로 넣기', "U' L' U L U F U' F'", '오른쪽 공식을 좌우로 뒤집은 것입니다.')];
  const ocross = [
    A('ocross', '일자 모양', "F R U R' U' F'", '노란 줄을 가로로 놓고 시작해요.', 'top'),
    A('ocross2', 'ㄴ자 모양', "F U R U' R' F'", '노란 엣지 둘을 뒤쪽과 왼쪽에 두고 시작해요.', 'top'),
    A('dot', '점 모양', "F R U R' U' F' U2 F U R U' R' F'", '일자 공식과 ㄴ자 공식을 이어 붙인 것입니다.', 'top')];
  const oll = [
    A('sune', '수네', "R U R' U R U2 R'", '노란 코너가 하나만 위를 볼 때. 가장 많이 쓰는 공식이에요.', 'top'),
    A('antisune', '안티수네', "R U2 R' U' R U' R'", '수네를 거꾸로 돌린 공식입니다.', 'top'),
    A('ollH', 'H 모양', "R U R' U R U' R' U R U2 R'", '노란 코너가 하나도 위를 보지 않고 양옆이 대칭일 때.', 'top'),
    A('ollPi', '파이 모양', "R U2 R2 U' R2 U' R2 U2 R", '노란 코너가 없고 한쪽에 둘이 나란할 때.', 'top'),
    A('ollU', '헤드라이트', "R2 D R' U2 R D' R' U2 R'", '한 면에 노란 코너 둘이 전조등처럼 나란할 때.', 'top'),
    A('ollT', 'T 모양', "Rw U R' U' Rw' F R F'", 'Rw는 오른쪽 두 층을 함께 돌리라는 뜻이에요.', 'top'),
    A('ollL', '나비 모양', "F' Rw U R' U' Rw' F R", '위를 보는 코너 둘이 대각선에 있을 때.', 'top')];
  const pllc = [
    A('aa', '코너 셋 돌리기 1 (Aa)', "R' F R' B2 R F' R' B2 R2", '코너 하나는 그대로, 셋이 자리를 돕니다.', 'top'),
    A('ab', '코너 셋 돌리기 2 (Ab)', "R2 B2 R F R' B2 R F' R", 'Aa를 거꾸로 돌린 공식이에요.', 'top')];
  const plle = [
    A('ua', '엣지 셋 돌리기 1 (Ua)', "R U' R U R U R U' R' U' R2", '완성된 옆면을 뒤에 두고 시작해요.', 'top'),
    A('ub', '엣지 셋 돌리기 2 (Ub)', "R2 U R U R' U' R' U' R' U R'", '완성된 옆면을 뒤에 두고 시작해요.', 'top'),
    A('pllH', '마주 보는 엣지끼리 (H)', "M2 U M2 U2 M2 U M2", '가운데 층 M을 씁니다.', 'top'),
    A('pllZ', '이웃한 엣지끼리 (Z)', "M' U M2 U M2 U M' U2 M2 U'", '가운데 층 M을 씁니다.', 'top')];
  const pllx = [
    ['T', "R U R' U' R' F R2 U' R' U' R U R' F'", '이웃 코너와 좌우 엣지'], ['F', "R' U' F' R U R' U' R' F R2 U' R' U' R U R' U R", '이웃 코너와 앞뒤 엣지'],
    ['Ja', "R' U L' U2 R U' R' U2 R L", '이웃 코너와 이웃 엣지'], ['Jb', "R U R' F' R U R' U' R' F R2 U' R' U'", '이웃 코너와 이웃 엣지'],
    ['Ra', "R U R' F' R U2 R' U2 R' F R U R U2 R' U'", '이웃 코너와 이웃 엣지'], ['Rb', "R' U2 R U2 R' F R U R' U' R' F' R2 U'", '이웃 코너와 이웃 엣지'],
    ['Y', "F R U' R' U' R U R' F' R U R' U' R' F R F'", '대각 코너와 이웃 엣지'], ['V', "R' U R' U' B' R' B2 U' B' U B' R B R", '대각 코너와 이웃 엣지'],
    ['Na', "R U R' U R U R' F' R U R' U' R' F R2 U' R' U2 R U' R'", '대각 코너와 마주 보는 엣지'], ['Nb', "R' U R U' R' F' U' F R U R' F R' F' R U' R", '대각 코너와 마주 보는 엣지'],
    ['E', "R B' R' F R B R' F' R B R' F R B' R' F'", '코너만 두 쌍'],
    ['Ga', "R2 U R' U R' U' R U' R2 D U' R' U R D' U", '코너 셋과 엣지 셋'], ['Gb', "R' U' R U D' R2 U R' U R U' R U' R2 D U'", '코너 셋과 엣지 셋'],
    ['Gc', "R2 U' R U' R U R' U R2 D' U R U' R' D U'", '코너 셋과 엣지 셋'], ['Gd', "R U R' U' D R2 U' R U' R' U R' U R2 D' U", '코너 셋과 엣지 셋']
  ].map(([k, a, n]) => A('pll' + k, k + ' 모양', a, n + '를 한 번에 바꿉니다.'.replace('를', n.endsWith('쌍') || n.endsWith('셋') ? '을' : '를'), 'top'));

  const lblGuide = [
    { stage: 'cross', tip: '공식 없이 하는 단계예요. 먼저 노란 센터 둘레에 흰 엣지를 모으고, 옆면 색을 맞춘 뒤 그 면을 두 번 돌려 내리면 쉽습니다.', algs: [
      A('crossF2', '위에서 내리기', 'F2', '흰 엣지가 노란 센터 옆에 있고 앞면 색이 맞을 때.'), A('crossFlip', '뒤집힌 엣지 넣기', "U' R' F R", '흰색이 위가 아니라 앞을 보고 있을 때.')] },
    { stage: 'corner1', algs: cornerAlgs }, { stage: 'edge2', algs: edgeAlgs }, { stage: 'ocross', algs: ocross },
    { stage: 'oface', algs: oll }, { stage: 'pcorner', algs: pllc }, { stage: 'pedge', algs: plle }];
  const fullPll = { title: '빠른 풀이용 PLL', text: '윗층의 코너와 엣지를 한 번에 맞추는 공식이에요. 위의 Aa, Ab, Ua, Ub, H, Z와 합치면 21가지가 모두 모입니다.', algs: pllx };
  // 가운데 층이나 넓은 회전을 쓰는 공식은 큰 큐브에서 짝을 깨므로 뺀다
  const bigLbl = lblGuide.map(g => ({ ...g, algs: g.algs.filter(a => !['ollT', 'ollL', 'pllH', 'pllZ'].includes(a.id)) }));
  const parity = [
    { stage: 'ollpar', algs: [A('ollpar', '엣지 뒤집기 패리티', "r2 B2 U2 l U2 r' U2 r U2 F2 r F2 l' B2 r2", '앞쪽 윗면 엣지 한 쌍을 뒤집어요. 소문자는 안쪽 층 하나만 돌립니다.')] },
    { stage: 'pllpar', algs: [A('pllpar', '엣지 두 쌍 바꾸기 패리티', 'r2 U2 r2 Uw2 r2 u2', '앞과 뒤의 윗면 엣지 쌍을 서로 바꿉니다.', 'top')] }];
  const bigGuide = [
    { stage: 'center', tip: '흰색, 그 반대편 노란색, 나머지 네 면 순서로 모으면 편해요. 줄 하나를 만든 뒤 안쪽 층을 올리고, 면을 돌리고, 다시 내리는 동작을 반복합니다.', algs: [
      A('cenBar', '줄 하나 붙이기', "r U r'", '안쪽 층을 올리고, 윗면을 돌리고, 되돌려요.'), A('cenCyc', '센터 셋만 바꾸기', "R u R' d R u' R' d'", '다른 조각은 건드리지 않고 센터 조각 셋만 자리를 바꿔요.')] },
    { stage: 'pair', algs: [
      A('pair', '짝 붙이기', "d R F' U R' F d'", '안쪽 층을 밀어 짝을 붙이고, 엣지를 뒤집어 놓은 뒤 층을 되돌려요.'), A('cycle', '날개 셋만 바꾸기', "R U R' u R U' R' u'", '마지막 몇 개가 남았을 때 엣지 조각 셋만 자리를 바꿔요.')] }];

  const huge = n => [...bigGuide.map(g => ({ ...g, algs: [...g.algs, ...(g.stage === 'pair' ? [A('pair3', '더 안쪽 날개 붙이기', "3D R F' U R' F 3D'", '셋째 층을 밀어 안쪽 날개의 짝을 붙여요.')] : [])] })), ...bigLbl];
  const PLL6 = 'r2 3R2 U2 r2 3R2 Uw2 3U2 r2 3R2 u2 3U2', OLL6 = "r2 3R2 B2 U2 l 3L U2 r' 3R' U2 r 3R U2 F2 r 3R F2 l' 3L' B2 r2 3R2";

  /* ---------- 새 퍼즐 공식 ---------- */
  const st = (stage, ...algs) => ({ stage, algs });
  const mgGuide = [
    st('mgStar', A('mg1', '아래로 내리기', "R R", 'R을 두 번 돌리면 윗면의 엣지가 아래쪽으로 내려가요. R++로도 씁니다.')),
    st('mgLow', A('mg2', '비워 두고 넣기', "DR R DR'", '넣을 자리의 면을 돌려 비우고, 엣지를 데려온 뒤 되돌려요.')),
    st('mgMid', A('mg3', '두 칸 내리기', "U R++ U'", '윗면의 엣지를 오른쪽 면으로 데려와 두 칸 내리고 윗면을 되돌려요.')),
    st('mgUp', A('mg7', '오른쪽 앞에 넣기', "R U R'", '윗면의 엣지를 앞면과 오른쪽 면 사이로 내립니다.'), A('mg4', '반대쪽으로 넣기', "F' U' F", '위 동작의 거울 모양이에요.')),
    st('mgTop', A('mg5', '엣지 뒤집기', "F R U R' U' F'", '3x3의 노란 십자 공식과 같아요. 코너는 신경 쓰지 않습니다.'), A('mg6', '엣지 셋 돌리기', "R U R' U R U-- R'", '메가밍크스용 수네예요. 윗면 엣지 방향은 그대로 두고 셋이 자리를 돕니다.')),
    st('mgCorner', A('cyc3', '코너 셋만 돌리기', "R U R' DR R U' R' DR'", '엣지는 하나도 움직이지 않아요. 바꾸고 싶은 코너를 준비 회전으로 이 자리에 데려온 다음 쓰고, 준비 회전을 되돌립니다.'))];
  const klGuide = [
    st('klBase', A('kl2', '비워 두고 넣기', "DR R DR'", '넣을 자리의 면을 돌려 비우고, 코너를 데려온 뒤 되돌려요.')), st('klLow', A('kl4', '두 칸 내리기', "U R++ U'", '윗면의 코너를 오른쪽 면으로 데려와 두 칸 내리고 윗면을 되돌려요.')),
    st('klHigh', A('kl1', '오른쪽 앞에 넣기', "R U R'", '윗면의 코너를 앞면과 오른쪽 면 사이로 내립니다.'), A('kl3', '반대쪽으로 넣기', "F' U' F", '위 동작의 거울 모양이에요.')), st('klTop', A('cyc3', '코너 셋만 돌리기', "R U R' BR R U' R' BR'", '나머지 코너는 그대로 두고 셋만 바꿔요. 준비 회전으로 원하는 코너를 데려와 쓰면 됩니다.'))];
  const ocGuide = [
    st('ocCorner', A('oc1', '꼭짓점 옮기기', "U F U'", '면 하나를 비켜 두고 돌린 뒤 되돌려요.')), st('ocEdge', A('oc2', '엣지 넣기', "R U R' U'", '3x3에서 쓰던 네 수가 여기서도 기본 동작입니다.')),
    st('ocCenter', A('oc3', '센터 셋 돌리기 1', "U F U' F' D F U F' U' F' D' F", '삼각 센터 셋만 자리를 바꿔요.'), A('oc4', '센터 셋 돌리기 2', "U F U' F' D' F U F' U' F' D F", '다른 자리의 센터 셋을 돌려요.'))];
  const dnGuide = [st('dnLow', A('dn1', '한 번에 셋', 'f', '꼭짓점 하나를 돌리면 둘레의 엣지 셋이 함께 돌아요.')), st('dnMid', A('dn2', '비켜 두고 넣기', "F R F'", '엣지를 잠깐 치워 두고 넣은 뒤 되돌려요.')), st('dnTop', A('dn3', '셋 돌리기', "F R F' R'", '두 꼭짓점을 번갈아 돌리는 교환자예요.'))];
  const hlGuide = [
    st('hlCorner', A('hl1', '코너 셋 돌리기', 'UF2 UR2 UF2 UL2 UF2 UR2 UF2 UL2', '윗면 코너 셋만 자리를 돌고 센터는 그대로예요.')),
    st('hlCenter', A('hl2', '센터 두 쌍 바꾸기 1', 'UF2 UR2 UF2 UR2 UF2 UR2', '이웃한 두 모서리를 번갈아 세 번씩 돌려요. 코너는 모두 제자리로 돌아옵니다.'), A('hl3', '센터 두 쌍 바꾸기 2', 'UF2 UL2 UF2 UL2 UF2 UL2', '왼쪽 모서리로 하는 거울 모양이에요.'))];
  const dmGuide = [{ title: '1. 꼭짓점 맞추기', text: '색이 네 개인 꼭짓점 여섯 개가 핵심이에요. 속은 스큐브라 회전 방법이 똑같습니다.', algs: [A('dm1', '슬레지해머', "r F' r' F", '스큐브의 기본 네 수가 그대로 통해요.')] },
    { title: '2. 면 삼각형 맞추기', text: '꼭짓점이 다 맞으면 면 가운데 삼각형을 정리해요.', algs: [A('dm2', '두 번 이어 쓰기', "r F' r' F r F' r' F", '슬레지해머를 이어 쓰면 꼭짓점과 면이 함께 돌아요.')] }];
  const ulGuide = [st('ulCorner', A('ul1', '코너만 바꾸기', "F R' F R' F R' F R'", '큰 조각은 그대로 두고 코너 여섯 개를 셋씩 돌려요.')),
    st('ulCenter', A('ul2', '큰 조각 셋 돌리기 1', "F R F' B R B' F R' F' B R' B'", '코너는 하나도 움직이지 않아요.'), A('ul3', '큰 조각 셋 돌리기 2', "F R F' B R' B' F R' F' B R B'", '다른 자리의 큰 조각 셋을 돌려요.'))];
  const mpGuide = [st('mpCenter', A('mp1', '세 층 돌리기', 'Uw', '맨 아랫면만 남기고 세 층을 함께 돌려요.')), st('mpCore', A('mp2', '비켜 두고 넣기', "Rw U Rw'", '세 층을 돌려 자리를 비운 뒤 되돌려요.')), st('mpMid', A('mp3', '가운데 엣지 넣기', "R U' R'", '피라밍크스의 엣지 넣기와 같습니다.')),
    st('mpWing', A('mp4', '날개 셋 돌리기 1', "U Lw U' Lw'", '네 수만으로 날개 엣지 셋만 바꿔요.'), A('mp5', '날개 셋 돌리기 2', "U Rw' U' Rw", '반대쪽 자리의 셋을 바꿔요.')), st('mpTip', A('mp6', '꼭짓점 돌리기', 'u', '소문자는 꼭짓점 하나만 돌립니다.'))];

  const swapWhite = (list, f) => list.map(g => ({ ...g, name: f(STAGE[g.stage]?.[0] || ''), desc: f(STAGE[g.stage]?.[1] || ''), tip: g.tip && f(g.tip), algs: g.algs.map(a => ({ ...a, name: f(a.name), note: f(a.note) })) }));
  const mirrorText = t => t.replace(/노란색이 없는/g, '윗면 두께가 아닌').replace(/흰색/g, '아래층').replace(/노란색|노란/g, '윗면').replace(/흰 /g, '아래층 ').replace(/옆면 색/g, '옆면 높이').replace(/앞면 색/g, '앞면 높이').replace(/색/g, '높이');

  /* ---------- 퍼즐 ---------- */
  const levelsS = [1, 2, 3, 4, 5, 7, 0, 0], levelsM = [1, 2, 3, 4, 6, 9, 14, 0, 0], levelsL = [1, 2, 3, 5, 8, 12, 0, 0];
  const levelsX = [1, 2, 3, 4, 6, 9, 0, 0], keys = g => g.map(x => x.stage);
  const PUZ = [
    { id: 'floppy', name: '플로피', full: '플로피 1x3x3', hard: 1, ground: ['#8fd3c1', '#123f36'], levels: [1, 2, 3, 4, 5, 0], len: 14, time: 60,
      intro: '한 겹짜리 가장 쉬운 큐브예요. 네 옆면을 반 바퀴씩만 돌릴 수 있고, 가능한 모양은 192가지뿐입니다. 처음이라면 여기서 시작하세요.',
      guide: [{ title: '1. 코너 맞추기', text: '이웃한 두 면을 번갈아 돌리면 코너 셋이 자리를 돕니다.', algs: [A('fl1', '코너 셋 돌리기', 'R2 F2 R2 F2', '왼쪽 뒤 코너는 그대로 둡니다.'), A('fl2', '코너 둘 대각선 바꾸기', 'R2 F2 R2', '앞 엣지도 함께 뒤집혀요.')] },
        { title: '2. 엣지 뒤집기', text: '코너가 다 맞았는데 엣지 색이 뒤집혀 있으면 둘씩 짝지어 고칩니다.', algs: [A('fl3', '이웃한 엣지 둘', 'R2 F2 R2 F2 R2 F2', '앞과 오른쪽 엣지를 함께 뒤집어요.'), A('fl4', '마주 보는 엣지 둘', 'R2 F2 B2 L2 B2 F2', '왼쪽과 오른쪽 엣지를 함께 뒤집어요.')] }] },
    { id: 'pyra', name: '피라밍크스', full: '피라밍크스', hard: 1, ground: ['#ff9f7a', '#5a2413'], levels: levelsS, len: 11, time: 120,
      intro: '네 면짜리 삼각 큐브예요. 꼭짓점을 끌면 꼭짓점만 돌고, 그 안쪽 조각을 끌면 두 층이 함께 돕니다. 대문자는 두 층, 소문자는 꼭짓점만 돌립니다.',
      guide: [{ title: '1. 꼭짓점 맞추기', text: '네 꼭짓점은 바로 안쪽 조각과 색만 맞추면 끝이에요. 공식이 필요 없습니다.', algs: [A('py0', '꼭짓점 돌리기', 'u', '위 꼭짓점만 시계 방향으로 돌려요.')] },
        { title: '2. 한 층 만들기', text: '가운데 조각의 색을 면마다 맞추고, 아랫면 엣지 세 개를 넣어요.', algs: [A('py1', '오른쪽에 엣지 넣기', "R U' R'", '위쪽 엣지를 오른쪽 아래 자리로 내립니다.'), A('py2', '왼쪽에 엣지 넣기', "L' U L", '왼쪽 자리로 내립니다.')] },
        { title: '3. 남은 엣지 세 개', text: '위쪽 엣지 셋의 상태를 보고 하나를 골라요.', algs: [A('py3', '셋 돌리기 1', "R' U L' U' L R", '위쪽 엣지를 포함한 셋이 자리를 돌아요.'), A('py4', '셋 돌리기 2', "R U' R' U' R U' R'", '위쪽 엣지 셋이 한 방향으로 돌아요.'), A('py5', '셋 돌리기 3', "R U R' U R U R'", '반대 방향으로 돌아요.'), A('py6', '둘 뒤집기', "R' L R L' U L' U' L", '자리는 맞고 색만 뒤집힌 엣지 둘을 고칩니다.')] }] },
    { id: 'c2', name: '2x2', full: '2x2 포켓 큐브', hard: 2, ground: ['#ffb3c7', '#5c1f35'], levels: levelsS, len: 11, time: 180,
      intro: '코너만 있는 작은 큐브예요. 3x3의 코너 공식이 그대로 통합니다. 어떤 모양이든 11수 안에 풀려요.', stages: ['corner1', 'oface', 'pcorner'],
      guide: [{ stage: 'corner1', algs: cornerAlgs }, { stage: 'oface', algs: oll.map(a => ({ ollT: { ...a, alg: "R U R' U' R' F R F'", note: '노란 코너 둘이 한쪽에 나란할 때.' }, ollL: { ...a, alg: "F' R U R' U' R' F R" } }[a.id] || a)) }, { stage: 'pcorner', algs: [
        A('tperm', '이웃한 코너 바꾸기', "R U R' U' R' F R2 U' R' U' R U R' F'", '색이 맞은 면을 왼쪽에 두고 시작해요.', 'top'), A('yperm', '대각선 코너 바꾸기', "F R U' R' U' R U R' F' R U R' U' R' F R F'", '색이 맞은 면이 하나도 없을 때.', 'top')] }] },
    { id: 'c3', name: '3x3', full: '3x3 큐브', hard: 3, ground: ['#7cc9f5', '#0f3a55'], levels: levelsM, len: 22, time: 300,
      intro: '가장 유명한 큐브예요. 아래층부터 한 층씩 맞추는 일곱 단계 방법을 알려 드립니다. 흰색을 아래, 노란색을 위에 두고 시작하세요.', stages: LBL, guide: [...lblGuide, fullPll] },
    { id: 'tower', name: '타워', full: '타워 2x2x3', hard: 3, ground: ['#c7bdf2', '#332a66'], levels: levelsS, len: 24, time: 300,
      intro: '세로로 긴 큐브예요. 위아래 층은 90°씩, 옆면은 반 바퀴씩만 돌아갑니다.',
      guide: [{ title: '1. 가운데 층 맞추기', text: '색 두 개짜리 조각 네 개를 먼저 맞춰요. 옆면을 반 바퀴 돌리고 윗면을 움직이는 동작을 반복합니다.', algs: [A('tw1', '가운데 이웃 조각 바꾸기', 'U2 R2 U2 R2 U2 R2', '오른쪽 앞뒤 조각을 바꿔요.'), A('tw2', '가운데 대각 조각 바꾸기', "U2 R2 U D F2 U' D' R2 U2 D2", '대각선 조각을 바꿔요.')] },
        { title: '2. 흰색 면과 노란색 면 나누기', text: '흰 코너를 아래로, 노란 코너를 위로 보냅니다.', algs: [A('tw3', '코너 내려보내기', 'R2 U R2', '윗층 코너와 아래층 코너를 맞바꿔요.')] },
        { title: '3. 윗층 코너 자리', text: '색이 맞은 면을 찾아 공식 하나로 마무리해요.', algs: [A('tw4', '이웃한 코너 바꾸기', "R2 D F2 D' R2 D R2 U' F2 R2 U'", '오른쪽 앞뒤 코너를 바꿔요.'), A('tw5', '대각선 코너 바꾸기', "U R2 U2 F2 U R2 U2 F2 U' R2 U2 F2", '앞 오른쪽과 뒤 왼쪽 코너를 바꿔요.')] }] },
    { id: 'skewb', name: '스큐브', full: '스큐브', hard: 3, ground: ['#ffb84d', '#583600'], levels: levelsS, len: 11, time: 180,
      intro: '면이 아니라 꼭짓점을 축으로 절반씩 비스듬히 돌아가요. 위쪽 꼭짓점은 F(앞) R(오른쪽) B(뒤) L(왼쪽), 바로 아래 꼭짓점은 소문자 f r b l로 부릅니다.',
      guide: [{ title: '1. 흰색 면 만들기', text: '흰 센터를 아래로 두고 흰 코너 네 개를 옆 색까지 맞춰 붙여요. 보통 7수 안에 됩니다.', algs: [A('sk0', '코너 하나 넣기', "R F' R'", '위쪽에 있는 코너를 아래로 내릴 때.')] },
        { title: '2. 노란 코너 돌리기', text: '네 번 돌리는 "슬레지해머"를 익히면 스큐브는 거의 끝이에요.', algs: [A('sk1', '슬레지해머', "r F' r' F", '스큐브의 기본 공식입니다.'), A('sk2', '코너 넷만 돌리기', "R F' R' F R F' R' F", '센터는 그대로 두고 코너 넷의 방향만 바꿔요.')] },
        { title: '3. 센터 자리 맞추기', text: '코너가 다 맞으면 남은 센터를 옮겨요.', algs: [A('sk3', '센터 셋 돌리기', "R' f' L' f L F' L' F R'", '윗면, 앞면, 오른쪽 센터가 자리를 돌아요.'), A('sk4', '센터 두 쌍 바꾸기 1', "F R' L R' F' f L' f", '위아래, 앞뒤 센터를 서로 바꿔요.'), A('sk5', '센터 두 쌍 바꾸기 2', "f' R L f F f' R' F'", '윗면과 앞면, 양옆 센터를 서로 바꿔요.')] }] },
    { id: 'mirror', name: '미러', full: '미러 큐브', hard: 4, ground: ['#f08c9b', '#4d0f1c'], levels: levelsM, len: 22, time: 600,
      intro: '색이 하나뿐이고 조각마다 두께가 달라요. 색 대신 높이를 맞추는 3x3입니다. 막히면 힌트 탭에서 색을 켜 보세요.', stages: LBL, guide: lblGuide, mirror: true },
    { id: 'c4', name: '4x4', full: '4x4 큐브', hard: 4, ground: ['#ffd84a', '#4f3f00'], levels: levelsL, len: 40, time: 900,
      intro: '고정된 센터가 없는 큐브예요. 센터를 모으고 엣지 짝을 맞추면 3x3으로 바뀝니다. 마지막에 패리티 두 가지가 나올 수 있어요.', stages: ['center', 'pair', ...LBL], guide: [...bigGuide, ...bigLbl, ...parity] },
    { id: 'c5', name: '5x5', full: '5x5 큐브', hard: 5, ground: ['#a9d86e', '#26410b'], levels: levelsL, len: 60, time: 1500,
      intro: '가운데 센터가 고정되어 있어 색 배치는 4x4보다 쉽지만 조각이 많아요. 센터, 엣지, 3x3 순서로 풀면 됩니다.', stages: ['center', 'pair', ...LBL], guide: [...bigGuide, ...bigLbl, parity[0]] },
    { id: 'dino', name: '디노', full: '디노 큐브', hard: 2, ground: ['#b9d7a0', '#2c4420'], levels: levelsS, len: 24, time: 180, stages: keys(dnGuide), guide: dnGuide,
      intro: '꼭짓점을 축으로 도는데 코너 조각이 없고 엣지 열두 개뿐이에요. 엣지는 뒤집히지 않아서 자리만 맞추면 됩니다.' },
    { id: 'diamond', name: '다이아', full: '스큐브 다이아몬드', hard: 3, ground: ['#a5e3ea', '#0f4048'], levels: levelsS, len: 11, time: 180, guide: dmGuide,
      intro: '정팔면체 모양의 스큐브예요. 여덟 면의 중심을 축으로 절반씩 돌아갑니다.' },
    { id: 'kilo', name: '킬로밍크스', full: '킬로밍크스', hard: 4, ground: ['#f7c6a3', '#54301a'], levels: levelsX, len: 50, time: 900, stages: keys(klGuide), guide: klGuide,
      intro: '메가밍크스의 2x2 판이에요. 열두 면에 코너 스무 개뿐이라 메가밍크스에 도전하기 전 연습으로 좋습니다.' },
    { id: 'mpyra', name: '마스터 피라', full: '마스터 피라밍크스', hard: 4, ground: ['#e3b7e8', '#4b2150'], levels: levelsX, len: 40, time: 900, stages: keys(mpGuide), guide: mpGuide,
      intro: '네 겹짜리 피라밍크스예요. 소문자는 꼭짓점, 대문자는 두 층, w가 붙으면 세 층을 돌립니다.' },
    { id: 'heli', name: '헬리콥터', full: '헬리콥터 큐브', hard: 5, ground: ['#9fc3f0', '#1b3358'], levels: levelsX, len: 40, time: 1200, stages: keys(hlGuide), guide: hlGuide,
      intro: '면이 아니라 모서리를 축으로 반 바퀴씩 돌아요. UF2는 윗면과 앞면 사이 모서리를 돌리라는 뜻입니다.' },
    { id: 'ultimate', name: '얼티밋', full: '스큐브 얼티밋', hard: 5, ground: ['#f2e2a0', '#4a3f10'], levels: levelsX, len: 30, time: 1200, stages: keys(ulGuide), guide: ulGuide,
      intro: '정십이면체 모양을 한 스큐브예요. 속은 스큐브지만 열두 색이라 모든 조각의 방향까지 맞춰야 합니다.' },
    { id: 'octa', name: '팔면체', full: '팔면체 큐브 (FTO)', hard: 6, ground: ['#8fdcc0', '#0f4a38'], levels: levelsX, len: 40, time: 1800, stages: keys(ocGuide), guide: ocGuide,
      intro: '여덟 면이 모두 도는 정팔면체예요. 꼭짓점 여섯, 엣지 열둘, 삼각 센터 스물네 개를 맞춥니다.' },
    { id: 'mega', name: '메가밍크스', full: '메가밍크스', hard: 6, ground: ['#ffc2d1', '#5a1d33'], levels: levelsX, len: 70, time: 1800, stages: keys(mgGuide), guide: mgGuide,
      intro: '열두 면짜리 정십이면체 큐브예요. 한 번에 72°씩 돌아갑니다. 엣지 서른 개를 아래부터 채우고, 코너 스무 개는 공식 하나로 마무리하는 방법을 알려 드려요.' },
    { id: 'c6', name: '6x6', full: '6x6 큐브', hard: 6, ground: ['#ffcf9e', '#573510'], levels: levelsL, len: 80, time: 2700, stages: ['center', 'pair', ...LBL],
      intro: '센터만 아흔여섯 조각이에요. 4x4와 같은 순서로 풀지만 엣지 한 줄에 조각이 네 개씩 들어갑니다.',
      guide: [...huge(6), { stage: 'ollpar', algs: [A('ollpar', '바깥 날개 패리티', "r2 B2 U2 l U2 r' U2 r U2 F2 r F2 l' B2 r2", '엣지를 모으다가 바깥 날개 둘만 뒤바뀌었을 때.'), A('ollpar6', '엣지 전체 뒤집기', OLL6, '앞쪽 윗면 엣지 네 조각을 통째로 뒤집어요.')] }, { stage: 'pllpar', algs: [A('pllpar6', '엣지 두 쌍 바꾸기 패리티', PLL6, '앞과 뒤의 윗면 엣지를 서로 바꿉니다.', 'top')] }] },
    { id: 'c7', name: '7x7', full: '7x7 큐브', hard: 7, ground: ['#c3cbf5', '#262f66'], levels: levelsL, len: 100, time: 3600, stages: ['center', 'pair', ...LBL],
      intro: '여기 있는 큐브 중 조각이 가장 많아요. 새로 외울 것은 거의 없고, 센터와 엣지를 끈기 있게 모으는 싸움입니다.',
      guide: [...huge(7), { stage: 'ollpar', algs: [A('ollpar', '바깥 날개 패리티', "r2 B2 U2 l U2 r' U2 r U2 F2 r F2 l' B2 r2", '한 엣지의 바깥 날개 둘만 뒤바뀌었을 때.'), A('ollpar3', '안쪽 날개 패리티', "3R2 B2 U2 3L U2 3R' U2 3R U2 F2 3R F2 3L' B2 3R2", '한 엣지의 안쪽 날개 둘만 뒤바뀌었을 때.')] }] }
  ];
  PUZ.sort((a, b) => a.hard - b.hard);
  for (const p of PUZ) {
    const f = p.mirror ? mirrorText : t => t;
    p.guide = swapWhite(p.guide, f).map((g, i) => ({ ...g, title: g.title || `${i + 1}. ${g.name}`, text: g.text || g.desc }));
    p.stageText = k => (STAGE[k] || ['', '']).map(f);
  }

  /* ---------- 레벨 ---------- */
  const LV = { 1: '한 번만', 2: '두 번', 3: '세 번', 4: '네 번', 5: '다섯 번', 6: '여섯 번', 7: '일곱 번', 8: '여덟 번', 9: '아홉 번', 12: '열두 번', 14: '열네 번' };
  const mmss = s => s >= 60 ? `${Math.floor(s / 60)}분${s % 60 ? ' ' + s % 60 + '초' : ''}` : `${s}초`;
  function level(p, i) {
    const d = p.levels[i], last = i === p.levels.length - 1, two = p.levels.filter(x => !x).length > 1;
    if (d) { const m = d <= 3 ? d : Math.ceil(d * 2); return { depth: d, name: LV[d] + ' 섞기', moves: m, goal: `${m}수 안에 풀기` }; }
    const t = two && !last ? p.time * 3 : p.time;
    return { depth: 0, name: two && last ? '스피드 도전' : '완전히 섞기', time: t, goal: `${mmss(t)} 안에 풀기` };
  }

  /* ---------- 회전 기호 읽어 주기 ---------- */
  const FACES = { U: '윗면', D: '아랫면', R: '오른쪽 면', L: '왼쪽 면', F: '앞면', B: '뒷면' };
  const PY = { U: '위', L: '왼쪽', R: '오른쪽', B: '뒤' }, SK = { F: '앞', R: '오른쪽', B: '뒤', L: '왼쪽' };
  const MG = { U: '윗면', F: '앞면', R: '오른쪽 윗면', L: '왼쪽 윗면', BR: '오른쪽 뒤 윗면', BL: '왼쪽 뒤 윗면', DR: '오른쪽 앞 아랫면', DL: '왼쪽 앞 아랫면', DBR: '오른쪽 뒤 아랫면', DBL: '왼쪽 뒤 아랫면', DB: '뒤 아랫면', D: '밑면' };
  const OC = { U: '윗면', F: '앞면', R: '오른쪽 아랫면', L: '왼쪽 아랫면', BR: '오른쪽 뒷면', BL: '왼쪽 뒷면', B: '뒤 아랫면', D: '밑면' };
  function say(P, name) {
    const t = P.turns[name], L = P.layers[t.layer], b = L.name, up = b[0].toUpperCase();
    const deg = 360 / L.order, half = L.order === 4 && t.k === 2, k = t.k > L.order / 2 ? L.order - t.k : t.k, how = half ? '반 바퀴' : `${t.k > L.order / 2 ? '반' : ''}시계 방향 ${deg * k}°`;
    let w;
    if (P.id === 'pyra' || P.id === 'mpyra') w = L.tip ? `${PY[up]} 꼭짓점만` : `${PY[up]} 꼭짓점 쪽 ${L.deep ? '세' : '두'} 층을`;
    else if (['skewb', 'diamond', 'ultimate', 'dino'].includes(P.id)) w = `${b === up ? '위쪽' : '아래쪽'} ${SK[up]} ${P.id === 'skewb' || P.id === 'dino' ? '꼭짓점' : '축'}${P.id === 'dino' ? '을' : ' 쪽 절반을'}`;
    else if (P.id === 'mega' || P.id === 'kilo') w = MG[b] + '을';
    else if (P.id === 'octa') w = OC[b] + '을';
    else if (P.id === 'heli') w = `${FACES[b[0]]}과 ${FACES[b[1]]} 사이 모서리를`;
    else if (b[0] === '3') w = `${FACES[b[1]]} 안쪽 세 번째 층만`;
    else if (L.wide) w = `${FACES[up]} 쪽 두 층을 함께`;
    else if (L.mid) w = { M: '좌우 가운데 층을 왼쪽 면 기준', E: '위아래 가운데 층을 아랫면 기준', S: '앞뒤 가운데 층을 앞면 기준' }[b];
    else if (L.inner) w = `${FACES[up]} 안쪽 두 번째 층만`;
    else w = FACES[up] + '을';
    return `${w} ${how}`;
  }
  return { PUZ, STAGE, level, say, mmss };
})();
if (typeof module !== 'undefined') module.exports = Data;
