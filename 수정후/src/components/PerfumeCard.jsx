import { useState } from 'react';

// 5장 Props: 계절별 추천과 Gemini 결과에서 같은 카드를 재사용합니다.
export default function PerfumeCard({ perfume, onDetail, onCompare, compared }) {
  const [imageFailed, setImageFailed] = useState(false);
  return <article className="perfume-card">
    <div className="perfume-img">
      {imageFailed ? <div className="image-fallback"><span>{perfume.brand}</span><strong>{perfume.name}</strong></div> :
        <img src={perfume.imageUrl} alt={`${perfume.brand} ${perfume.name} 향수`} loading="lazy" onError={() => setImageFailed(true)} />}
      <span className="image-label">{perfume.label}</span>
    </div>
    <div className="perfume-info">
      <p className="perfume-brand">{perfume.brand}</p>
      <h3>{perfume.name}</h3>
      <p className="perfume-note"><strong>주요 향</strong> {perfume.notes}</p>
      <p className="perfume-desc">{perfume.reason || perfume.description}</p>
      {perfume.reason && <span className="ai-reason-label">Gemini가 설명한 추천 이유</span>}
      <div className="card-actions">
        <button type="button" className="text-button" onClick={() => onDetail(perfume)}>상세보기</button>
        <button type="button" className={`compare-toggle ${compared ? 'selected' : ''}`} aria-pressed={compared} onClick={() => onCompare(perfume)}>{compared ? '비교 선택됨' : '비교에 담기'}</button>
      </div>
    </div>
  </article>;
}
