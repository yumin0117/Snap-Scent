import { useState } from 'react';
import perfumes from '../data/perfumes.json';
import PerfumeCard from '../components/PerfumeCard.jsx';

const seasons = [['spring', 'Spring', '봄'], ['summer', 'Summer', '여름'], ['autumn', 'Autumn', '가을'], ['winter', 'Winter', '겨울']];

export default function SeasonPage({ onDetail, onCompare, comparedIds, onFavorite, favoriteIds = [] }) {
  const [season, setSeason] = useState('spring');
  // 10장 리스트와 키: 기존 HTML의 8개 향수를 데이터로 분리했습니다.
  const current = perfumes.filter((p) => p.season === season);
  return <main className="page-shell"><div className="page-heading"><p className="eyebrow">THE SCENT OF FOUR SEASONS</p><h1>계절의 흐름을 담은 <em>향기 큐레이션</em></h1><p>바람의 온도와 공기의 질감, 오늘을 닮은 향을 찾아보세요.</p></div>
    <div className="season-tabs tabs" aria-label="계절별 향수">{seasons.map(([id, english, korean]) => <button type="button" key={id} className={season === id ? 'active' : ''} aria-label={`${english} ${korean}`} aria-pressed={season === id} onClick={() => setSeason(id)}>{english}<span>{korean}</span></button>)}</div>
    <section aria-live="polite" aria-label={`${seasons.find((s) => s[0] === season)[2]} 향수 목록`}><div className="perfume-grid season-grid">{current.map((p) => <PerfumeCard key={p.id} perfume={p} onDetail={onDetail} onCompare={onCompare} compared={comparedIds.includes(p.id)} onFavorite={onFavorite} favorited={favoriteIds.includes(p.id)} />)}</div></section>
    <div className="inline-invitation"><p>계절보다 더 구체적인 취향이 있다면?</p><a className="button button-outline" href="#recommend">나의 분위기로 향수 찾기</a></div>
  </main>;
}
