import { localizePerfume } from '../data/localizePerfume.js';
import FavoriteButton from './FavoriteButton.jsx';
import ProductImage from './ProductImage.jsx';
import ScentNotes from './ScentNotes.jsx';
export default function PerfumeCard({ perfume: original, onDetail, onCompare, compared, onFavorite, favorited }) {
  const perfume = localizePerfume(original);
  return <article className="perfume-card">
    <div className="perfume-img">
      <ProductImage perfume={perfume} />
      <span className="image-label">{perfume.label}</span>
      {onFavorite && <FavoriteButton perfume={original} onFavorite={onFavorite} favorited={favorited} />}
    </div>
    <div className="perfume-info">
      <p className="perfume-brand">{perfume.brand}</p>
      <h3>{perfume.name}</h3>
      <div className="perfume-note"><strong>주요 향</strong><ScentNotes notes={perfume.noteDetails} limit={3} />{perfume.noteDetails.length>3 && <button type="button" className="text-button notes-more" onClick={()=>onDetail(original)}>전체 {perfume.noteDetails.length}가지 향 보기</button>}</div>
      <p className="perfume-desc">{perfume.reason || perfume.description}</p>
      <div className="card-actions">
        <button type="button" className="text-button" onClick={() => onDetail(original)}>상세보기</button>
        <button type="button" className={`compare-toggle ${compared ? 'selected' : ''}`} aria-pressed={compared} onClick={() => onCompare(original)}>{compared ? '비교 선택됨' : '비교에 담기'}</button>
      </div>
    </div>
  </article>;
}
