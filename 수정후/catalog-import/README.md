# 향수 저장 데이터와 수집 출처

실제 앱이 읽는 데이터는 `../src/data/perfumeCatalog.json`입니다. 브랜드별 정리 자료는 이 폴더에, 수집 코드는 `../scripts/catalog-import/`에, 병합·중복 제거·탐색 태그 분류 코드는 `../scripts/build-catalog.mjs`에 분리했습니다.

`수정후`에서 `npm run catalog:build`를 실행하면 세 그룹의 JSON과 `enrichment-*.json`, `image-assets.json`을 합쳐 카탈로그와 `catalogInfo.json`을 다시 만듭니다. 기존 8개 향수 ID는 유지합니다. 현재 334개 모두 주요 향과 로컬 제품 사진이 있으며, 누락되면 빌드 검사에서 실패합니다.

| 정리 자료 | 브랜드 | 출처 기록 | 수집 코드 |
| --- | --- | --- | --- |
| `elc.json` | Tom Ford, Jo Malone | `elc-sources.json` | `scripts/catalog-import/elc.cjs` |
| `niche.json` | Diptyque, Byredo, Le Labo, Aesop, BDK Parfums | `niche-sources.json` | `scripts/catalog-import/niche.cjs` |
| `italy.json` | Acqua di Parma, Maison Margiela, Penhaligon's | `italy-sources.json` | `scripts/catalog-import/italy.mjs` |

공식 공개 제품 목록·사이트맵·제품 페이지를 기준으로 수집했습니다. 초기 수집의 빈 향 정보는 2026-12-07 농도별 제품 자료로 보완했습니다. LABDANUM 18의 구체적인 향은 Luckyscent 제품 자료를 보조 출처로 사용했고, 두 제품 사진은 Bloomingdale’s와 John Lewis의 해당 제품 사진을 사용했습니다. 1차·보조 출처는 개별 보완 JSON에 구분했습니다. 국가별 상품 구성과 단종·한정판 차이 때문에 브랜드의 전 세계 모든 제품을 보장하지 않습니다.

`image-assets.json`은 실제 제품 사진 334장의 원본 URL·파일 경로·크기·SHA-256을 기록합니다. `public/images/perfumes/`에는 검증한 WebP 파일만 두며 일반 병 그림이나 텍스트로 제품 사진을 대체하지 않습니다. `glossary-specialties.json`과 `src/data/scentGlossary.js`는 전문적인 향 이름을 익숙한 느낌으로 풀어 설명하는 근거와 규칙입니다. 설명은 향의 인상을 돕는 비유이며 제품의 전성분 목록을 뜻하지 않습니다.

용량·세트·바디·캔들·포장만 다른 상품은 제외했습니다. EDP·EDT·Absolu처럼 서로 다른 농도의 실제 제품은 별도 항목으로 표시하지만, 재추천에서는 같은 향 이름의 농도 변형도 함께 제외합니다. 정확한 제품 수와 같은 향 이름의 묶음 수는 `catalogInfo.json`에 기록합니다.

공식 사이트: [Tom Ford](https://www.tomfordbeauty.com/), [Jo Malone](https://www.jomalone.com/), [Diptyque](https://www.diptyqueparis.com/), [Byredo](https://www.byredo.com/), [Le Labo](https://www.lelabofragrances.com/), [Aesop](https://www.aesop.com/), [Acqua di Parma](https://www.acquadiparma.com/), [Maison Margiela](https://www.maisonmargiela-fragrances.eu/), [Penhaligon's](https://www.penhaligons.com/), [BDK Parfums](https://bdkparfums.com/).
