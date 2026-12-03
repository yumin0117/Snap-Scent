import { useEffect, useState } from 'react';
import campaigns from '../data/campaigns.json';

export default function HomePage({ onCampaign, paused }) {
  const [slide, setSlide] = useState(0);
  // 7장 useEffect: 모달이 열리면 자동 재생을 멈추고, 종료 시 타이머를 정리합니다.
  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => setSlide((prev) => (prev + 1) % campaigns.length), 4000);
    return () => clearInterval(timer);
  }, [paused, slide]);
  function show(index) { setSlide((index + campaigns.length) % campaigns.length); }
  const current = campaigns[slide];
  const features = [
    { title: '사진에서 취향 찾기', desc: '오늘의 옷차림이나 좋아하는 풍경의 분위기를 향으로 연결해 보세요.', image: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&q=75' },
    { title: '내 말로 표현하는 향', desc: '포근한 우디향, 너무 달지 않게. 원하는 느낌을 편하게 적어 주세요.', image: 'https://images.unsplash.com/photo-1616949755610-8c9bbc08f138?w=800&q=80' },
    { title: '한곳에서 여러 향 비교', desc: '제품을 하나씩 검색하는 대신, 여러 향수와 추천 이유를 나란히 확인하세요.', image: 'https://images.unsplash.com/photo-1594035910387-fea47794261f?w=800&q=80' },
  ];
  return <main>
    <section className="hero" id="concept"><div className="hero-bg" /><div className="hero-overlay" /><div className="hero-overlay-grain" />
      <div className="hero-content"><p className="hero-eyebrow">VISUAL MOOD TO FRAGRANCE</p><h1 className="hero-title">당신의 <em>온도와 감성</em>을<br />향기로 발견하다</h1><p className="hero-sub">좋아하는 장면과 원하는 느낌, 그 안에 담긴 나의 취향.</p>
        <div className="hero-actions"><a href="#recommend" className="button button-gold">나에게 맞는 향 찾기</a><a href="#season" className="button button-outline">계절의 향 둘러보기</a></div>
      </div><div className="hero-scroll-hint"><div className="scroll-line" /><span className="scroll-text">SCROLL</span></div>
    </section>
    <div className="concept-strip"><div className="concept-strip-inner"><span>PHOTO & TEXT</span><span>GEMINI MOOD ANALYSIS</span><span>FIND YOUR SCENT</span></div></div>
    <section className="campaign-slider-section" aria-label="향수 무드 슬라이더"><div className="slider-container">
      <button type="button" className="campaign-slide" onClick={() => onCampaign(current)} aria-label={`${current.title} 자세히 보기`}><img src={current.image} alt={current.alt} /><span className="slide-text"><strong>{current.title}</strong><span>무드 살펴보기</span></span></button>
      <button className="slider-btn prev-btn" type="button" aria-label="이전 배너" onClick={() => show(slide - 1)}>‹</button><button className="slider-btn next-btn" type="button" aria-label="다음 배너" onClick={() => show(slide + 1)}>›</button>
      <div className="slider-dots">{campaigns.map((c, i) => <button type="button" key={c.title} className={`dot ${i === slide ? 'active' : ''}`} onClick={() => show(i)} aria-label={`${i + 1}번째 배너`} aria-pressed={i === slide} />)}</div>
    </div></section>
    <section className="paradigm" id="paradigm"><div className="container"><div className="paradigm-header"><span className="section-label">A NEW WAY TO CHOOSE</span><div className="gold-line" /><h2 className="paradigm-title">향기 선택의<br /><em>새로운 시작</em></h2></div>
      <div className="paradigm-image-row"><img src="https://images.unsplash.com/photo-1547887537-6158d64c35b3?w=1400&q=80" alt="따뜻한 빛을 머금은 향수" loading="lazy" /></div>
      <div className="paradigm-grid"><div className="paradigm-card paradigm-card--old"><span className="paradigm-tag">익숙했던 탐색</span><h3 className="paradigm-card-title">제품을 하나씩 검색하고 비교하기</h3><p className="paradigm-card-body">낯선 향 이름과 긴 설명 사이에서 나에게 맞는 향을 찾는 일은 어려울 수 있습니다.</p></div><div className="paradigm-divider" /><div className="paradigm-card paradigm-card--new"><span className="paradigm-tag">Snap & Scent의 제안</span><h3 className="paradigm-card-title">내 분위기에서 시작하는 추천</h3><p className="paradigm-card-body">사진이나 문장을 Gemini가 분석하고, 여러 향수와 어울리는 이유를 함께 보여줍니다.</p></div></div>
    </div></section>
    <section className="features" id="features"><div className="container"><div className="features-header"><span className="section-label">FIND YOUR OWN SCENT</span><h2 className="features-title">당신의 감성을<br /><em>향기로 만나는</em> 방법</h2></div><div className="features-grid">{features.map((f) => <article className="feature-card" key={f.title}><div className="feature-card-image"><img src={f.image} alt={f.title} loading="lazy" /></div><div className="feature-card-body"><h3 className="feature-card-name">{f.title}</h3><p className="feature-card-desc">{f.desc}</p><a className="text-button" href="#recommend">향수 추천 시작하기</a></div></article>)}</div></div></section>
    <section className="home-closing"><p className="eyebrow">A LITTLE MORE LIKE YOU</p><h2>어떤 향이 <em>당신다울까요?</em></h2><p>한 장의 사진, 한 줄의 취향으로 찾아보세요.</p><a className="button button-gold" href="#recommend">나의 향 찾기</a></section>
  </main>;
}
