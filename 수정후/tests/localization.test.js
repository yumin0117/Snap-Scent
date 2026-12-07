// @vitest-environment node
import { describe, expect, it } from 'vitest';
import catalog from '../src/data/perfumeCatalog.json';
import seasonal from '../src/data/perfumes.json';
import translations from '../src/data/noteTranslations.ko.json';
import { koreanNotes, localizePerfume, normalizeNote, readableNotes } from '../src/data/localizePerfume.js';

describe('주요 향·소개 한국어 표시', () => {
  it('실제 제품명 untitled를 한국어로 표시하고 공식 이름은 보존한다',()=>{
    const perfume=catalog.find(item=>item.id==='maison-margiela-untitled');
    expect(localizePerfume(perfume)).toMatchObject({name:'언타이틀드',officialName:'(untitled)'});
    expect(localizePerfume(catalog.find(item=>item.id==='maison-margiela-untitled-l-eau')).name).toBe('언타이틀드 로');
    expect(perfume.name).toBe('(untitled)');
  });
  it('전체 도감과 계절별 원문의 모든 향을 빠짐없이 한국어로 옮긴다', () => {
    for (const perfume of [...catalog,...seasonal]) {
      for (const note of (perfume.notes || '').split(/,\s*/).filter(Boolean)) expect(translations[normalizeNote(note)],note).toMatch(/[가-힣]/u);
      const displayed = localizePerfume(perfume);
      expect(displayed.notes + displayed.description + displayed.label).not.toMatch(/[a-z]/iu);
      expect(displayed.notes).not.toContain('확인 중');
      expect(displayed.noteDetails.length).toBeGreaterThan(0);
      for(const note of displayed.noteDetails){
        expect(note.description.length,note.name).toBeGreaterThan(10);
        expect(note.description).not.toMatch(/[a-z]/iu);
      }
    }
  });
  it('공식 원문을 바꾸지 않고 한국어 안내를 공통으로 제공한다', () => {
    const perfume = catalog.find(p=>p.id==='jo-malone-peony');
    const original = structuredClone(perfume);
    expect(localizePerfume(perfume).notes).toContain('붉은 사과');
    expect(localizePerfume(perfume).description).toContain('작약');
    expect(perfume).toEqual(original);
    expect(koreanNotes('장미, white musk')).toBe('장미, 화이트 머스크');
    expect(localizePerfume({id:'unknown',family:[],notes:'',description:'Official fragrance.'}).description).toContain('주요 향은 브랜드의 제품 안내에서 확인');
  });
  it('도감의 향 정보가 비었을 때 기존 사이트에 있는 향만 보완한다', () => {
    const rose = catalog.find(p=>p.id==='diptyque-eau-rose');
    const displayed = localizePerfume({...rose,notes:''});
    expect(displayed.noteDetails).toEqual(readableNotes(seasonal.find(p=>p.id===rose.id).notes));
    expect(displayed.usesLegacyNotes).toBe(true);
    expect(localizePerfume({id:'unknown',notes:'',family:[]}).notes).toBe('');
  });
  it('초보자에게 쁘띠그레인과 베티버가 어떤 느낌인지 풀어서 알려준다', () => {
    const petitgrain=readableNotes('Petitgrain')[0];
    expect(petitgrain.description).toContain('오렌지나무');
    expect(petitgrain.description).toContain('싱그러운');
    expect(readableNotes('Vetiver')[0].description).toContain('풀뿌리');
  });
});
