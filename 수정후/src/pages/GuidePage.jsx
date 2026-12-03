import { useState } from 'react';

const notes = [
  { id: 'top', title: 'Top Note · 탑 노트', time: '뿌린 직후에 만나는 첫인상', text: '가볍게 퍼지는 시트러스나 허브 향처럼 처음 느껴지는 향입니다. 시간이 지나면서 중심 향으로 이어져요.' },
  { id: 'middle', title: 'Middle / Heart Note · 미들 노트', time: '향수의 중심이 되는 향', text: '탑 노트가 잦아든 뒤 드러나는 플로럴이나 과일 향 등으로, 향수 전체의 성격을 느끼게 합니다.' },
  { id: 'base', title: 'Base Note · 베이스 노트', time: '오래 머무르는 잔향', text: '우디, 머스크, 앰버 같은 향이 은은하게 남습니다. 피부와 환경에 따라 느껴지는 모습은 달라질 수 있어요.' },
];
const concentrations = [
  { id: 'parfum', label: 'Parfum', title: '퍼퓸', width: '100%', text: '향료 비율이 비교적 높은 형태입니다. 소량으로도 깊은 향을 느낄 수 있어요.' },
  { id: 'edp', label: 'EDP', title: '오 드 퍼퓸', width: '75%', text: '풍부한 향과 잔향을 즐기기 좋은 형태입니다. 같은 이름이라도 농도별 구성이 달라질 수 있어요.' },
  { id: 'edt', label: 'EDT', title: '오 드 뚜왈렛', width: '45%', text: '가볍고 산뜻한 느낌으로 즐기기 좋은 형태입니다. 사용량과 지속감은 제품마다 달라요.' },
  { id: 'edc', label: 'EDC', title: '오 드 코롱', width: '25%', text: '부담 없이 산뜻한 향을 더하고 싶을 때 찾아볼 수 있습니다. 구체적인 지속력은 제품 설명을 확인해 주세요.' },
];

export default function GuidePage() {
  const [openNote, setOpenNote] = useState(null);
  const [activeTab, setActiveTab] = useState('parfum');
  const current = concentrations.find((c) => c.id === activeTab);
  return <main className="page-shell guide-page"><div className="page-heading"><p className="eyebrow">A BEGINNER'S GUIDE</p><h1>당신의 첫 향수를 위한 <em>가이드</em></h1><p>낯선 향의 언어를 조금 더 편하게 알아보세요.</p></div>
    <section className="guide-section"><h2>시간의 흐름, <em>향수 노트</em></h2><p className="section-intro">궁금한 제목을 누르면 설명을 펼쳐볼 수 있어요.</p><div className="accordion-list">{notes.map((note) => <article key={note.id} className="accordion-item"><button type="button" className="accordion-trigger" aria-expanded={openNote === note.id} aria-controls={`note-${note.id}`} onClick={() => setOpenNote(openNote === note.id ? null : note.id)}><span>{note.title}</span><span aria-hidden="true">{openNote === note.id ? '−' : '+'}</span></button><div className={`accordion-panel ${openNote === note.id ? 'expanded' : ''}`} id={`note-${note.id}`} hidden={openNote !== note.id}><strong>{note.time}</strong><p>{note.text}</p></div></article>)}</div></section>
    <section className="guide-section"><h2>농도에 따른 <em>향수 종류</em></h2><p className="section-intro">막대는 농도 간의 상대적인 차이를 설명하는 예시입니다.</p><div className="concentration-box"><div className="tabs" aria-label="향수 농도">{concentrations.map((c) => <button type="button" key={c.id} className={activeTab === c.id ? 'active' : ''} aria-pressed={activeTab === c.id} onClick={() => setActiveTab(c.id)}>{c.label}</button>)}</div><div className="concentration-content" aria-live="polite"><h3>{current.label} <em>{current.title}</em></h3><div className="concentration-meter" aria-hidden="true"><span style={{ width: current.width }} /></div><p>{current.text}</p></div></div></section>
    <a className="button button-gold" href="#recommend">이제 내 취향으로 향수 찾기</a>
  </main>;
}
