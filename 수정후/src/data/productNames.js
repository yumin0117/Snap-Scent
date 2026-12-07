const names = {
  'maison-margiela-untitled': '언타이틀드',
  'maison-margiela-untitled-l-eau': '언타이틀드 로',
};

export const productDisplayName = perfume => names[perfume.id] || perfume.name;
