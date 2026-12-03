export const fragranceFamilies = [
  ['', '종류를 정하지 않았어요'], ['floral', '플로럴 / 꽃향'], ['fruity', '프루티 / 과일향'],
  ['citrus', '시트러스'], ['woody', '우디 / 나무향'], ['musk', '머스크'],
  ['fresh', '프레시'], ['clean', '클린 / 비누향'], ['green', '그린 / 풀·잎 향'],
  ['aquatic', '아쿠아틱 / 물·바다 향'], ['aromatic', '아로마틱 / 허브 향'],
  ['gourmand', '구르망 / 디저트 향'], ['vanilla', '바닐라'], ['powdery', '파우더리'],
  ['spicy', '스파이시'], ['leather', '레더 / 가죽 향'], ['smoky', '스모키'],
  ['amber', '앰버'], ['oud', '우드 / 침향'], ['chypre', '시프레'], ['fougere', '푸제르'],
];
export const familyCodes = fragranceFamilies.map(([code]) => code).filter(Boolean);
export const familyLabel = (code) => fragranceFamilies.find(([value]) => value === code)?.[1] || code;
