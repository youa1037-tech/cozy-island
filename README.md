# 🍃 포근한 섬 마을 (Cozy Island)

두 사람이 함께 노는 DS풍 동물의숲 스타일 3D 웹 게임.

## 빌드
```bash
node tools/build.mjs      # → dist/index.html (한 장짜리, 아티팩트에 그대로 올림)
```
외부 패키지 없이 Node 18 이상이면 됩니다. 실행 파일에는 three.js r128과 게임 텍스처, 캐릭터 모델이 들어 있습니다.

## 폴더
| 경로 | 내용 |
|---|---|
| `src/world/` | 섬 지형, 강·언덕, 건물, 자연물, 시간·계절 |
| `src/actors/` | 플레이어 데이터, 캐릭터 모델 불러오기·동작, 2인 상호작용 |
| `src/systems/` | 상호작용, 주머니에 떨어진 아이템, 박물관, 집 실내, 상점 실내, 하루 일과, 저장 |
| `src/online/` | 온라인 2인 연결과 동기화 |
| `src/ui/` | 주머니·상점 창, 미니맵 |
| `src/render/` | 렌더러, 화면 모드, 머티리얼·배칭 최적화 |
| `src/core/` | 소리, 입력, 메인 루프, 시작 |
| `src/data/` | 아이템·가구·작물 목록과 게임 상태 |
| `src/styles/` | 화면 CSS |
| `assets/models/` | 캐릭터 모델 (`chestnut.glb` = 1P, `noir.glb` = 2P) |
| `vendor/` | 파일 안에 넣는 라이브러리 (GLTFLoader r128, supabase-js) |
| `legacy/` | 나누기 전 프로토타입 한 장짜리 HTML (실행되는 보관본) |
| `docs/DESIGN.md` | 개발 방향과 확정한 결정 |

`src/manifest.json` 순서대로 파일을 이어 붙여 하나의 스크립트로 만듭니다. 지금은 파일만 나눈 상태라 함수가 서로를 전역으로 부르고, ES 모듈로 바꾸는 건 다음 단계에서 조금씩 진행합니다.
