import { localizePerfume } from '../data/localizePerfume.js';
import FavoriteButton from './FavoriteButton.jsx';
import ProductImage from './ProductImage.jsx';
import ScentNotes from './ScentNotes.jsx';

export default function PerfumeDetail({ perfume: original, onFavorite, favorited }) {
  const perfume = localizePerfume(original);
  return <div className="perfume-detail">
    <p className="eyebrow">{perfume.brand}</p><div className="detail-title"><h3>{perfume.name}</h3>{onFavorite && <FavoriteButton perfume={original} onFavorite={onFavorite} favorited={favorited} />}</div>
    {perfume.officialName && <p className="official-product-name">공식 제품명: {perfume.officialName}</p>}
    <ProductImage perfume={perfume} className="detail-photo" eager />
    <section className="detail-notes" aria-labelledby="detail-notes-title"><h4 id="detail-notes-title">주요 향</h4>
      <ScentNotes notes={perfume.noteDetails} />
      {perfume.usesLegacyNotes && <p className="fine-print">기존 사이트에 정리된 향 정보입니다.</p>}
      {perfume.notesSourceKind==='secondary' && <p className="fine-print">향 정보 참고: <a href={perfume.notesSourceUrl} target="_blank" rel="noopener noreferrer">제품 상세 자료</a></p>}
    </section>
    <section className="detail-intro" aria-labelledby="detail-intro-title"><h4 id="detail-intro-title">향수 소개</h4><p>{perfume.description}</p></section>
    {perfume.reason && <div className="reason-box"><h4>나에게 추천한 이유</h4><p>{perfume.reason}</p></div>}
    <a className="button button-gold" href={perfume.detailUrl} target="_blank" rel="noopener noreferrer">브랜드 사이트에서 보기</a>
    <p className="fine-print">{perfume.sourceUrl ? '브랜드의 공개 제품 자료를 정리한 정보입니다.' : '기존 사이트에 정리된 향수 정보를 사용합니다.'} 실제 향은 피부와 환경에 따라 다를 수 있어요.</p>
  </div>;
}
