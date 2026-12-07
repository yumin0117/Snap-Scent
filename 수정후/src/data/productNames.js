const names = {
  'maison-margiela-untitled': 'Untitled',
  'maison-margiela-untitled-l-eau': 'Untitled L’Eau',
};

export const productDisplayName = perfume => names[perfume.id] || perfume.name;
