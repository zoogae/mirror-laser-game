// 진행 상황 (클리어한 레벨) 저장·불러오기
// - 브라우저의 localStorage에 저장해서 창을 닫았다 열어도 유지됨
// - 레벨 잠금 규칙: 첫 레벨은 항상 열림, 그 외에는 바로 앞 레벨을 클리어해야 열림

import { LEVELS } from './levels.js';

const KEY = 'mirrorLaser.progress.v1';
let cleared = new Set();

export function loadProgress() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) cleared = new Set(JSON.parse(raw));
  } catch (e) {
    cleared = new Set();   // 저장소를 쓸 수 없는 환경이면 이번 실행 동안만 기억
  }
}

function save() {
  try { localStorage.setItem(KEY, JSON.stringify([...cleared])); } catch (e) { /* 무시 */ }
}

export function resetProgress() { cleared = new Set(); save(); }
export function markCleared(id)  { cleared.add(id); save(); }
export function isLevelCleared(id) { return cleared.has(id); }

export function isLevelUnlocked(index) {
  return index === 0 || cleared.has(LEVELS[index - 1].id);
}

// 스테이지는 그 스테이지의 첫 레벨이 열려 있으면 열림
export function isStageUnlocked(stage) {
  return isLevelUnlocked(LEVELS.findIndex(l => l.stage === stage));
}

// [클리어한 레벨 수, 전체 레벨 수]
export function stageProgress(stage) {
  const list = LEVELS.filter(l => l.stage === stage);
  return [list.filter(l => cleared.has(l.id)).length, list.length];
}

// 아직 클리어하지 않은 첫 레벨 (모두 클리어했으면 0)
export function firstUnclearedIndex() {
  const i = LEVELS.findIndex(l => !cleared.has(l.id));
  return i < 0 ? 0 : i;
}