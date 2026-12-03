// @vitest-environment node
import { describe, expect, it } from 'vitest';
import catalog from '../src/data/perfumeCatalog.json';
import info from '../src/data/catalogInfo.json';
import { familyCodes } from '../src/data/fragranceFamilies.js';

describe('분리된 향수 데이터', () => {
  it('300개 이상의 고유 제품과 출처를 저장한다', () => {
    expect(catalog.length).toBeGreaterThanOrEqual(300);
    expect(new Set(catalog.map(p => p.id)).size).toBe(catalog.length);
    expect(info.count).toBe(catalog.length);
    expect(info.fragranceGroups).toBeGreaterThanOrEqual(300);
    for (const p of catalog) {
      expect(p.id).toMatch(/^[a-z0-9][a-z0-9-]{0,139}$/);
      expect(p.sourceUrl).toMatch(/^https:\/\//);
      expect(p.name.trim()).not.toBe('');
      expect(p.family.every(id => familyCodes.includes(id))).toBe(true);
    }
  });
  it('원래 8개 향수의 ID와 20개 향 종류를 유지한다', () => {
    expect(familyCodes).toHaveLength(20);
    for (const id of ['diptyque-eau-rose','jo-malone-peony','acqua-mirto','byredo-blanche','aesop-tacit','le-labo-santal33','tom-ford-white-suede','margiela-jazz-club']) expect(catalog.some(p => p.id === id)).toBe(true);
  });
});
