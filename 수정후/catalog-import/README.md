# 향수 저장 데이터와 수집 출처

실제 앱이 읽는 데이터는 `../src/data/perfumeCatalog.json`입니다. 브랜드별 정리 자료는 이 폴더에, 수집 코드는 `../scripts/catalog-import/`에, 병합·중복 제거·탐색 태그 분류 코드는 `../scripts/build-catalog.mjs`에 분리했습니다.

`수정후`에서 `npm run catalog:build`를 실행하면 세 그룹의 JSON을 합쳐 카탈로그와 `catalogInfo.json`을 다시 만듭니다. 기존 8개 향수 ID는 유지합니다. 제품명·브랜드·노트·이미지·제품 URL·출처 URL·확인 날짜를 저장하며, 확인하지 못한 노트와 사진은 지어내지 않고 공란으로 둡니다.

| 정리 자료 | 브랜드 | 출처 기록 | 수집 코드 |
| --- | --- | --- | --- |
| `elc.json` | Tom Ford, Jo Malone | `elc-sources.json` | `scripts/catalog-import/elc.cjs` |
| `niche.json` | Diptyque, Byredo, Le Labo, Aesop, BDK Parfums | `niche-sources.json` | `scripts/catalog-import/niche.cjs` |
| `italy.json` | Acqua di Parma, Maison Margiela, Penhaligon's | `italy-sources.json` | `scripts/catalog-import/italy.mjs` |

공식 공개 제품 목록·사이트맵·제품 페이지를 기준으로 수집했습니다. 일부 공식 사이트의 접속 제한으로 노트를 확인하지 못한 제품이 있으며, 그 제한은 출처 기록에 남겼습니다. 국가별 상품 구성, 단종·한정판, 접속 제한 때문에 각 브랜드가 과거에 만든 모든 제품까지 완전하게 수집했다고 주장하지 않습니다. 새 제품은 출처 URL과 함께 추가할 수 있습니다.

용량·세트·바디·캔들·포장만 다른 상품은 제외했습니다. EDP·EDT·Absolu처럼 서로 다른 농도의 실제 제품은 별도 항목으로 표시하지만, 재추천에서는 같은 향 이름의 농도 변형도 함께 제외합니다. 정확한 제품 수와 같은 향 이름의 묶음 수는 `catalogInfo.json`에 기록합니다.

공식 사이트: [Tom Ford](https://www.tomfordbeauty.com/), [Jo Malone](https://www.jomalone.com/), [Diptyque](https://www.diptyqueparis.com/), [Byredo](https://www.byredo.com/), [Le Labo](https://www.lelabofragrances.com/), [Aesop](https://www.aesop.com/), [Acqua di Parma](https://www.acquadiparma.com/), [Maison Margiela](https://www.maisonmargiela-fragrances.eu/), [Penhaligon's](https://www.penhaligons.com/), [BDK Parfums](https://bdkparfums.com/).
