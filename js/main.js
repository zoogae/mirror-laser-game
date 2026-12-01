import { initGL, loadText, createProgram, resizeCanvas,
         createMesh, getLocations, drawParts,
         createPickBuffer, pickAt } from './renderer.js';
import { perspective, lookAt, radians, mult, invert, transformPoint } from './math.js';
import { createCube, buildScene, buildLaser } from './objects.js';
import { traceLaser, isCleared } from './laser.js';
import { setupInput } from './input.js';
import { LEVELS } from './levels.js';
import { BACKGROUND, THEMES, STAGE_THEMES, themeOf } from './themes.js';
import * as progress from './progress.js';
import * as ui from './ui.js';

// ======================= 게임 상태 =======================
const game = {
  levelIndex: 0,
  level: null,        // 현재 레벨 (고정 거울 + 설치한 거울)
  theme: null,
  inventory: 0,       // 보관함에 남은 거울 수
  totalMirrors: 0,    // 이 레벨에서 쓸 수 있는 거울 수
  selected: -1,       // 선택한 거울 번호
  hover: null,        // 드래그 미리보기
  lifted: null,       // 드래그로 들어 올린 거울
  cleared: false,     // 이번 레벨 클리어 여부
  lastParts: [],      // 마지막으로 그린 부품 (Picking용)
  viewProj: null,     // Projection × View (마우스 → 칸 변환용)
};

const DEFAULT_CAMERA = { azimuth: -30, elevation: 48, distance: 14 };
const camera = { ...DEFAULT_CAMERA };

// 게임판 크기에 맞춘 카메라 (7×7 기준 거리 14 → 9×9는 18)
function resetCamera() {
  const n = game.level ? Math.max(...game.level.size) : 7;
  Object.assign(camera, DEFAULT_CAMERA, { distance: 2 * n });
}

async function main() {
  // ---------------- WebGL 준비 ----------------
  const canvas = document.getElementById('gl-canvas');
  const gl = initGL(canvas);
  const program = createProgram(gl,
    await loadText('shaders/vertex.glsl'),
    await loadText('shaders/fragment.glsl'));
  gl.useProgram(program);
  const loc = getLocations(gl, program);
  const cubeMesh = createMesh(gl, createCube());
  const pickBuffer = createPickBuffer(gl);
  gl.enable(gl.DEPTH_TEST);

  progress.loadProgress();

  // ======================= 레벨 =======================
  // 레벨 데이터의 회전 거울은 게임판에서 빼고 "보관함"으로 옮김 → 플레이어가 직접 설치
  function startLevel(index) {
    const data = LEVELS[index];
    game.levelIndex = index;
    game.level = structuredClone(data);
    game.level.mirrors = data.mirrors.filter(m => !m.rotatable).map(m => ({ ...m }));
    game.totalMirrors = data.mirrors.filter(m => m.rotatable).length;
    game.inventory = game.totalMirrors;
    game.theme = themeOf(game.level);
    game.selected = -1;
    game.hover = null;
    game.lifted = null;
    game.cleared = false;
    resetCamera();
    document.documentElement.style.setProperty('--accent', game.theme.accent);
    updateTray();
    ui.closeAllModals();
    ui.showScreen('play');
  }

  function updateTray() {
    ui.renderTray(game.inventory, game.totalMirrors, e => input.beginTrayDrag(e));
  }

  // 칸이 비어 있는지 (벽·발사 장치·깃발·거울·설치 금지 칸이 아니어야 설치 가능)
  function isFreeCell([c, r]) {
    const L = game.level;
    const same = p => p[0] === c && p[1] === r;
    if (c < 0 || r < 0 || c >= L.size[0] || r >= L.size[1]) return false;
    return !L.walls.some(same) &&
           !L.sources.some(s => same(s.pos)) &&
           !L.targets.some(t => same(t.pos)) &&
           !L.mirrors.some(m => same(m.pos)) &&
           !(L.blocked || []).some(same);
  }

  // ======================= 입력에 쓰이는 동작 =======================
  const actions = {
    isActive: () => ui.currentScreen() === 'play' && !ui.isModalOpen() && !game.cleared,

    pickMirror: (x, y) => pickAt(gl, loc, cubeMesh, game.lastParts, pickBuffer, x, y) - 1,
    isPlaced:   i => !!game.level.mirrors[i]?.placed,
    select:     i => { game.selected = i; },

    // 마우스 위치 → 게임판 칸 (Ray Picking: 화면의 점을 3D 광선으로 바꿔 바닥 평면과 교차)
    screenToCell(clientX, clientY) {
      if (!game.viewProj) return null;
      const rect = canvas.getBoundingClientRect();
      const nx = ((clientX - rect.left) / rect.width) * 2 - 1;     // 정규화 장치 좌표(NDC) -1 ~ 1
      const ny = 1 - ((clientY - rect.top) / rect.height) * 2;
      const inv = invert(game.viewProj);
      const near = transformPoint(inv, [nx, ny, -1, 1]);
      const far  = transformPoint(inv, [nx, ny,  1, 1]);
      const p0 = near.slice(0, 3).map(v => v / near[3]);
      const p1 = far.slice(0, 3).map(v => v / far[3]);
      const t = (0 - p0[1]) / (p1[1] - p0[1]);                       // 바닥 평면 y = 0과 만나는 지점
      if (!(t > 0)) return null;
      const x = p0[0] + t * (p1[0] - p0[0]);
      const z = p0[2] + t * (p1[2] - p0[2]);
      const [w, h] = game.level.size;
      const col = Math.round(x + (w - 1) / 2);                      // gridToWorld의 반대 계산
      const row = Math.round(z + (h - 1) / 2);
      if (col < 0 || row < 0 || col >= w || row >= h) return null;
      return [col, row];
    },

    liftMirror(i) {
      const m = game.level.mirrors.splice(i, 1)[0];
      game.lifted = m;
      game.selected = -1;
      return m.angle;
    },

    dropMirror(cell, angle) {
      if (!cell || !isFreeCell(cell)) return false;
      game.level.mirrors.push({ pos: cell, angle, rotatable: true, placed: true });
      if (game.lifted) game.lifted = null;   // 게임판 안에서 옮긴 경우
      else { game.inventory--; updateTray(); }   // 보관함에서 꺼낸 경우
      game.selected = game.level.mirrors.length - 1;
      return true;
    },

    returnToTray() {
      if (game.lifted) {                     // 게임판에서 들고 나온 거울 → 보관함으로
        game.lifted = null;
        game.inventory++;
        updateTray();
      }
    },

    setHover(cell, angle) {
      game.hover = cell ? { cell, angle, valid: isFreeCell(cell) } : null;
    },

    rotate(delta) {
      const m = game.level.mirrors[game.selected];
      if (!m || !m.rotatable) return;
      // 45° 단위 정수로 저장, 거울은 양면이라 0~179°로 정리
      m.angle = ((m.angle + delta) % 180 + 180) % 180;
    },

    reset: () => startLevel(game.levelIndex),

    removeSelected() {
      const m = game.level.mirrors[game.selected];
      if (!m || !m.placed) return;
      game.level.mirrors.splice(game.selected, 1);
      game.selected = -1;
      game.inventory++;
      updateTray();
    },
  };

  const input = setupInput(canvas, camera, actions);

  // ======================= 화면 이동 =======================
  function goTitle() {
    ui.closeAllModals();
    ui.showScreen('title');
  }

  function goStages() {
    const stages = [1, 2, 3, 4, 5].map(stage => {
      const th = THEMES[STAGE_THEMES[stage]];
      const [done, total] = progress.stageProgress(stage);
      return { stage, name: th.name, accent: th.accent,
               locked: !progress.isStageUnlocked(stage), done, total };
    });
    ui.renderStages(stages, goLevels);
    ui.closeAllModals();
    ui.showScreen('stages');
  }

  function goLevels(stage) {
    const th = THEMES[STAGE_THEMES[stage]];
    const levels = LEVELS.map((l, index) => ({ ...l, index }))
      .filter(l => l.stage === stage)
      .map(l => ({ index: l.index, id: l.id,
                   locked: !progress.isLevelUnlocked(l.index),
                   cleared: progress.isLevelCleared(l.id) }));
    ui.renderLevels(`STAGE ${stage} · ${th.name}`, th.accent, levels, startLevel);
    ui.closeAllModals();
    ui.showScreen('levels');
  }

  // ---------------- 버튼 연결 ----------------
  ui.on('btn-howto', () => ui.openModal('modal-howto'));
  ui.on('btn-howto-back', () => ui.closeModal('modal-howto'));
  ui.on('btn-howto-start', () => startLevel(progress.firstUnclearedIndex()));
  ui.on('btn-start', goStages);
  ui.on('btn-new', () => ui.openModal('modal-confirm'));
  ui.on('btn-confirm-no', () => ui.closeModal('modal-confirm'));
  ui.on('btn-confirm-yes', () => {            // 새로 시작: 진행 초기화 후 1-1부터
    progress.resetProgress();
    startLevel(0);
  });
  ui.on('btn-stages-back', goTitle);
  ui.on('btn-levels-back', goStages);
  ui.on('btn-reset', () => actions.reset());
  ui.on('btn-settings', () => ui.openModal('modal-settings'));

  document.querySelectorAll('#modal-settings [data-action]').forEach(btn =>
    btn.addEventListener('click', () => {
      const a = btn.dataset.action;
      ui.closeModal('modal-settings');
      if (a === 'restart') actions.reset();
      if (a === 'camera')  resetCamera();
      if (a === 'levels')  goLevels(game.level.stage);
      if (a === 'home')    goTitle();
    }));

  ui.on('btn-clear-next', () => startLevel(game.levelIndex + 1));
  ui.on('btn-clear-home', goTitle);

  // Esc: 열린 창 닫기 / 플레이 중이면 설정 창 열기
  window.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (ui.isModalOpen()) {
      ['modal-settings', 'modal-howto', 'modal-confirm'].forEach(ui.closeModal);
    } else if (ui.currentScreen() === 'play' && !game.cleared) {
      ui.openModal('modal-settings');
    }
  });

  // ---------------- 클리어 처리 ----------------
  function onCleared() {
    game.cleared = true;
    game.selected = -1;
    const L = game.level;
    progress.markCleared(L.id);
    const next = LEVELS[game.levelIndex + 1];
    let msg = `STAGE ${L.id} 완료`;
    if (!next) msg += '<br><b>모든 레벨을 클리어했어요!</b>';
    else if (next.stage !== L.stage) msg += `<br><b>STAGE ${next.stage} · ${THEMES[STAGE_THEMES[next.stage]].name}</b>이(가) 열렸어요!`;
    // 깃발이 켜지는 모습을 잠깐 보여 준 뒤 창 띄우기
    setTimeout(() => ui.showClear(msg, !!next), 700);
  }

  // ======================= 그리기 =======================
  function render() {
    requestAnimationFrame(render);
    if (ui.currentScreen() !== 'play' || !game.level) return;

    resizeCanvas(gl);
    const aspect = gl.canvas.width / gl.canvas.height;
    const projection = perspective(45, aspect, 0.1, 100);
    const az = radians(camera.azimuth), el = radians(camera.elevation);
    const eye = [
      camera.distance * Math.cos(el) * Math.sin(az),
      camera.distance * Math.sin(el),
      camera.distance * Math.cos(el) * Math.cos(az),
    ];
    const target = [0, 0, 0.11 * Math.max(...game.level.size)];   // 게임판 중심보다 조금 앞을 바라봄 → 아래 보관함에 가리지 않게
    const view = lookAt(eye.map((v, i) => v + target[i]), target, [0, 1, 0]);
    game.viewProj = mult(projection, view);

    gl.uniformMatrix4fv(loc.projection, false, projection);
    gl.uniformMatrix4fv(loc.view, false, view);
    gl.uniform3fv(loc.lightDir, [-0.5, 1.0, 0.7]);

    const L = game.level;
    const laser = traceLaser(L);
    game.lastParts = buildScene(L, game.theme, laser.hitTargets, game.selected, game.hover, laser.hitMirrors);

    gl.clearColor(...BACKGROUND);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    drawParts(gl, loc, cubeMesh, game.lastParts);
    drawParts(gl, loc, cubeMesh, buildLaser(L, game.theme, laser.paths));

    // 클리어 조건: ① 모든 깃발에 레이저가 닿음 ② 보관함 거울을 모두 설치 ③ 설치한 거울 모두에 레이저가 닿음
    const placed = L.mirrors.map((m, i) => (m.placed ? i : -1)).filter(i => i >= 0);
    const litMirrors = placed.filter(i => laser.hitMirrors.has(i)).length;
    const flagsDone = isCleared(L, laser.hitTargets);
    const mirrorsDone = game.inventory === 0 && litMirrors === game.totalMirrors;

    ui.setHud(`STAGE ${L.id} · ${game.theme.name}`,
              laser.hitTargets.size, L.targets.length, litMirrors, game.totalMirrors,
              flagsDone && !mirrorsDone ? '모든 거울에 레이저가 닿아야 해요' : '');
    if (!game.cleared && flagsDone && mirrorsDone) onCleared();
  }
  requestAnimationFrame(render);
}

main().catch(err => {
  console.error(err);
  alert(err.message);
});