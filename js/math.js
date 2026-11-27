// 벡터·행렬 연산 유틸리티
// - 행렬은 길이 16의 Float32Array, WebGL 규칙에 맞춰 "열 우선(column-major)"으로 저장
//   m[0] m[4] m[8]  m[12]
//   m[1] m[5] m[9]  m[13]
//   m[2] m[6] m[10] m[14]
//   m[3] m[7] m[11] m[15]

export const radians = deg => deg * Math.PI / 180;

// ---------------- 3차원 벡터 ----------------
export const add   = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub   = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const scale = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
export const dot   = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const length = a => Math.sqrt(dot(a, a));
export function normalize(a) {
  const len = length(a);
  return len > 0 ? scale(a, 1 / len) : [0, 0, 0];
}

// ---------------- 4x4 행렬 ----------------
export function identity() {
  return new Float32Array([
    1, 0, 0, 0,
    0, 1, 0, 0,
    0, 0, 1, 0,
    0, 0, 0, 1,
  ]);
}

// 행렬 곱 a * b  (b를 먼저 적용하고 그다음 a를 적용)
export function multiply(a, b) {
  const out = new Float32Array(16);
  for (let col = 0; col < 4; col++) {
    for (let row = 0; row < 4; row++) {
      let sum = 0;
      for (let k = 0; k < 4; k++) {
        sum += a[k * 4 + row] * b[col * 4 + k];
      }
      out[col * 4 + row] = sum;
    }
  }
  return out;
}

// 여러 행렬을 차례로 곱하기: mult(A, B, C) = A * B * C
export function mult(...ms) {
  return ms.reduce((acc, m) => multiply(acc, m));
}

// 이동 행렬
export function translate(tx, ty, tz) {
  const m = identity();
  m[12] = tx; m[13] = ty; m[14] = tz;
  return m;
}

// 크기 변환 행렬
export function scaleMat(sx, sy, sz) {
  const m = identity();
  m[0] = sx; m[5] = sy; m[10] = sz;
  return m;
}

// 회전 행렬
export function rotateX(deg) {
  const c = Math.cos(radians(deg)), s = Math.sin(radians(deg));
  const m = identity();
  m[5] = c;  m[9] = -s;
  m[6] = s;  m[10] = c;
  return m;
}

export function rotateY(deg) {
  const c = Math.cos(radians(deg)), s = Math.sin(radians(deg));
  const m = identity();
  m[0] = c;  m[8] = s;
  m[2] = -s; m[10] = c;
  return m;
}

export function rotateZ(deg) {
  const c = Math.cos(radians(deg)), s = Math.sin(radians(deg));
  const m = identity();
  m[0] = c;  m[4] = -s;
  m[1] = s;  m[5] = c;
  return m;
}

// 원근 투영 행렬 (Projection)
// fovy: 세로 시야각(도), aspect: 화면 가로/세로 비율, near/far: 보이는 깊이 범위
export function perspective(fovy, aspect, near, far) {
  const f = 1 / Math.tan(radians(fovy) / 2);
  const m = new Float32Array(16);
  m[0] = f / aspect;
  m[5] = f;
  m[10] = (far + near) / (near - far);
  m[11] = -1;
  m[14] = (2 * far * near) / (near - far);
  return m;
}

// 카메라(View) 행렬: eye 위치에서 at 지점을 바라봄, up은 카메라의 위쪽 방향
export function lookAt(eye, at, up) {
  const n = normalize(sub(eye, at));        // 카메라 뒤쪽 방향
  const u = normalize(cross(up, n));        // 카메라 오른쪽 방향
  const v = cross(n, u);                    // 카메라 위쪽 방향
  return new Float32Array([
    u[0], v[0], n[0], 0,
    u[1], v[1], n[1], 0,
    u[2], v[2], n[2], 0,
    -dot(u, eye), -dot(v, eye), -dot(n, eye), 1,
  ]);
}

// 법선 변환 행렬: 모델 행렬 왼쪽 위 3x3의 역행렬의 전치 (조명 계산용)
// 크기 변환(scale)을 해도 법선 벡터가 면에 수직인 상태를 유지하도록 해 줌
export function normalMatrix(m) {
  const a00 = m[0], a10 = m[1], a20 = m[2];
  const a01 = m[4], a11 = m[5], a21 = m[6];
  const a02 = m[8], a12 = m[9], a22 = m[10];

  // 여인수(cofactor)
  const c00 =   a11 * a22 - a12 * a21;
  const c01 = -(a10 * a22 - a12 * a20);
  const c02 =   a10 * a21 - a11 * a20;
  const c10 = -(a01 * a22 - a02 * a21);
  const c11 =   a00 * a22 - a02 * a20;
  const c12 = -(a00 * a21 - a01 * a20);
  const c20 =   a01 * a12 - a02 * a11;
  const c21 = -(a00 * a12 - a02 * a10);
  const c22 =   a00 * a11 - a01 * a10;

  const det = a00 * c00 + a01 * c01 + a02 * c02;
  const k = 1 / det;

  // 열 우선 3x3 행렬로 반환
  return new Float32Array([
    c00 * k, c10 * k, c20 * k,
    c01 * k, c11 * k, c21 * k,
    c02 * k, c12 * k, c22 * k,
  ]);
}
// 4x4 역행렬 (열 우선). 화면 좌표 → 3D 공간 변환(마우스로 칸 찾기)에 사용
export function invert(a) {
  const a00 = a[0],  a01 = a[1],  a02 = a[2],  a03 = a[3];
  const a10 = a[4],  a11 = a[5],  a12 = a[6],  a13 = a[7];
  const a20 = a[8],  a21 = a[9],  a22 = a[10], a23 = a[11];
  const a30 = a[12], a31 = a[13], a32 = a[14], a33 = a[15];

  const b00 = a00 * a11 - a01 * a10, b01 = a00 * a12 - a02 * a10;
  const b02 = a00 * a13 - a03 * a10, b03 = a01 * a12 - a02 * a11;
  const b04 = a01 * a13 - a03 * a11, b05 = a02 * a13 - a03 * a12;
  const b06 = a20 * a31 - a21 * a30, b07 = a20 * a32 - a22 * a30;
  const b08 = a20 * a33 - a23 * a30, b09 = a21 * a32 - a22 * a31;
  const b10 = a21 * a33 - a23 * a31, b11 = a22 * a33 - a23 * a32;

  let det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
  if (!det) return null;
  det = 1 / det;

  return new Float32Array([
    (a11 * b11 - a12 * b10 + a13 * b09) * det,
    (a02 * b10 - a01 * b11 - a03 * b09) * det,
    (a31 * b05 - a32 * b04 + a33 * b03) * det,
    (a22 * b04 - a21 * b05 - a23 * b03) * det,
    (a12 * b08 - a10 * b11 - a13 * b07) * det,
    (a00 * b11 - a02 * b08 + a03 * b07) * det,
    (a32 * b02 - a30 * b05 - a33 * b01) * det,
    (a20 * b05 - a22 * b02 + a23 * b01) * det,
    (a10 * b10 - a11 * b08 + a13 * b06) * det,
    (a01 * b08 - a00 * b10 - a03 * b06) * det,
    (a30 * b04 - a31 * b02 + a33 * b00) * det,
    (a21 * b02 - a20 * b04 - a23 * b00) * det,
    (a11 * b07 - a10 * b09 - a12 * b06) * det,
    (a00 * b09 - a01 * b07 + a02 * b06) * det,
    (a31 * b01 - a30 * b03 - a32 * b00) * det,
    (a20 * b03 - a21 * b01 + a22 * b00) * det,
  ]);
}

// 행렬 × 4차원 점
export function transformPoint(m, [x, y, z, w]) {
  return [
    m[0] * x + m[4] * y + m[8]  * z + m[12] * w,
    m[1] * x + m[5] * y + m[9]  * z + m[13] * w,
    m[2] * x + m[6] * y + m[10] * z + m[14] * w,
    m[3] * x + m[7] * y + m[11] * z + m[15] * w,
  ];
}