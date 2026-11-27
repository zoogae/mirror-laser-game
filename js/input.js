// 플레이 화면 마우스·키보드 입력
// - 보관함의 거울을 끌어서 게임판에 설치 (드래그 앤 드롭)
// - 설치한 거울: 클릭 → 선택, 끌기 → 다른 칸으로 이동, 게임판 밖으로 끌기 → 보관함으로 회수
// - Q / E: 선택한 거울 회전, R: 초기화, Delete: 선택한 거울 회수
// - 오른쪽 드래그: 카메라 회전, 마우스 휠: 확대·축소
//
// game 객체가 실제 동작을 제공 (main.js):
//   isActive(), pickMirror(x, y), isPlaced(i), select(i), screenToCell(clientX, clientY),
//   liftMirror(i) → angle, dropMirror(cell, angle) → 성공 여부, returnToTray(),
//   setHover(cell, angle), rotate(delta), reset(), removeSelected()

const ghost = () => document.getElementById('drag-ghost');
const DRAG_START = 5;   // 이만큼(px) 움직여야 클릭이 아니라 드래그로 판단

export function setupInput(canvas, camera, game) {
  let orbit = null;   // 카메라 회전 중인 마우스 위치
  let drag = null;    // 거울 드래그 상태 { from: 'tray' | 'board', index, angle, x, y, moved }

  canvas.addEventListener('contextmenu', e => e.preventDefault());

  // ---------------- 게임판 위에서 누르기 ----------------
  canvas.addEventListener('mousedown', e => {
    if (!game.isActive()) return;

    if (e.button === 2) {                       // 오른쪽: 카메라 회전 시작
      orbit = { x: e.clientX, y: e.clientY };
      return;
    }
    if (e.button !== 0) return;

    // Color Picking으로 클릭한 거울 찾기 (캔버스 픽셀 좌표, y는 아래에서 위로)
    const rect = canvas.getBoundingClientRect();
    const px = Math.floor((e.clientX - rect.left) * canvas.width / rect.width);
    const py = Math.floor((rect.bottom - e.clientY) * canvas.height / rect.height);
    const i = game.pickMirror(px, py);

    game.select(i);
    if (i >= 0 && game.isPlaced(i)) {
      // 설치한 거울: 일단 선택, 움직이면 드래그로 전환
      drag = { from: 'board', index: i, angle: 0, x: e.clientX, y: e.clientY, moved: false };
    }
  });

  // ---------------- 보관함에서 누르기 (ui.js의 칸에 연결) ----------------
  function beginTrayDrag(e) {
    if (!game.isActive() || e.button !== 0) return;
    e.preventDefault();
    game.select(-1);
    drag = { from: 'tray', index: -1, angle: 45, x: e.clientX, y: e.clientY, moved: true };
    moveGhost(e);
  }

  // ---------------- 움직이기 ----------------
  window.addEventListener('mousemove', e => {
    if (orbit) {
      camera.azimuth -= (e.clientX - orbit.x) * 0.4;
      camera.elevation = clamp(camera.elevation + (e.clientY - orbit.y) * 0.3, 15, 85);
      orbit = { x: e.clientX, y: e.clientY };
      return;
    }
    if (!drag) return;

    if (!drag.moved) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < DRAG_START) return;
      drag.moved = true;
      drag.angle = game.liftMirror(drag.index);   // 게임판에서 들어 올림 (각도는 유지)
    }
    moveGhost(e);
    game.setHover(game.screenToCell(e.clientX, e.clientY), drag.angle);
  });

  // ---------------- 놓기 ----------------
  window.addEventListener('mouseup', e => {
    if (e.button === 2) orbit = null;
    if (e.button !== 0 || !drag) return;

    if (drag.moved) {
      const cell = game.screenToCell(e.clientX, e.clientY);
      // 놓을 수 없는 곳(게임판 밖, 다른 물체 위)이면 보관함으로 돌아감
      if (!game.dropMirror(cell, drag.angle)) game.returnToTray();
      game.setHover(null);
      ghost().style.display = 'none';
    }
    drag = null;
  });

  canvas.addEventListener('wheel', e => {
    if (!game.isActive()) return;
    e.preventDefault();
    camera.distance = clamp(camera.distance * (1 + e.deltaY * 0.001), 8, 30);
  }, { passive: false });

  window.addEventListener('keydown', e => {
    if (!game.isActive()) return;
    const key = e.key.toLowerCase();
    if (key === 'q') game.rotate(-45);   // 반시계 방향
    if (key === 'e') game.rotate(45);    // 시계 방향
    if (key === 'r') game.reset();
    if (key === 'delete' || key === 'backspace') game.removeSelected();
  });

  return { beginTrayDrag };
}

// 드래그 중 마우스를 따라다니는 거울 아이콘 (칸 위에서는 3D 미리보기가 대신 보임)
function moveGhost(e) {
  const g = ghost();
  g.style.display = 'block';
  g.style.left = e.clientX + 'px';
  g.style.top = e.clientY + 'px';
}

function clamp(v, min, max) {
  return Math.min(max, Math.max(min, v));
}