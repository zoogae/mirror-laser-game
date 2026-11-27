// 레벨 데이터 (5개 스테이지 × 3개 레벨 = 15개)
// - 좌표는 게임판 격자 [col, row] (col: 오른쪽, row: 앞쪽으로 증가)
// - 각도는 도 단위, 격자의 +col 방향이 0°, +row 방향이 90°
//   · sources[].dir: 레이저 발사 방향 (0, 90, 180, 270)
//   · mirrors[].angle: 거울판이 놓인 방향 (45° 단위). 처음 각도는 일부러 틀리게 둠
// - 테마는 스테이지 번호로 정해짐 (themes.js의 STAGE_THEMES)
// - solution: 각 거울의 정답 각도 (mirrors 순서와 같음, 7단계 검증용)
// - 같은 스테이지의 레벨은 거울 종류와 개수가 같고, 배치만 다름

const rot = (pos, angle) => ({ pos, angle, rotatable: true });    // 회전 거울
const fix = (pos, angle) => ({ pos, angle, rotatable: false });   // 고정 거울

export const LEVELS = [
  // ---------------- Stage 1: 실험실 · 회전 거울 1개 ----------------
  { id: '1-1', stage: 1, size: [7, 7],
    sources: [ { pos: [0, 3], dir: 0 } ],
    mirrors: [ rot([4, 3], 45) ],
    walls:   [ [2, 1], [2, 5], [6, 6] ],
    targets: [ { pos: [4, 0] } ],
    solution: [135] },
  { id: '1-2', stage: 1, size: [7, 7],
    sources: [ { pos: [3, 6], dir: 270 } ],
    mirrors: [ rot([3, 2], 45) ],
    walls:   [ [1, 4], [5, 4], [5, 0] ],
    targets: [ { pos: [6, 2] } ],
    solution: [135] },
  { id: '1-3', stage: 1, size: [7, 7],
    sources: [ { pos: [6, 1], dir: 180 } ],
    mirrors: [ rot([1, 1], 45) ],
    walls:   [ [3, 3], [4, 5], [0, 4] ],
    targets: [ { pos: [1, 5] } ],
    solution: [135] },

  // ---------------- Stage 2: 고대 사원 · 회전 거울 2개 ----------------
  { id: '2-1', stage: 2, size: [7, 7],
    sources: [ { pos: [0, 1], dir: 0 } ],
    mirrors: [ rot([4, 1], 135), rot([4, 5], 45) ],
    walls:   [ [2, 3], [6, 3] ],
    targets: [ { pos: [1, 5] } ],
    solution: [45, 135] },
  { id: '2-2', stage: 2, size: [7, 7],
    sources: [ { pos: [5, 6], dir: 270 } ],
    mirrors: [ rot([5, 2], 135), rot([1, 2], 45) ],
    walls:   [ [3, 4], [3, 0], [6, 4] ],
    targets: [ { pos: [1, 5] } ],
    solution: [45, 135] },
  { id: '2-3', stage: 2, size: [7, 7],
    sources: [ { pos: [6, 4], dir: 180 } ],
    mirrors: [ rot([2, 4], 135), rot([2, 0], 45) ],
    walls:   [ [4, 2], [0, 1], [4, 6] ],
    targets: [ { pos: [5, 0] } ],
    solution: [45, 135] },

  // ---------------- Stage 3: 숲 · 회전 거울 3개 + 장애물 ----------------
  { id: '3-1', stage: 3, size: [7, 7],
    sources: [ { pos: [0, 3], dir: 0 } ],
    mirrors: [ rot([2, 3], 45), rot([2, 1], 45), rot([5, 1], 135) ],
    walls:   [ [4, 3], [3, 4], [4, 4], [1, 5], [6, 2] ],
    targets: [ { pos: [5, 5] } ],
    solution: [135, 135, 45] },
  { id: '3-2', stage: 3, size: [7, 7],
    sources: [ { pos: [3, 6], dir: 270 } ],
    mirrors: [ rot([3, 5], 135), rot([1, 5], 135), rot([1, 1], 45) ],
    walls:   [ [3, 3], [2, 3], [5, 3], [0, 0] ],
    targets: [ { pos: [5, 1] } ],
    solution: [45, 45, 135] },
  { id: '3-3', stage: 3, size: [7, 7],
    sources: [ { pos: [6, 0], dir: 90 } ],
    mirrors: [ rot([6, 4], 45), rot([2, 4], 135), rot([2, 1], 135) ],
    walls:   [ [4, 2], [5, 5], [3, 6], [0, 4] ],
    targets: [ { pos: [0, 1] } ],
    solution: [135, 45, 45] },

  // ---------------- Stage 4: 얼음 동굴 · 고정 거울 2개 + 회전 거울 2개 ----------------
  { id: '4-1', stage: 4, size: [7, 7],
    sources: [ { pos: [2, 3], dir: 0 } ],
    mirrors: [ fix([3, 3], 45), rot([3, 6], 45), rot([1, 6], 135), fix([1, 0], 135) ],
    walls:   [ [5, 2], [5, 5], [0, 3] ],
    targets: [ { pos: [5, 0] } ],
    solution: [45, 135, 45, 135] },
  { id: '4-2', stage: 4, size: [7, 7],
    sources: [ { pos: [0, 5], dir: 0 } ],
    mirrors: [ rot([3, 5], 45), fix([3, 2], 135), rot([6, 2], 45), fix([6, 0], 45) ],
    walls:   [ [1, 3], [4, 4], [5, 6] ],
    targets: [ { pos: [1, 0] } ],
    solution: [135, 135, 135, 45] },
  { id: '4-3', stage: 4, size: [7, 7],
    sources: [ { pos: [6, 6], dir: 270 } ],
    mirrors: [ fix([6, 3], 45), rot([3, 3], 135), fix([3, 1], 45), rot([1, 1], 45) ],
    walls:   [ [5, 0], [4, 5], [2, 4] ],
    targets: [ { pos: [1, 5] } ],
    solution: [45, 45, 45, 135] },

  // ---------------- Stage 5: 우주 정거장 · 고정 거울 2개 + 회전 거울 3개, 목표 2개 ----------------
  { id: '5-1', stage: 5, size: [7, 7],
    sources: [ { pos: [0, 1], dir: 0 }, { pos: [6, 6], dir: 270 } ],
    mirrors: [ rot([3, 1], 135), fix([3, 4], 135), rot([2, 4], 45), rot([6, 5], 135), fix([4, 5], 135) ],
    walls:   [ [5, 2], [1, 3], [5, 0] ],
    targets: [ { pos: [2, 6] }, { pos: [4, 6] } ],
    solution: [45, 135, 135, 45, 135] },
  { id: '5-2', stage: 5, size: [7, 7],
    sources: [ { pos: [1, 6], dir: 0 }, { pos: [6, 0], dir: 180 } ],
    mirrors: [ rot([4, 6], 45), fix([4, 3], 135), rot([2, 0], 45), fix([2, 3], 135), rot([0, 3], 45) ],
    walls:   [ [3, 1], [5, 5], [2, 5] ],
    targets: [ { pos: [6, 3] }, { pos: [0, 5] } ],
    solution: [135, 135, 135, 135, 135] },
  { id: '5-3', stage: 5, size: [7, 7],
    sources: [ { pos: [0, 2], dir: 0 }, { pos: [5, 6], dir: 270 } ],
    mirrors: [ rot([3, 2], 135), fix([3, 5], 45), rot([5, 3], 135), fix([1, 3], 45), rot([1, 1], 135) ],
    walls:   [ [4, 0], [2, 5], [6, 3] ],
    targets: [ { pos: [6, 5] }, { pos: [0, 1] } ],
    solution: [45, 45, 45, 45, 45] },
];