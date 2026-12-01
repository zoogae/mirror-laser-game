// 레벨 데이터 (5개 스테이지 × 3개 레벨 = 15개)
// - 좌표는 게임판 격자 [col, row] (col: 오른쪽, row: 앞쪽으로 증가)
// - 각도는 도 단위, 격자의 +col 방향이 0°, +row 방향이 90°
//   · sources[].dir: 레이저 발사 방향 (0, 90, 180, 270)
//   · mirrors: rot = 보관함으로 들어가는 거울(위치·각도는 정답 예시), fix = 처음부터 놓인 고정 거울
// - blocked: 설치 금지 칸 (레이저는 지나가지만 거울을 놓을 수 없음)
// - 테마는 스테이지 번호로 정해짐 (themes.js의 STAGE_THEMES)
// - 모든 레벨은 자동 검증됨: 보관함 거울을 전부 써야만 풀리고(지름길 없음), 정답은 1~2가지

const rot = (pos, angle) => ({ pos, angle, rotatable: true });    // 설치 거울 (정답 예시)
const fix = (pos, angle) => ({ pos, angle, rotatable: false });   // 고정 거울

export const LEVELS = [
  // ---------------- Stage 1: 실험실 · 7×7 · 설치 거울 1개 ----------------
  { id: '1-1', stage: 1, size: [7,7],
    sources: [ { pos: [6, 2], dir: 90 } ],
    mirrors: [ rot([6, 6], 135) ],
    walls:   [ [2, 6], [2, 3], [5, 1] ],
    blocked: [ [6, 5] ],
    targets: [ { pos: [3, 6] } ] },
  { id: '1-2', stage: 1, size: [7,7],
    sources: [ { pos: [0, 5], dir: 0 } ],
    mirrors: [ rot([4, 5], 135) ],
    walls:   [ [6, 0], [2, 6], [3, 1] ],
    blocked: [ [5, 5] ],
    targets: [ { pos: [4, 2] } ] },
  { id: '1-3', stage: 1, size: [7,7],
    sources: [ { pos: [1, 5], dir: 270 } ],
    mirrors: [ rot([1, 2], 135) ],
    walls:   [ [2, 5], [0, 3], [3, 4] ],
    blocked: [ [1, 0] ],
    targets: [ { pos: [5, 2] } ] },

  // ---------------- Stage 2: 고대 사원 · 7×7 · 설치 거울 2개 ----------------
  { id: '2-1', stage: 2, size: [7,7],
    sources: [ { pos: [5, 4], dir: 180 } ],
    mirrors: [ rot([2, 4], 45), rot([2, 1], 135) ],
    walls:   [ [0, 3], [1, 1], [2, 5] ],
    blocked: [ [4, 1], [3, 1] ],
    targets: [ { pos: [6, 1] } ] },
  { id: '2-2', stage: 2, size: [7,7],
    sources: [ { pos: [3, 2], dir: 180 } ],
    mirrors: [ rot([0, 2], 135), rot([0, 6], 45) ],
    walls:   [ [1, 4], [2, 4], [4, 0] ],
    blocked: [ [1, 2], [2, 2] ],
    targets: [ { pos: [3, 6] } ] },
  { id: '2-3', stage: 2, size: [7,7],
    sources: [ { pos: [3, 6], dir: 180 } ],
    mirrors: [ rot([1, 6], 45), rot([1, 2], 135) ],
    walls:   [ [0, 1], [3, 1], [6, 4] ],
    blocked: [ [2, 2], [0, 2] ],
    targets: [ { pos: [5, 2] } ] },

  // ---------------- Stage 3: 숲 · 7×7 · 설치 거울 3개 + 장애물 ----------------
  { id: '3-1', stage: 3, size: [7,7],
    sources: [ { pos: [6, 5], dir: 270 } ],
    mirrors: [ rot([6, 2], 45), rot([2, 2], 135), rot([2, 6], 45) ],
    walls:   [ [0, 6], [1, 3], [4, 1], [4, 0], [1, 0], [0, 2] ],
    blocked: [ [5, 6], [6, 4], [6, 3], [4, 2] ],
    targets: [ { pos: [6, 6] } ] },
  { id: '3-2', stage: 3, size: [7,7],
    sources: [ { pos: [4, 6], dir: 180 } ],
    mirrors: [ rot([1, 6], 45), rot([1, 3], 135), rot([5, 3], 135) ],
    walls:   [ [5, 6], [5, 4], [1, 1], [6, 0], [3, 4], [2, 4] ],
    blocked: [ [0, 0], [5, 2], [0, 6] ],
    targets: [ { pos: [5, 0] } ] },
  { id: '3-3', stage: 3, size: [7,7],
    sources: [ { pos: [0, 1], dir: 0 } ],
    mirrors: [ rot([3, 1], 45), rot([3, 5], 45), rot([5, 5], 135) ],
    walls:   [ [4, 6], [4, 1], [1, 2], [3, 0], [1, 3], [4, 3] ],
    blocked: [ [2, 1], [3, 2], [1, 1] ],
    targets: [ { pos: [5, 1] } ] },

  // ---------------- Stage 4: 얼음 동굴 · 8×8 · 고정 거울 2개 + 설치 거울 2개 ----------------
  { id: '4-1', stage: 4, size: [8,8],
    sources: [ { pos: [4, 0], dir: 0 } ],
    mirrors: [ rot([7, 0], 45), fix([7, 3], 135), rot([3, 3], 135), fix([3, 5], 135) ],
    walls:   [ [1, 6], [3, 7], [5, 1], [3, 2], [2, 3] ],
    blocked: [ [5, 0], [6, 0], [3, 4] ],
    targets: [ { pos: [0, 5] } ] },
  { id: '4-2', stage: 4, size: [8,8],
    sources: [ { pos: [4, 7], dir: 0 } ],
    mirrors: [ fix([6, 7], 135), fix([6, 3], 45), rot([3, 3], 135), rot([3, 7], 135) ],
    walls:   [ [0, 6], [4, 0], [5, 0], [2, 3], [1, 6] ],
    blocked: [ [6, 4], [5, 3], [4, 3] ],
    targets: [ { pos: [1, 7] } ] },
  { id: '4-3', stage: 4, size: [8,8],
    sources: [ { pos: [6, 4], dir: 270 } ],
    mirrors: [ rot([6, 1], 45), fix([1, 1], 135), rot([1, 6], 45), fix([5, 6], 135) ],
    walls:   [ [5, 2], [3, 2], [2, 7], [7, 3], [1, 0] ],
    blocked: [ [6, 3], [6, 0], [6, 2] ],
    targets: [ { pos: [5, 3] } ] },

  // ---------------- Stage 5: 우주 정거장 · 9×9 · 고정 거울 2개 + 설치 거울 3개, 레이저·깃발 2개씩 ----------------
  { id: '5-1', stage: 5, size: [9,9],
    sources: [ { pos: [0, 5], dir: 90 }, { pos: [0, 1], dir: 90 } ],
    mirrors: [ fix([0, 8], 45), rot([5, 8], 135), rot([0, 3], 45), rot([4, 3], 45), fix([4, 7], 135) ],
    walls:   [ [5, 0], [8, 2], [3, 1], [1, 5], [7, 0], [4, 2] ],
    blocked: [ [0, 4], [5, 3], [0, 6], [0, 7] ],
    targets: [ { pos: [5, 2] }, { pos: [1, 7] } ] },
  { id: '5-2', stage: 5, size: [9,9],
    sources: [ { pos: [7, 8], dir: 270 }, { pos: [0, 7], dir: 0 } ],
    mirrors: [ fix([7, 4], 45), rot([5, 4], 45), rot([2, 7], 135), fix([2, 3], 45), rot([0, 3], 45) ],
    walls:   [ [3, 2], [5, 8], [3, 8], [3, 7], [0, 8], [7, 3] ],
    blocked: [ [1, 7], [4, 4], [1, 4], [7, 7] ],
    targets: [ { pos: [5, 1] }, { pos: [0, 0] } ] },
  { id: '5-3', stage: 5, size: [9,9],
    sources: [ { pos: [4, 3], dir: 0 }, { pos: [8, 0], dir: 180 } ],
    mirrors: [ rot([7, 3], 45), rot([7, 8], 135), rot([3, 0], 135), fix([3, 6], 135), fix([1, 6], 45) ],
    walls:   [ [1, 1], [2, 1], [5, 1], [0, 8], [6, 4], [2, 8] ],
    blocked: [ [5, 3], [8, 3], [2, 0], [0, 0] ],
    targets: [ { pos: [3, 8] }, { pos: [1, 2] } ] },
];
