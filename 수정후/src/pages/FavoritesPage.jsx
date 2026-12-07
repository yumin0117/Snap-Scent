import perfumes from '../data/perfumeCatalog.json';
import PerfumeCard from '../components/PerfumeCard.jsx';

const byId = new Map(perfumes.map(perfume => [perfume.id, perfume]));

export default function FavoritesPage({ favoriteIds, ...cardProps }) {
  const favorites = favoriteIds.map(id => byId.get(id)).filter(Boolean);
  return <main className="page-shell favorites-page">
    <div className="page-heading"><p className="eyebrow">마음에 담아 둔 향</p><h1>나의 <em>관심 향수</em></h1><p>하트를 눌러 담은 향수를 한곳에서 살펴보세요.<br />관심 목록은 지금 사용하는 브라우저에 저장돼요.</p></div>
    <div className="favorites-count"><p role="status">관심 향수 {favorites.length}개</p><a className="text-button" href="#collection">향수 더 둘러보기</a></div>
    {favorites.length ? <div className="perfume-grid collection-grid">{favorites.map(perfume => <PerfumeCard key={perfume.id} perfume={perfume} {...cardProps} favorited compared={cardProps.comparedIds.includes(perfume.id)} />)}</div> : <div className="empty-recommendations"><span className="favorites-empty-heart" aria-hidden="true">♡</span><h2>아직 담아 둔 관심 향수가 없어요</h2><p>향수 카드의 하트를 누르면 이곳에 모아 볼 수 있어요.</p><a className="button button-gold" href="#collection">향수 둘러보기</a></div>}
  </main>;
}
