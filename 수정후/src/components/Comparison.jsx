import { localizePerfume } from '../data/localizePerfume.js';

export default function Comparison({ perfumes: original }) {
  const perfumes = original.map(localizePerfume);
  return <div className="comparison-scroll"><table className="comparison-table"><caption>선택한 향수의 정보를 같은 항목으로 비교 · 가로로 스크롤하면 모든 향수를 볼 수 있어요.</caption>
    <thead><tr><th scope="col">비교 항목</th>{perfumes.map((p) => <th key={p.id} scope="col">{p.brand}<br /><strong>{p.name}</strong></th>)}</tr></thead>
    <tbody>{[
      ['향의 분위기', (p) => p.label], ['주요 향', (p) => p.notes || '공식 제품 페이지에서 확인해 주세요.'], ['소개', (p) => p.description], ['추천 이유', (p) => p.reason || '향수 목록에서 직접 선택한 제품입니다.'],
    ].map(([label, getValue]) => <tr key={label}><th scope="row">{label}</th>{perfumes.map((p) => <td key={p.id}>{getValue(p)}</td>)}</tr>)}
    <tr><th scope="row">더 알아보기</th>{perfumes.map((p) => <td key={p.id}><a href={p.detailUrl} target="_blank" rel="noopener noreferrer">브랜드 사이트</a></td>)}</tr></tbody>
  </table></div>;
}
