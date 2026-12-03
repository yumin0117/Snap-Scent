import { readFileSync } from 'node:fs';

// 기존 season.html의 향수 정보와 사진 주소를 그대로 옮긴 데이터입니다.
export const perfumes = JSON.parse(readFileSync(new URL('../src/data/perfumeCatalog.json', import.meta.url), 'utf8'));
export { familyCodes as families } from '../src/data/fragranceFamilies.js';
