# Snap & Scent

**[웹사이트 바로가기 — Snap & Scent](https://yumin0117.github.io/Snap-Scent/)**

별도 설치 없이 위 주소에서 React 화면과 AI 향수 추천을 사용할 수 있습니다. 교수님과 수강생에게 이 링크를 공유하세요.

기존 HTML 향수 웹사이트를 React로 전환한 학교 과제입니다. 사진·원하는 느낌·선택한 향 종류를 함께 분석해 여러 향수를 추천하고, 최대 6개 제품을 한 화면에서 비교합니다. 다시 추천받을 때는 이전 향수와 같은 향의 농도 변형까지 제외해 새로운 후보를 찾습니다.

향수 카드의 하트를 누르면 **관심 향수**에 저장됩니다. 도감·계절별 추천·AI 추천에서 공통으로 사용하고 새로고침 후에도 같은 브라우저에서 유지됩니다. 주요 향과 소개는 카드·상세보기·비교 화면에서 한국어로 표시합니다.

## 폴더

| 경로 | 내용 |
| --- | --- |
| `수정전/` | 수정 전 HTML·CSS·JavaScript 원본 14개와 SHA-256 보관 목록 |
| `수정후/` | React 화면, Gemini API 서버, 실행 설정과 테스트 |

원본의 사진 링크, 계절별 큐레이션 8개, 브라운·골드 색상과 주요 화면 구성을 이어 사용합니다. 추천용 카탈로그는 공식 브랜드 자료에서 수집한 300개 이상으로 확장했으며 **향수 도감**에서 검색할 수 있습니다. 외부 사진은 제공 사이트 상태에 따라 보이지 않을 수 있습니다.

향수 저장 파일은 [perfumeCatalog.json](수정후/src/data/perfumeCatalog.json), 브랜드별 수량·확인 시점은 [catalogInfo.json](수정후/src/data/catalogInfo.json), 수집 출처와 재구성 방법은 [카탈로그 안내](수정후/catalog-import/README.md)에 분리했습니다. 향 종류는 20가지를 제공합니다.

## IntelliJ에서 실행

1. IntelliJ의 **Open**으로 `D:\snap-scent\수정후`를 엽니다.
2. Node.js **22.12 이상**을 설치하고 IntelliJ의 Node interpreter를 설정합니다.
3. IntelliJ 터미널에서 `npm install`을 실행합니다.
4. `.env.example`을 복사해 같은 폴더에 `.env`를 만듭니다. 이미 있으면 그 파일을 엽니다.
5. `GEMINI_API_KEY="api 키 입력"`의 `api 키 입력`을 본인의 Gemini API 키로 바꿉니다.
6. 터미널에서 `npm run dev`를 실행하고 **http://127.0.0.1:5173**에 접속합니다. `package.json`의 `dev` 옆 실행 버튼으로 시작해도 됩니다.

키 입력 전에도 홈, 가이드, 계절별 추천, 비교와 입력 화면을 사용할 수 있습니다. 실제 AI 분석은 키를 넣어야 실행됩니다. 키를 바꿨으면 서버를 종료한 뒤 `npm run dev`로 다시 실행하세요.

```dotenv
GEMINI_API_KEY="api 키 입력"
GEMINI_MODEL=gemini-3.1-flash-lite
PORT=3001
```

키는 **서버의 `.env`에만** 넣습니다. `.env`는 Git에서 제외됩니다. `VITE_` 환경 변수나 React 소스에 실제 키를 넣지 마세요. 모델을 사용할 수 없으면 본인 계정에서 지원하는 이미지·텍스트·JSON 응답 모델로 `GEMINI_MODEL`을 바꾸세요. 개발 환경은 API 3001번 포트를 사용하므로 위 포트 설정을 유지하세요.

기본 모델 `gemini-3.1-flash-lite`는 사진·텍스트·JSON 응답을 지원하며 [공식 무료 등급](https://aistudio.google.com/docs/models/gemini-3.1-flash-lite#pricing)이 있습니다. 무료로 사용하려면 Google AI Studio에서 **Free Tier 프로젝트의 키**를 사용하세요. 실제 과금 등급은 Google 프로젝트의 설정에 따라 결정되므로 코드의 모델명만으로 과금 여부를 바꾸지는 않습니다. 한도 초과 시 자동 재요청이나 다른 모델로 전환하지 않고 안내합니다.

## 확인과 제출

```sh
npm test
npm run build
npm start
```

위 명령은 `수정후`에서 실행합니다. 빌드 후 `npm start`는 API와 빌드된 React 화면을 함께 **http://127.0.0.1:3001**에서 제공합니다. `npm run preview`는 정적 화면 미리보기 전용이며 API 서버를 포함하지 않습니다.

GitHub Pages는 React 화면을 제공하고, 별도 Sites 서버가 Gemini API를 호출합니다. `.github/workflows/pages.yml`에서 main 변경 시 테스트·빌드 후 React 화면을 자동 배포합니다. Vite 빌드에 들어가는 값은 공개 서버 주소인 `VITE_API_BASE_URL`뿐입니다. Gemini API 키는 공개 서버의 비밀 환경변수에 보관하며 GitHub 소스·Actions 설정·브라우저 번들에 넣지 않습니다.

`수정후/worker/index.js`가 공개 서버의 요청 검증과 분석 연결을 담당하고, 로컬 IntelliJ 개발에서는 Express 서버를 사용합니다. 양쪽 서버는 같은 프롬프트와 결과 검사를 재사용합니다. 현재 공개 주소는 비밀번호 없이 화면과 AI 추천을 사용할 수 있습니다. 방문자는 API 키를 입력할 필요가 없습니다.

상세 구조·사용자 편의성은 [수정후 README](수정후/README.md), 수업 개념 적용은 [수업개념적용](수정후/수업개념적용.md)을 참고하세요.
