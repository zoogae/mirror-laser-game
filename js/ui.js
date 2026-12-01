// 화면(HTML) 관련 기능: 화면 전환, 창 열기·닫기, 카드·보관함 그리기
const $ = id => document.getElementById(id);

// 자물쇠 아이콘 (노란색)
const LOCK = `<svg class="lock" viewBox="0 0 64 64" aria-hidden="true">
  <path d="M20 28v-8a12 12 0 0 1 24 0v8" fill="none" stroke="#f2c200" stroke-width="5"/>
  <rect x="14" y="28" width="36" height="28" rx="4" fill="#ffe14d" stroke="#f2c200" stroke-width="3"/>
  <circle cx="32" cy="41" r="4" fill="#b38f00"/></svg>`;

export function showScreen(name) {
  document.body.dataset.screen = name;
}

export function currentScreen() {
  return document.body.dataset.screen;
}

export function openModal(id)  { $(id).classList.add('open'); }
export function closeModal(id) { $(id).classList.remove('open'); }
export function closeAllModals() {
  document.querySelectorAll('.modal.open').forEach(m => m.classList.remove('open'));
}
export function isModalOpen() {
  return !!document.querySelector('.modal.open');
}

// 버튼 클릭 연결
export function on(id, fn) {
  $(id).addEventListener('click', fn);
}

// 스테이지 카드 5개
// stages: [{ stage, name, accent, locked, done, total }]
export function renderStages(stages, onPick) {
  const grid = $('stage-grid');
  grid.innerHTML = '';
  stages.forEach(s => {
    const card = document.createElement('button');
    card.className = 'card' + (s.done === s.total ? ' done' : '');
    card.style.setProperty('--card-accent', s.accent);
    card.disabled = s.locked;
    card.innerHTML = `
      <span class="card-num">STAGE ${s.stage}</span>
      <span class="card-name">${s.name}</span>
      <span class="card-sub">${s.locked ? '잠김' : `${s.done} / ${s.total} 클리어`}</span>
      ${s.locked ? LOCK : ''}`;
    if (!s.locked) card.addEventListener('click', () => onPick(s.stage));
    grid.appendChild(card);
  });
}

// 레벨 카드 3개
// levels: [{ index, id, locked, cleared }]
export function renderLevels(title, accent, levels, onPick) {
  $('levels-title').textContent = title;
  const grid = $('level-grid');
  grid.innerHTML = '';
  levels.forEach(l => {
    const card = document.createElement('button');
    card.className = 'card' + (l.cleared ? ' done' : '');
    card.style.setProperty('--card-accent', accent);
    card.disabled = l.locked;
    card.innerHTML = `
      <span class="card-num">${l.id}</span>
      <span class="card-sub">${l.locked ? '잠김' : l.cleared ? '✓ 클리어' : '도전하기'}</span>
      ${l.locked ? LOCK : ''}`;
    if (!l.locked) card.addEventListener('click', () => onPick(l.index));
    grid.appendChild(card);
  });
}

// 플레이 화면 위쪽 정보: 깃발 수, 레이저가 닿은 거울 수, 안내 문구
export function setHud(levelText, hit, total, lit, mirrors, hint) {
  $('level-info').textContent = levelText;
  const flag = $('flag-info');
  flag.textContent = `깃발 ${hit} / ${total} · 거울 ${lit} / ${mirrors}`;
  flag.classList.toggle('all', hit === total && lit === mirrors);
  $('hud-hint').textContent = hint;
}

// 아래 보관함: 남은 거울은 채운 칸, 설치한 거울은 빈 칸
export function renderTray(remaining, total, onSlotDown) {
  const box = $('tray-slots');
  box.innerHTML = '';
  for (let i = 0; i < total; i++) {
    const slot = document.createElement('div');
    slot.className = 'slot ' + (i < remaining ? 'has' : 'empty');
    if (i < remaining) slot.addEventListener('mousedown', onSlotDown);
    box.appendChild(slot);
  }
}

// 클리어 창
export function showClear(message, hasNext) {
  $('clear-msg').innerHTML = message;
  $('btn-clear-next').style.display = hasNext ? '' : 'none';
  openModal('modal-clear');
}