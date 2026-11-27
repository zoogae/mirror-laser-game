import {normalMatrix } from './math.js';

// 1) WebGL 컨텍스트 얻기
export function initGL(canvas) {
  const gl = canvas.getContext('webgl');
  if (!gl) {
    alert('이 브라우저는 WebGL을 지원하지 않습니다.');
    throw new Error('WebGL not supported');
  }
  return gl;
}

// 2) .glsl 파일을 텍스트로 읽어오기 (로컬 서버 필요)
export async function loadText(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`파일을 불러오지 못했습니다: ${url}`);
  return res.text();
}

// 3) 셰이더 하나 컴파일
function compileShader(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error('셰이더 컴파일 오류:\n' + log);
  }
  return shader;
}

// 4) 정점 셰이더 + 프래그먼트 셰이더를 연결해 프로그램 생성
export function createProgram(gl, vsSource, fsSource) {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSource);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSource);
  const program = gl.createProgram();
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error('프로그램 링크 오류:\n' + gl.getProgramInfoLog(program));
  }
  return program;
}

// 5) 캔버스의 실제 픽셀 크기를 화면 크기에 맞추기
export function resizeCanvas(gl) {
  const canvas = gl.canvas;
  const dpr = window.devicePixelRatio || 1;
  const w = Math.floor(canvas.clientWidth * dpr);
  const h = Math.floor(canvas.clientHeight * dpr);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  gl.viewport(0, 0, canvas.width, canvas.height);
}

// 정점 데이터(위치·법선)를 GPU 버퍼에 올림
export function createMesh(gl, data) {
  const position = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, position);
  gl.bufferData(gl.ARRAY_BUFFER, data.positions, gl.STATIC_DRAW);

  const normal = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, normal);
  gl.bufferData(gl.ARRAY_BUFFER, data.normals, gl.STATIC_DRAW);

  return { position, normal, count: data.count };
}

// 셰이더 변수 위치를 한 번만 찾아 저장
export function getLocations(gl, program) {
  return {
    vPosition:  gl.getAttribLocation(program, 'vPosition'),
    vNormal:    gl.getAttribLocation(program, 'vNormal'),
    model:      gl.getUniformLocation(program, 'modelMatrix'),
    view:       gl.getUniformLocation(program, 'viewMatrix'),
    projection: gl.getUniformLocation(program, 'projectionMatrix'),
    normalMat:  gl.getUniformLocation(program, 'normalMatrix'),
    color:      gl.getUniformLocation(program, 'objectColor'),
    lightDir:   gl.getUniformLocation(program, 'lightDir'),
    emissive:   gl.getUniformLocation(program, 'emissive'),
  };
}

// 부품 목록, 정육면체 붙이기
export function drawParts(gl, loc, mesh, parts) {
  gl.bindBuffer(gl.ARRAY_BUFFER, mesh.position);
  gl.vertexAttribPointer(loc.vPosition, 3, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(loc.vPosition);

  gl.bindBuffer(gl.ARRAY_BUFFER, mesh.normal);
  gl.vertexAttribPointer(loc.vNormal, 3, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(loc.vNormal);

  for (const p of parts) {
    gl.uniformMatrix4fv(loc.model, false, p.model);
    gl.uniformMatrix3fv(loc.normalMat, false, normalMatrix(p.model));
    gl.uniform4fv(loc.color, p.color);
    gl.uniform1f(loc.emissive, p.emissive);
    gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
  }
}

// 화면에 보이지 않는 별도 버퍼(Framebuffer)에 "객체 ID 색"으로 그린 뒤 픽셀을 읽어 객체를 찾음
export function createPickBuffer(gl) {
  const fb = gl.createFramebuffer();
  const tex = gl.createTexture();
  const depth = gl.createRenderbuffer();
  return { fb, tex, depth, width: 0, height: 0 };
}

// 캔버스 크기가 바뀌면 피킹 버퍼 크기도 맞춤
function resizePickBuffer(gl, pick) {
  const w = gl.canvas.width, h = gl.canvas.height;
  if (pick.width === w && pick.height === h) return;
  pick.width = w;
  pick.height = h;

  gl.bindTexture(gl.TEXTURE_2D, pick.tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  gl.bindRenderbuffer(gl.RENDERBUFFER, pick.depth);
  gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h);

  gl.bindFramebuffer(gl.FRAMEBUFFER, pick.fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, pick.tex, 0);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, pick.depth);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
}

// 부품들을 ID 색으로 그리고 (x, y) 픽셀의 ID를 반환 (0이면 아무것도 없음)
// - pickId가 있는 부품: 빨강 채널에 ID를 담은 색 (ID / 255)
// - 나머지 부품: 검정 (ID 0). 거울을 가리는 물체도 그려야 가려진 거울이 잘못 선택되지 않음
export function pickAt(gl, loc, mesh, parts, pick, x, y) {
  resizePickBuffer(gl, pick);
  gl.bindFramebuffer(gl.FRAMEBUFFER, pick.fb);
  gl.viewport(0, 0, pick.width, pick.height);
  gl.clearColor(0, 0, 0, 1);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

  const idParts = parts.map(p => ({
    model: p.model,
    color: p.pickId ? [p.pickId / 255, 0, 0, 1] : [0, 0, 0, 1],
    emissive: 1.0,          // 조명 영향 없이 색 그대로 출력
  }));
  drawParts(gl, loc, mesh, idParts);

  const pixel = new Uint8Array(4);
  gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);

  //console.log(`Picking (${x}, ${y}) → 픽셀 RGBA`, Array.from(pixel), '→ ID', pixel[0]);
  return pixel[0];
}