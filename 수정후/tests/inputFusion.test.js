// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { rankCandidates, validateFusionAnalysis } from '../server/inputFusion.js';

describe('사진·글·향 종류를 함께 반영', () => {
  it('한 요소만 맞는 후보보다 여러 요소를 섞은 후보가 먼저 나온다', () => {
    const products = [
      {id:'text-only',family:['woody'],notes:'wood'},
      {id:'photo-only',family:['fruity'],notes:'peach'},
      {id:'type-only',family:['floral'],notes:'rose'},
      {id:'blended',family:['fruity','woody','floral'],notes:'fruit, wood, flower'},
    ];
    expect(rankCandidates(products, {photo:['fruity'],text:['woody'],family:['floral']},1)[0].id).toBe('blended');
    expect(rankCandidates(products, {photo:['woody'],text:['fruity'],family:['floral']},1)[0].id).toBe('blended');
  });
  it('입력이 여러 향 계열로 해석되어도 다른 입력보다 가중치가 커지지 않는다', () => {
    const products = [
      {id:'one-photo-match',family:['fruity'],notes:'pear'},
      {id:'one-text-match',family:['woody'],notes:'cedar'},
    ];
    const ranked = rankCandidates(products, {photo:['fruity','floral','musk'],text:['woody'],family:[]});
    expect(ranked[0].id).toBe('one-text-match');
  });
  it('없는 입력에서 추론한 신호는 쓰지 않고 선택한 향 종류를 바꾸지 않는다', () => {
    const raw = { analysis:{summary:'서늘한 나무 향',keywords:['나무'],selectionNote:'부드러운 우디 방향'},signals:{photo:['fruity'],text:['woody'],family:['fruity']} };
    const parsed = validateFusionAnalysis(raw,{moodText:'나무 향',family:'floral'});
    expect(parsed.signals).toEqual({photo:[],text:['woody'],family:['floral']});
  });
});
