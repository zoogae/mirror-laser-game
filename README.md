## Mirror-Laser Game
 
WebGL 기반 3D 레이저 반사 퍼즐 게임 · 컴퓨터 그래픽스와 메타버스 개인 프로젝트
 
거울을 게임판에 놓고 돌려서 레이저를 모든 깃발에 보내면 클리어합니다.
외부 엔진 없이 **WebGL + JavaScript + GLSL**로 구현했습니다.
 
**플레이 링크**: [text](https://zoogae.github.io/mirror-laser-game/)
 
## 조작
 
| 입력 | 동작 |
|---|---|
| 보관함의 거울 끌어서 놓기 | 거울 설치 |
| 클릭 / 끌기 | 거울 선택 / 이동 (게임판 밖으로 끌면 회수) |
| `Q` / `E` | 선택한 거울 45° 회전 |
| `Delete` | 선택한 거울 회수 |
| `R` | 레벨 초기화 |
| 오른쪽 드래그 / 휠 | 카메라 회전 / 확대·축소 |
 
## 스테이지
 
5개 스테이지 × 3개 레벨 = 15개 레벨
 
| 스테이지 | 테마 | 거울 구성 |
|---|---|---|
| 1 | 실험실 | 설치 1 |
| 2 | 고대 사원 | 설치 2 |
| 3 | 숲 | 설치 3 + 장애물 |
| 4 | 얼음 동굴 | 고정 2 + 설치 2 |
| 5 | 우주 정거장 | 고정 2 + 설치 3, 깃발 2개 |
 
## 실행
 
셰이더 파일을 `fetch`로 읽으므로 로컬 서버가 필요합니다.
VS Code의 **Live Server**로 `index.html`을 열거나 다음 명령을 실행합니다.
 
```bash
python -m http.server 5500
```
 
## 핵심 기술
 
- **반사**: `r = d − 2(d·n)n`
- **충돌 판정**: 레이저(반직선)와 거울·벽(선분)의 교차점 중 가장 가까운 것 선택
- **변환**: Model · View · Projection 행렬, 법선 행렬
- **조명**: 램버트 확산광 + 발광
- **Picking**: Color Picking(거울 선택), Ray Picking(설치할 칸 찾기)
- **깊이 검사**: Z-buffer

## 구조
 
```
index.html        화면·창 구성
css/style.css     디자인
js/main.js        게임 진행
js/renderer.js    WebGL 렌더링, Color Picking
js/math.js        벡터·행렬
js/objects.js     3D 모델
js/laser.js       충돌·반사 계산
js/levels.js      레벨 데이터
js/themes.js      스테이지 테마
js/input.js       입력, 드래그 앤 드롭
js/progress.js    진행 상황 저장
js/ui.js          화면 전환
shaders/          GLSL 셰이더
```
 