import { useState } from 'react';
import perfumes from '../data/perfumeCatalog.json';
import { fragranceFamilies } from '../data/fragranceFamilies.js';
import PerfumeCard from '../components/PerfumeCard.jsx';
import { localizePerfume } from '../data/localizePerfume.js';

const brands = [...new Set(perfumes.map(p => p.brand))].sort();
const aliases = { Diptyque: '딥티크', Byredo: '바이레도', 'Jo Malone': '조말론 조 말론', 'Jo Malone London': '조말론 조 말론', 'Tom Ford': '톰포드 톰 포드', 'Le Labo': '르라보 르 라보', Aesop: '이솝', 'Acqua di Parma': '아쿠아 디 파르마 아쿠아디파르마', 'Maison Margiela': '메종 마르지엘라 레플리카', "Penhaligon's": '펜할리곤스', 'BDK Parfums': '비디케이 비디케이퍼퓸', Clinique: '크리니크' };
const PAGE_SIZE = 12;
const noteAliases = [['복숭아','peach'],['장미','rose'],['로즈','rose'],['바닐라','vanilla'],['나무','wood'],['우디','wood'],['머스크','musk'],['리치','litchi lychee'],['사과','apple'],['배향','pear'],['무화과','fig'],['체리','cherry'],['라벤더','lavender'],['가죽','leather suede'],['비누','soap clean aldehyde'],['커피','coffee'],['초콜릿','chocolate cocoa'],['바다','sea marine ocean'],['레몬','lemon'],['유자','yuzu'],['작약','peony']];

export default function CollectionPage({ onDetail, onCompare, comparedIds, onFavorite, favoriteIds = [] }) {
  const [query, setQuery] = useState('');
  const [brand, setBrand] = useState('');
  const [family, setFamily] = useState('');
  const [page, setPage] = useState(1);
  const search = query.trim().toLowerCase();
  const terms = [search, ...noteAliases.filter(([ko]) => search.includes(ko)).flatMap(([, en]) => en.split(' '))];
  const filtered = perfumes.filter(p => {
    const localized=localizePerfume(p);
    const text = [p.name, localized.name, p.brand, aliases[p.brand], p.notes, localized.easyNotes, ...p.tags].join(' ').toLowerCase();
    return (!brand || p.brand === brand) && (!family || p.family.includes(family)) && (!search || terms.some(term => text.includes(term)));
  });
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  function changeFilter(setter, value) { setter(value); setPage(1); }
  function clear() { setQuery(''); setBrand(''); setFamily(''); setPage(1); }

  return <main className="page-shell collection-page">
    <div className="page-heading"><p className="eyebrow">EXPLORE THE SCENT LIBRARY</p><h1>취향을 넓히는 <em>향수 도감</em></h1><p>브랜드와 주요 향을 살펴보고, 마음에 드는 향수를 비교해 보세요.</p></div>
    <div className="collection-filters">
      <div><label htmlFor="perfume-search">향수·브랜드·주요 향 검색</label><input id="perfume-search" type="search" value={query} onChange={e => changeFilter(setQuery, e.target.value)} placeholder="예: 복숭아, 로즈, Diptyque" /></div>
      <div><label htmlFor="brand-filter">브랜드</label><select id="brand-filter" value={brand} onChange={e => changeFilter(setBrand, e.target.value)}><option value="">모든 브랜드</option>{brands.map(b => <option key={b} value={b}>{b}</option>)}</select></div>
      <div><label htmlFor="collection-family">향 종류</label><select id="collection-family" value={family} onChange={e => changeFilter(setFamily, e.target.value)}><option value="">모든 향 종류</option>{fragranceFamilies.filter(([id]) => id).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></div>
    </div>
    <div className="collection-count"><p role="status">검색 결과 {filtered.length}개 · {page} / {pageCount} 페이지</p><button className="text-button" type="button" onClick={clear}>검색 조건 초기화</button></div>
    {visible.length ? <div className="perfume-grid collection-grid">{visible.map(p => <PerfumeCard key={p.id} perfume={p} onDetail={onDetail} onCompare={onCompare} compared={comparedIds.includes(p.id)} onFavorite={onFavorite} favorited={favoriteIds.includes(p.id)} />)}</div> : <div className="empty-recommendations"><h2>검색 조건에 맞는 향수가 없어요</h2><button className="button button-outline" type="button" onClick={clear}>모든 향수 보기</button></div>}
    <nav className="collection-pagination" aria-label="향수 목록 페이지"><button className="button button-outline" type="button" disabled={page === 1} onClick={() => setPage(p => p - 1)}>이전 페이지</button><span>{page} / {pageCount}</span><button className="button button-outline" type="button" disabled={page >= pageCount} onClick={() => setPage(p => p + 1)}>다음 페이지</button></nav>
    <p className="fine-print">브랜드의 공개 제품 자료를 정리했습니다. 제품 구성과 판매 여부는 달라질 수 있으니 상세보기에서 공식 페이지를 확인해 주세요.</p>
  </main>;
}
