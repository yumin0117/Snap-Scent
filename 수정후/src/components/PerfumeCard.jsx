import { useState } from 'react';
import { localizePerfume } from '../data/localizePerfume.js';
import FavoriteButton from './FavoriteButton.jsx';

// 5장 Props: 계절별 추천·향수 도감·분석 결과에서 같은 카드를 재사용합니다.
export default function PerfumeCard({ perfume: original, onDetail, onCompare, compared, onFavorite, favorited }) {
  const perfume = localizePerfume(original);
  const [imageFailed, setImageFailed] = useState(false);
  return <article className="perfume-card">
    <div className="perfume-img">
      {imageFailed || !perfume.imageUrl ? <div className="image-fallback"><span>{perfume.brand}</span><strong>{perfume.name}</strong></div> :
        <img src={perfume.imageUrl} alt={`${perfume.brand} ${perfume.name} 향수`} loading="lazy" onError={() => setImageFailed(true)} />}
      <span className="image-label">{perfume.label}</span>
      {onFavorite && <FavoriteButton perfume={original} onFavorite={onFavorite} favorited={favorited} />}
    </div>
    <div className="perfume-info">
      <p className="perfume-brand">{perfume.brand}</p>
      <h3>{perfume.name}</h3>
      <p className="perfume-note"><strong>주요 향</strong> {perfume.notes || '공식 제품 페이지에서 확인해 주세요.'}</p>
      <p className="perfume-desc">{perfume.reason || perfume.description}</p>
      <div className="card-actions">
        <button type="button" className="text-button" onClick={() => onDetail(original)}>상세보기</button>
        <button type="button" className={`compare-toggle ${compared ? 'selected' : ''}`} aria-pressed={compared} onClick={() => onCompare(original)}>{compared ? '비교 선택됨' : '비교에 담기'}</button>
      </div>
    </div>
  </article>;
}
