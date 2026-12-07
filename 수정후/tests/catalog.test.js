// @vitest-environment node
import { describe, expect, it } from 'vitest';
import catalog from '../src/data/perfumeCatalog.json';
import info from '../src/data/catalogInfo.json';
import { familyCodes } from '../src/data/fragranceFamilies.js';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import assets from '../catalog-import/image-assets.json';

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
  it('모든 향수에 실제 주요 향과 검증된 로컬 제품 사진을 갖춘다', () => {
    expect(info.withNotes).toBe(catalog.length);
    for(const perfume of catalog){
      expect(perfume.notes.trim(),perfume.name).not.toBe('');
      expect(perfume.imageUrl,perfume.name).toMatch(/^\/images\/perfumes\/[a-z0-9-]+\.webp$/);
      const photo=assets[perfume.id];
      expect(photo.path).toBe(perfume.imageUrl);
      expect(Math.min(photo.width,photo.height)).toBeGreaterThanOrEqual(120);
      const bytes=fs.readFileSync(new URL(`../public${perfume.imageUrl}`,import.meta.url));
      expect(bytes.subarray(0,4).toString()).toBe('RIFF');
      expect(bytes.subarray(8,12).toString()).toBe('WEBP');
      expect(createHash('sha256').update(bytes).digest('hex')).toBe(photo.sha256);
    }
  });
  it('농도별로 보완한 향 정보와 출처를 유지한다', () => {
    for(const id of ['diptyque-eau-rose','tom-ford-white-suede','jo-malone-bronze-wood-leather-cologne-intense','diptyque-philosykos-eau-de-toilette','diptyque-philosykos-eau-de-parfum','le-labo-ambrette-9-eau-de-parfum','le-labo-baie-19-eau-de-parfum','le-labo-labdanum-18-eau-de-parfum','maison-margiela-replica-ideal-one']){
      const perfume=catalog.find(item=>item.id===id);
      expect(perfume.notesSourceUrl,id).toMatch(/^https:\/\//);
      expect(perfume.verifiedAt).toBe('2026-12-07');
    }
  });
});
