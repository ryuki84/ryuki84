# 큐브 놀이터

브라우저에서 바로 하는 3D 큐브 맞추기 게임입니다. 빌드 없이 `index.html`을 열면 됩니다(three.js와 글꼴은 CDN에서 받습니다).

- 큐브 9종: 플로피, 피라밍크스, 2x2, 3x3, 타워, 스큐브, 미러, 4x4, 5x5
- 큐브마다 레벨 6~9개와 자유 연습, 기록은 브라우저에 저장
- 힌트: 지금 상태를 실제로 풀어서 단계 설명과 다음 수를 화살표로 표시
- 공식: 그림과 함께 보고, 3D로 재생하거나 따라 돌리기

| 파일 | 하는 일 |
| --- | --- |
| `js/engine.js` | 도형을 잘라 조각을 만들고 회전을 순열로 계산 |
| `js/solver.js` | 최단 탐색, 3x3 층별 풀이, 4x4·5x5 줄이기 풀이 |
| `js/data.js` | 퍼즐, 레벨, 단계 설명, 공식 |
| `js/view.js` | three.js 화면과 끌기 조작 |
| `js/app.js` | 게임 진행과 화면 구성 |

## 테스트

```
node test/solver.test.js 30   # 무작위로 섞어 전부 풀리는지
node test/data.test.js        # 공식이 설명대로 움직이는지
THREE_JS=<three r128 three.min.js 경로> OUT=<캡처 폴더> node test/ui.js   # Playwright 필요
```
