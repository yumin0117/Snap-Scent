# Snap & Scent React 버전

**[웹사이트 바로가기](https://yumin0117.github.io/Snap-Scent/)**

실행은 상위 [README](../README.md)의 IntelliJ 안내를 따릅니다. API 키를 입력하는 파일은 이 폴더의 `.env`이며, 배포용 예시는 `.env.example`입니다.

## 구현한 화면

| 화면 | 기능 | 사용자 편의성 |
| --- | --- | --- |
| 홈 | 기존 사진·배너·색상 유지, 추천 시작 버튼 | 기존 UI 흐름을 따라 새 기능으로 바로 진입 |
| 향수 가이드 | 향의 단계 아코디언, 농도별 설명 탭 | 향수 용어를 짧게 확인하고 선택에 참고 |
| 계절별 추천 | 기존 8개 향수, 계절 필터, 상세 창 | 계절에 맞는 후보를 좁혀 보고 주요 향 확인 |
| AI 향수 추천 | 사진만·글만·둘 다 입력, 향 종류 선택, Gemini 분석 | 전문 향 용어 없이 원하는 분위기를 표현 |
| 비교 | 계절별 카드와 AI 카드에서 최대 6개 선택, 가로 스크롤 표 | 향수를 하나씩 검색하는 시간을 줄이고 주요 향·설명·추천 이유를 한곳에서 비교 |

키가 없으면 안내 메시지를 표시합니다. 임의의 분석이나 고정 추천을 Gemini 응답처럼 보여주지 않습니다. 회원가입·결제 기능은 포함하지 않습니다.

## 데이터 흐름

1. React 제어 폼에서 사진과 글, 선택한 향 종류를 받습니다.
2. `FormData`와 `fetch`로 로컬 서버의 `POST /api/recommend`에 보냅니다.
3. Express가 1,000자 제한, 사진 형식과 최대 5MB 용량을 확인합니다. 사진은 메모리에서 처리하며 디스크에 저장하지 않습니다.
4. 선택한 향 종류에 맞는 기존 카탈로그 후보를 고릅니다. 서버에서만 읽는 키로 `@google/genai`의 `interactions.create`를 호출합니다.
5. 글과 사진의 Base64 데이터를 함께 Gemini에 보냅니다. `store: false`와 JSON 응답 스키마를 사용합니다.
6. 서버가 응답의 제품 ID와 중복 여부를 검사합니다. 제품명·노트·사진·브랜드 주소는 AI 생성값 대신 기존 카탈로그에서 가져옵니다.
7. React가 실제 응답의 분위기 요약, 키워드, 향수 선택 안내, 최대 3개 추천과 이유를 표시합니다. 사용자가 페이지와 계절을 옮겨 고른 최대 6개 제품을 비교 표로 보여줍니다.

사진만 올려도 대상·질감·분위기를 읽고 향의 특징을 추론합니다. 글이나 향 종류를 지정한 경우에는 명시한 취향을 우선합니다. 제품의 병 색깔보다 실제 노트와 설명을 비교하며, 3개를 억지로 채우지 않습니다. 정확한 향이 후보에 없으면 그 한계와 대체 후보의 차이를 표시하고, 맞는 후보가 전혀 없으면 분석만 표시합니다.

후보는 등록된 8개 제품 안에서 선택하므로 전 세계 모든 제품을 검색하는 서비스는 아닙니다. 제품 데이터는 기존 과제에서 옮긴 설명이며 실시간 재고·가격을 조회하지 않습니다.

기본 모델은 무료 등급을 지원하는 `gemini-3.1-flash-lite`입니다. 현재 사용한 멀티모달 input 형식에 맞춰 SDK의 API 버전을 `v1beta`로 명시합니다. SDK 기본 버전인 `v1`에 이 입력 형식을 그대로 보내면 400 오류가 발생합니다. [API 버전 설정](https://aistudio.google.com/api-reference/api-versions#configure-api-version)

## 파일 구조

```text
src/
  App.jsx                 페이지 전환, 공통 비교 목록, 모달 상태
  components/             Header, Modal, PerfumeCard, PerfumeDetail, Comparison
  pages/                  HomePage, GuidePage, SeasonPage, RecommendPage
  services/               화면에서 호출하는 fetch 함수
  data/                   기존 향수 8개와 배너 데이터
  styles/legacy.css       원본 main.css 보존
  styles/app.css          입력·결과·비교·모바일 스타일
server/
  index.js                .env 로드, 로컬 서버 시작
  app.js                  업로드 검사, API 라우트, 빌드 화면 제공
  catalog.js              서버에서도 사용하는 동일 카탈로그
  gemini.js               Gemini 요청, 응답 검사, 오류 변환
tests/                    API와 React 동작 검사
worker/index.js           공개 추천 서버: 업로드 검사, 출처·접속 제한, Gemini 연결
scripts/build-worker.mjs  공개 서버용 Worker ESM 빌드
```

배포 키 노출을 막기 위해 Gemini 호출은 Express 서버로 분리했습니다. React 화면은 수업에서 다룬 함수 컴포넌트, Props, Hook, 이벤트, 조건부 렌더링, map, 제어 폼을 중심으로 작성했습니다. TypeScript, 상태 관리 라이브러리, 라우터는 사용하지 않았습니다. Vite는 개발 서버와 빌드 도구로 사용합니다.

## 오류와 접근성

- 요청 상태를 대기·요청 중·성공·오류로 표시합니다. 요청 중에는 로딩 안내와 중복 요청 방지를 적용하고, 초기화·화면 이동 시 진행 요청을 취소합니다.
- API 오류가 나도 사진과 글을 유지하며 `다시 시도` 버튼을 제공합니다. 성공 결과 아래의 `다시 추천받기`는 현재 사진·글·향 종류로 새 요청을 보냅니다.
- 초기화는 State를 비우고 useRef로 실제 파일 입력 값도 비웁니다. 같은 사진을 다시 선택할 수 있습니다.
- 분석 요청은 45초 제한이며 서버의 동시 분석은 3건으로 제한합니다.
- 이미지 미리보기 URL과 배너 타이머는 정리합니다.
- 입력 라벨, 키보드 포커스, 본문 바로가기, 네이티브 dialog, 오류 알림과 좁은 화면 레이아웃을 제공합니다.
- 외부 제품 사진 로딩이 실패하면 제품명과 브랜드를 대신 표시합니다.

## 검증 범위

`npm test`는 네트워크 대신 모의 Gemini 응답을 사용해 사진·텍스트 전달, 향 종류 필터, 잘못된 입력과 응답, 키 미입력, 결과 렌더링, 비교 표, 요청 취소를 검사합니다. 실제 SDK의 HTTP 요청도 모의 전송으로 확인해 `v1beta` 경로를 검증합니다. `npm run build`로 실제 배포 파일을 생성합니다. 실제 키로 호출하는 테스트는 자동 테스트에 포함하지 않습니다.

공식 문서: [Gemini 시작하기](https://aistudio.google.com/docs/get-started), [이미지 입력](https://aistudio.google.com/docs/image-understanding), [구조화된 응답](https://aistudio.google.com/docs/structured-output).

## 공개 접속

GitHub Actions가 `GITHUB_PAGES=true`로 빌드하여 `/Snap-Scent/` 경로에서 실행합니다. 공개해도 되는 추천 서버 주소만 `VITE_API_BASE_URL`로 설정하며, 로컬 `.env`나 Gemini 키를 배포 파일에 복사하지 않습니다. 브라우저에는 Gemini API 키를 입력하거나 저장하는 기능이 없습니다.

공개 서버의 비밀 환경변수: `GEMINI_API_KEY`, 선택 사항인 `CLASS_ACCESS_CODE`. 비밀이 아닌 환경변수: `GEMINI_MODEL`, `ALLOWED_ORIGIN`. 공개 요청의 사진·글은 저장하지 않으며, 오류 응답에는 원본 SDK 오류와 키를 넣지 않습니다. 출처 제한과 서버 인스턴스별 짧은 시간의 요청 횟수 제한을 적용합니다. API 사용 한도는 Google 프로젝트의 무료 등급 설정에 따릅니다.
