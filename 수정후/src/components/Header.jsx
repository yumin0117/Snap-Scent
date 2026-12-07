import { useState } from 'react';

export default function Header({ page, favoriteCount = 0 }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const links = [['home', '홈'], ['guide', '향수 가이드'], ['season', '계절별 추천'], ['collection', '향수 도감'], ['recommend', 'AI 향수 추천'], ['favorites', `관심 향수 (${favoriteCount})`]];
  return <header className="site-header app-header"><div className="container header-inner">
    <a href="#home" className="logo" onClick={() => setMenuOpen(false)}>Snap &amp; <span>Scent</span></a>
    <button type="button" className="mobile-toggle" aria-label="메뉴" aria-expanded={menuOpen} aria-controls="main-navigation" onClick={() => setMenuOpen(!menuOpen)}>☰</button>
    <nav id="main-navigation" className={menuOpen ? 'nav-open' : ''} aria-label="주 메뉴"><ul className="nav-list">
      {links.map(([id, name]) => <li key={id}><a href={`#${id}`} aria-current={page === id ? 'page' : undefined} onClick={() => setMenuOpen(false)}>{name}</a></li>)}
    </ul></nav>
  </div></header>;
}
