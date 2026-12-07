import { lazy, Suspense, useEffect, useState } from 'react';
import Header from './components/Header.jsx';
import Modal from './components/Modal.jsx';
import PerfumeDetail from './components/PerfumeDetail.jsx';
import Comparison from './components/Comparison.jsx';
import HomePage from './pages/HomePage.jsx';
import GuidePage from './pages/GuidePage.jsx';
import SeasonPage from './pages/SeasonPage.jsx';
import RecommendPage from './pages/RecommendPage.jsx';
import useFavorites from './hooks/useFavorites.js';
import { productDisplayName } from './data/productNames.js';
const CollectionPage = lazy(() => import('./pages/CollectionPage.jsx'));
const FavoritesPage = lazy(() => import('./pages/FavoritesPage.jsx'));

const MAX_COMPARE = 6;

function readPage() {
  const hash = window.location.hash.replace('#', '');
  return ['home', 'guide', 'season', 'collection', 'recommend', 'favorites'].includes(hash) ? hash : 'home';
}

export default function App() {
  const [page, setPage] = useState(readPage);
  const [modal, setModal] = useState(null);
  const [compared, setCompared] = useState([]);
  const [notice, setNotice] = useState('');
  const { favoriteIds, toggleFavorite, storageError } = useFavorites();
  useEffect(() => {
    function navigate() { setPage(readPage()); setModal(null); window.scrollTo({ top: 0, behavior: 'instant' }); }
    window.addEventListener('hashchange', navigate);
    return () => window.removeEventListener('hashchange', navigate);
  }, []);
  function toggleCompare(perfume) {
    setNotice('');
    if (compared.some((p) => p.id === perfume.id)) setCompared(compared.filter((p) => p.id !== perfume.id));
    else if (compared.length === MAX_COMPARE) setNotice(`한 번에 최대 ${MAX_COMPARE}개까지 비교할 수 있어요. 먼저 선택한 향수를 하나 해제해 주세요.`);
    else setCompared([...compared, perfume]);
  }
  const cardProps = { onDetail: (perfume) => setModal({ type: 'perfume', perfume }), onCompare: toggleCompare, comparedIds: compared.map((p) => p.id), onFavorite: toggleFavorite, favoriteIds };
  return <>
    <a className="skip-link" href="#main-content" onClick={(event) => { event.preventDefault(); document.getElementById('main-content').focus(); }}>본문으로 이동</a>
    <Header page={page} favoriteCount={favoriteIds.length} />
    <div id="main-content" tabIndex={-1}>
      {page === 'home' && <HomePage paused={Boolean(modal)} onCampaign={(campaign) => setModal({ type: 'campaign', campaign })} />}
      {page === 'guide' && <GuidePage />}
      {page === 'season' && <SeasonPage {...cardProps} />}
      {page === 'collection' && <Suspense fallback={<main className="page-shell"><p>향수 도감을 불러오고 있어요…</p></main>}><CollectionPage {...cardProps} /></Suspense>}
      {page === 'recommend' && <RecommendPage {...cardProps} />}
      {page === 'favorites' && <Suspense fallback={<main className="page-shell"><p>관심 향수를 불러오고 있어요…</p></main>}><FavoritesPage {...cardProps} /></Suspense>}
    </div>
    <footer className="app-footer"><a href="#home" className="logo">Snap &amp; <span>Scent</span></a><p>당신의 순간을 향기로 발견하는 여정</p><span>Find your own scent</span></footer>
    {notice && <p className="global-notice" role="status">{notice}<button type="button" aria-label="안내 닫기" onClick={() => setNotice('')}>×</button></p>}
    {storageError && <p className="global-notice" role="status">이 브라우저에서는 관심 목록을 저장할 수 없어요. 현재 화면에서만 유지됩니다.</p>}
    {compared.length > 0 && <aside className="compare-bar" aria-label="선택한 향수 비교"><div><strong>비교할 향수 {compared.length} / {MAX_COMPARE}</strong><p>{compared.map(productDisplayName).join(', ')}</p></div><div className="compare-bar-actions"><button type="button" className="button button-quiet" onClick={() => { setCompared([]); setNotice(''); }}>선택 비우기</button><button type="button" className="button button-gold" disabled={compared.length < 2} onClick={() => setModal({ type: 'compare' })}>{compared.length < 2 ? '하나 더 선택해 주세요' : '선택한 향수 비교하기'}</button></div></aside>}
    {modal && <Modal title={modal.type === 'perfume' ? '향수 자세히 보기' : modal.type === 'compare' ? '나의 향수 후보 비교' : modal.campaign.title} onClose={() => setModal(null)} wide={modal.type === 'compare'}>
      {modal.type === 'perfume' && <PerfumeDetail perfume={modal.perfume} onFavorite={toggleFavorite} favorited={favoriteIds.includes(modal.perfume.id)} />}
      {modal.type === 'compare' && <Comparison perfumes={compared} />}
      {modal.type === 'campaign' && <div className="campaign-detail"><p>{modal.campaign.description}</p><a href="#recommend" className="button button-gold" onClick={() => setModal(null)}>나에게 맞는 향 추천받기</a></div>}
    </Modal>}
  </>;
}
