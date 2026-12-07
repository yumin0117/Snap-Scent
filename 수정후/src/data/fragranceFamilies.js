export const fragranceFamilies = [
  ['', '종류를 정하지 않았어요'], ['floral', '플로럴 / 꽃향'], ['fruity', '프루티 / 과일향'],
  ['citrus', '시트러스 / 감귤향'], ['woody', '우디 / 나무향'], ['musk', '머스크 / 포근한 살결향'],
  ['fresh', '프레시 / 산뜻한 향'], ['clean', '클린 / 비누향'], ['green', '그린 / 풀·잎 향'],
  ['aquatic', '아쿠아틱 / 물·바다 향'], ['aromatic', '아로마틱 / 허브 향'],
  ['gourmand', '구르망 / 달콤한 디저트 향'], ['vanilla', '바닐라 / 달콤한 향'], ['powdery', '파우더리 / 보송한 분가루 향'],
  ['spicy', '스파이시 / 알싸한 향신료 향'], ['leather', '레더 / 가죽 향'], ['smoky', '스모키 / 장작 연기 향'],
  ['amber', '앰버 / 달고 따뜻한 향'], ['oud', '침향 / 짙은 나무향'], ['chypre', '시프레 / 이끼와 나무향'], ['fougere', '푸제르 / 풀과 숲의 향'],
];
export const familyCodes = fragranceFamilies.map(([code]) => code).filter(Boolean);
export const familyLabel = (code) => fragranceFamilies.find(([value]) => value === code)?.[1] || code;
