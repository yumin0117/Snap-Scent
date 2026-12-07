import { localizePerfume } from '../data/localizePerfume.js';
import FavoriteButton from './FavoriteButton.jsx';

export default function PerfumeDetail({ perfume: original, onFavorite, favorited }) {
  const perfume = localizePerfume(original);
  return <div className="perfume-detail">
    <p className="eyebrow">{perfume.brand}</p><div className="detail-title"><h3>{perfume.name}</h3>{onFavorite && <FavoriteButton perfume={original} onFavorite={onFavorite} favorited={favorited} />}</div>
    <section className="detail-notes" aria-labelledby="detail-notes-title"><h4 id="detail-notes-title">주요 향</h4>
      {perfume.notes ? <ul className="detail-note-list">{[...new Set(perfume.notes.split(/,\s*/))].map(note => <li key={note}>{note}</li>)}</ul> : <p>아직 확인된 주요 향 정보가 없어요. 아래 브랜드 사이트에서 확인해 주세요.</p>}
      {perfume.usesLegacyNotes && <p className="fine-print">기존 사이트에 정리된 향 정보입니다.</p>}
    </section>
    <section className="detail-intro" aria-labelledby="detail-intro-title"><h4 id="detail-intro-title">향수 소개</h4><p>{perfume.description}</p></section>
    {perfume.reason && <div className="reason-box"><h4>나에게 추천한 이유</h4><p>{perfume.reason}</p></div>}
    <a className="button button-gold" href={perfume.detailUrl} target="_blank" rel="noopener noreferrer">브랜드 사이트에서 보기</a>
    <p className="fine-print">{perfume.sourceUrl ? '브랜드의 공개 제품 자료를 정리한 정보입니다.' : '기존 사이트에 정리된 향수 정보를 사용합니다.'} 실제 향은 피부와 환경에 따라 다를 수 있어요.</p>
  </div>;
}
