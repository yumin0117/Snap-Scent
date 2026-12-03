// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { parsePreviousIds, selectCandidates } from '../server/candidatePool.js';

describe('재추천 후보 관리', () => {
  it('후보가 남아 있으면 이전 추천 제품이 다시 포함되지 않는다', () => {
    const all = [{ id: 'first' }, { id: 'second' }, { id: 'third' }];
    expect(selectCandidates(all, ['first', 'second']).candidates).toEqual([{ id: 'third' }]);
    expect(all).toHaveLength(3);
  });
  it('모든 후보를 살펴본 경우에만 그 사실을 알리고 기존 후보를 다시 포함한다', () => {
    const all = [{ id: 'first' }];
    const result = selectCandidates(all, ['first']);
    expect(result.candidates).toEqual(all);
    expect(result.noveltyNote).toContain('모두');
  });
  it('같은 향수의 EDP·다른 농도 제품도 재추천에서 함께 제외한다', () => {
    const all = [{id:'ghost-edp',brand:'Byredo',name:'Mojave Ghost Eau de Parfum'}, {id:'ghost-absolu',brand:'Byredo',name:'Mojave Ghost Absolu de Parfum'}, {id:'blanche',brand:'Byredo',name:'Blanche'}];
    expect(selectCandidates(all,['ghost-edp']).candidates.map(p=>p.id)).toEqual(['blanche']);
  });
  it('기록은 중복을 제거하고 크기와 타입을 검사한다', () => {
    expect(parsePreviousIds('["a", "a"]')).toEqual(['a']);
    expect(() => parsePreviousIds(JSON.stringify(Array(121).fill('a')))).toThrow();
    expect(() => parsePreviousIds('{}')).toThrow();
  });
});
