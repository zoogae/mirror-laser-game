// 게임에 쓰이는 3D 모델 생성
// - createCube(): 모든 객체의 기본이 되는 정육면체 (위치 + 법선)
// - buildScene(level, theme, ...): 레벨 데이터와 테마로 "그릴 부품 목록"을 만듦
import { mult, translate, scaleMat, rotateY } from './math.js';

// ---------------- 기본 정육면체 ----------------
// 한 변의 길이가 1이고 원점이 중심. 정점 36개
export function createCube() {
  const v = [
    [-0.5, -0.5,  0.5], [ 0.5, -0.5,  0.5], [ 0.5,  0.5,  0.5], [-0.5,  0.5,  0.5],
    [-0.5, -0.5, -0.5], [ 0.5, -0.5, -0.5], [ 0.5,  0.5, -0.5], [-0.5,  0.5, -0.5],
  ];
  // [꼭짓점 번호 4개, 면의 법선 벡터]
  const faces = [
    [[0, 1, 2, 3], [ 0,  0,  1]], // 앞 (+z)
    [[5, 4, 7, 6], [ 0,  0, -1]], // 뒤 (-z)
    [[4, 0, 3, 7], [-1,  0,  0]], // 왼쪽 (-x)
    [[1, 5, 6, 2], [ 1,  0,  0]], // 오른쪽 (+x)
    [[3, 2, 6, 7], [ 0,  1,  0]], // 위 (+y)
    [[4, 5, 1, 0], [ 0, -1,  0]], // 아래 (-y)
  ];

  const positions = [];
  const normals = [];
  faces.forEach(([f, n]) => {
    [f[0], f[1], f[2], f[0], f[2], f[3]].forEach(idx => {
      positions.push(...v[idx]);
      normals.push(...n);
    });
  });

  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    count: positions.length / 3,
  };
}

// 레이저 높이 (거울판·발사구 높이에 맞춤)
const LASER_Y = 0.48;

// ---------------- 좌표 변환 ----------------
// 게임판 격자 (col, row) → 3D 공간 (x, z). 게임판 중앙이 원점이 되도록 이동
//  - col: 오른쪽(+x)으로 증가, row: 앞쪽(+z)으로 증가, 바닥 윗면은 y = 0
export function gridToWorld(level, col, row) {
  const [w, h] = level.size;
  return [col - (w - 1) / 2, row - (h - 1) / 2];
}

// 부품 하나: 정육면체에 적용할 모델 행렬 + 색 + 발광 정도
// pickId: Color Picking으로 선택할 수 있는 부품의 번호 (0이면 선택 불가)
function part(model, color, emissive = 0, pickId = 0) {
  return { model, color, emissive, pickId };
}

// 크기(sx,sy,sz)의 상자를 바닥면 높이 y0에 놓고, y축으로 회전한 뒤 (x,z)로 이동
function box(x, z, y0, sx, sy, sz, color, angleDeg = 0, emissive = 0, pickId = 0) {
  const model = mult(
    translate(x, y0 + sy / 2, z),   // 3) 제자리로 이동 (바닥면이 y0에 오도록)
    rotateY(-angleDeg),             // 2) 회전 (격자 각도는 +x에서 +z 방향으로 잼)
    scaleMat(sx, sy, sz),           // 1) 크기 변환
  );
  return part(model, color, emissive, pickId);
}

// ---------------- 바닥 ----------------
// 테마의 floor 값에 따라 다른 방식으로 바닥을 만듦
function buildFloor(parts, level, th) {
  const [w, h] = level.size;

  // 공통: 게임판 받침 + 테두리
  parts.push(box(0, 0, -0.6, w + 0.3, 0.25, h + 0.3, th.slabSide));
  parts.push(box(0, -(h / 2 + 0.1), -0.35, w + 0.3, 0.36, 0.1, th.trim));
  parts.push(box(0,  (h / 2 + 0.1), -0.35, w + 0.3, 0.36, 0.1, th.trim));
  parts.push(box(-(w / 2 + 0.1), 0, -0.35, 0.1, 0.36, h + 0.1, th.trim));
  parts.push(box( (w / 2 + 0.1), 0, -0.35, 0.1, 0.36, h + 0.1, th.trim));

  if (th.floor === 'grid' || th.floor === 'neon') {
    // 판 한 장 + 얇은 격자선 (neon은 격자선이 빛남)
    const glow = th.floor === 'neon' ? 1.0 : 0;
    parts.push(box(0, 0, -0.35, w, 0.35, h, th.slabTop));
    for (let i = 0; i <= w; i++) parts.push(box(i - w / 2, 0, 0, 0.03, 0.01, h, th.line, 0, glow));
    for (let j = 0; j <= h; j++) parts.push(box(0, j - h / 2, 0, w, 0.01, 0.03, th.line, 0, glow));
    return;
  }

  // 타일형: 칸마다 상자. 받침을 채우는 판을 아래에 깔고 타일을 올림
  parts.push(box(0, 0, -0.35, w, 0.2, h, th.slabSide));
  for (let row = 0; row < h; row++) {
    for (let col = 0; col < w; col++) {
      const [x, z] = gridToWorld(level, col, row);
      if (th.floor === 'tiles') {
        // 사원: 사암 타일 체크무늬, 넓은 틈
        const c = (col + row) % 2 ? th.tileA : th.tileB;
        parts.push(box(x, z, -0.15, 0.9, 0.15, 0.9, c));
      } else if (th.floor === 'grass') {
        // 숲: 3가지 잔디색을 규칙적으로 섞어 자연스럽게
        const k = (col * 7 + row * 3) % 3;
        const c = k === 0 ? th.tileA : k === 1 ? th.tileB : th.tileC;
        parts.push(box(x, z, -0.15, 0.98, 0.15, 0.98, c));
      } else if (th.floor === 'ice') {
        // 얼음: 살짝 빛나는 타일, 좁은 틈
        const c = (col + row) % 2 ? th.tileA : th.tileB;
        parts.push(box(x, z, -0.15, 0.96, 0.15, 0.96, c, 0, 0.25));
      }
    }
  }
}

// ---------------- 설치 금지 칸 ----------------
// 레이저는 지나가지만 거울을 놓을 수 없는 칸. 테마마다 모양이 다름
function buildBlocked(parts, x, z, th) {
  parts.push(box(x, z, 0, 0.9, 0.02, 0.9, th.blockA));
  if (th.block === 'x') {            // X 표시
    parts.push(box(x, z, 0.02, 0.9, 0.01, 0.1, th.blockB, 45));
    parts.push(box(x, z, 0.02, 0.9, 0.01, 0.1, th.blockB, 135));
  } else if (th.block === 'pool') {  // 웅덩이: 안쪽이 밝은 면
    parts.push(box(x, z, 0.02, 0.62, 0.01, 0.62, th.blockB, 0, 0.2));
  } else if (th.block === 'grate') { // 환풍구: 빛나는 살 3개
    for (const o of [-0.25, 0, 0.25]) parts.push(box(x + o, z, 0.02, 0.08, 0.01, 0.7, th.blockB, 0, 0.8));
  }
}

// ---------------- 벽 ----------------
// 테마의 wall 값에 따라 다른 모양의 장애물을 만듦 (충돌 판정은 모두 같은 칸 크기)
function buildWall(parts, x, z, th) {
  switch (th.wall) {
    case 'cabinet':   // 실험 장비함: 밝은 몸통 + 회색 상판
      parts.push(box(x, z, 0, 0.86, 0.72, 0.86, th.wallA));
      parts.push(box(x, z, 0.72, 0.92, 0.08, 0.92, th.wallB));
      break;
    case 'pillar':    // 돌기둥: 받침 + 기둥 + 머리
      parts.push(box(x, z, 0, 0.84, 0.14, 0.84, th.wallB));
      parts.push(box(x, z, 0.14, 0.56, 0.86, 0.56, th.wallA));
      parts.push(box(x, z, 1.0, 0.84, 0.14, 0.84, th.wallB));
      break;
    case 'tree':      // 나무: 줄기 + 잎 2단
      parts.push(box(x, z, 0, 0.24, 0.4, 0.24, th.wallA));
      parts.push(box(x, z, 0.4, 0.84, 0.5, 0.84, th.wallB));
      parts.push(box(x, z, 0.9, 0.52, 0.3, 0.52, th.wallC));
      break;
    case 'crystal':   // 얼음: 덩어리 + 45° 돌린 결정 끝
      parts.push(box(x, z, 0, 0.84, 0.6, 0.84, th.wallA, 0, 0.2));
      parts.push(box(x, z, 0.6, 0.5, 0.45, 0.5, th.wallB, 45, 0.3));
      break;
    case 'panel':     // 우주 패널: 금속 몸통 + 빛나는 띠 + 상판
      parts.push(box(x, z, 0, 0.86, 0.8, 0.86, th.wallA));
      parts.push(box(x, z, 0.45, 0.88, 0.06, 0.88, th.wallB, 0, 1.0));
      parts.push(box(x, z, 0.8, 0.9, 0.06, 0.9, th.wallC || th.dark)); 
      break;
  }
}

// ---------------- 장면 구성 ----------------
// th: 테마 색 (themes.js의 themeOf)
// hitTargets: 레이저가 도달한 목표 번호(Set)
// selected: 선택된 거울 번호 (-1이면 선택 없음)
// hover: 드래그 중 마우스가 가리키는 칸 { cell: [col, row], valid, angle } (없으면 null)
// hitMirrors: 레이저가 닿은 거울 번호(Set). 닿은 거울은 밝게 빛남
export function buildScene(level, th, hitTargets = new Set(), selected = -1, hover = null, hitMirrors = new Set()) {
  const parts = [];

  buildFloor(parts, level, th);

  (level.blocked || []).forEach(([col, row]) => {
    const [x, z] = gridToWorld(level, col, row);
    buildBlocked(parts, x, z, th);
  });

  // 드래그 미리보기: 놓을 수 있는 칸은 주황, 없는 칸은 빨강
  if (hover) {
    const [x, z] = gridToWorld(level, hover.cell[0], hover.cell[1]);
    parts.push(box(x, z, 0, 0.96, 0.02, 0.96, hover.valid ? th.select : [0.9, 0.2, 0.2, 1], 0, 1.0));
    if (hover.valid) parts.push(box(x, z, 0.12, 0.86, 0.66, 0.06, th.mirror, hover.angle, 0.8));
  }

  level.walls.forEach(([col, row]) => {
    const [x, z] = gridToWorld(level, col, row);
    buildWall(parts, x, z, th);
  });

  // 레이저 발사 장치: 몸통 + 경고 띠 + 어두운 발사구 + 레이저 색 렌즈
  level.sources.forEach(s => {
    const [x, z] = gridToWorld(level, s.pos[0], s.pos[1]);
    const rad = s.dir * Math.PI / 180;
    const fx = Math.cos(rad), fz = Math.sin(rad);
    parts.push(box(x, z, 0, 0.72, 0.12, 0.72, th.dark));
    parts.push(box(x, z, 0.12, 0.6, 0.5, 0.6, th.device, s.dir));
    parts.push(box(x, z, 0.30, 0.62, 0.08, 0.62, th.warning, s.dir));
    parts.push(box(x + fx * 0.32, z + fz * 0.32, 0.36, 0.14, 0.24, 0.24, th.dark, s.dir));
    parts.push(box(x + fx * 0.40, z + fz * 0.40, 0.40, 0.04, 0.16, 0.16, th.laser, s.dir, 1.0));
  });

  // 도착 지점: 깃발 (레이저가 닿으면 깃발 색이 바뀌고 바닥이 빛남)
  level.targets.forEach((t, i) => {
    const [x, z] = gridToWorld(level, t.pos[0], t.pos[1]);
    const on = hitTargets.has(i);
    if (on) parts.push(box(x, z, 0, 0.9, 0.02, 0.9, th.targetOn, 0, 1.0));   // 바닥 빛
    parts.push(box(x, z, 0.02, 0.5, 0.1, 0.5, th.flagBase || th.dark));        // 받침
    parts.push(box(x - 0.12, z, 0.12, 0.05, 1.0, 0.05, th.pole || th.dark));    // 깃대
    parts.push(box(x + 0.08, z, 0.78, 0.36, 0.3, 0.03,                          // 깃발 천
                   on ? th.targetOn : th.flagOff, 0, on ? 1.0 : 0));
  });

  // 거울: 받침(설치한 거울 = 테마 색, 고정 거울 = 회색) + 거울면 + 위쪽 테두리
  // 설치한 거울만 pickId(= 거울 번호 + 1)를 가져서 클릭으로 선택·이동할 수 있음
  level.mirrors.forEach((m, i) => {
    const [x, z] = gridToWorld(level, m.pos[0], m.pos[1]);
    const id = m.rotatable ? i + 1 : 0;
    if (i === selected) {
      parts.push(box(x, z, 0, 0.96, 0.02, 0.96, th.select, 0, 1.0));   // 선택 표시
    }
    parts.push(box(x, z, 0.02, 0.56, 0.1, 0.56, m.rotatable ? th.rotBase : th.fixBase, 0, 0, id));
    const lit = hitMirrors.has(i);   // 레이저가 닿으면 거울면이 밝게 빛남
    parts.push(box(x, z, 0.12, 0.86, 0.66, 0.06, th.mirror, m.angle, lit ? 1.0 : 0.25, id));
    parts.push(box(x, z, 0.78, 0.9, 0.05, 0.09, th.dark, m.angle, 0, id));
  });

  return parts;
}

// 레이저: 레이저마다 꺾이는 지점 사이를 얇고 밝은 막대(상자)로 연결
export function buildLaser(level, th, paths) {
  const parts = [];
  for (const points of paths) {
    for (let i = 0; i < points.length - 1; i++) {
      const [x1, z1] = gridToWorld(level, points[i][0], points[i][1]);
      const [x2, z2] = gridToWorld(level, points[i + 1][0], points[i + 1][1]);
      const len = Math.hypot(x2 - x1, z2 - z1);
      if (len < 1e-6) continue;
      const angle = Math.atan2(z2 - z1, x2 - x1) * 180 / Math.PI;
      const t = th.laserWidth || 0.07;   // 레이저 굵기 (테마별로 바꿀 수 있음)
      parts.push(box((x1 + x2) / 2, (z1 + z2) / 2, LASER_Y - t / 2,
                     len, t, t, th.laser, angle, 1.0));
    }
  }
  return parts;
}