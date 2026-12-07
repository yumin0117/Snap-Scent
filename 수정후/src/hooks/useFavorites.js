import { useEffect, useState } from 'react';

export const FAVORITES_KEY = 'snap-scent:favorites:v1';
function parseFavorites(raw) {
  try {
    const value = JSON.parse(raw || '[]');
    return Array.isArray(value) ? [...new Set(value.filter(id => typeof id === 'string' && /^[a-z0-9-]{1,160}$/iu.test(id)))].slice(0,1000) : [];
  } catch { return []; }
}

export default function useFavorites() {
  const [favoriteIds, setFavoriteIds] = useState(() => {
    try { return parseFavorites(localStorage.getItem(FAVORITES_KEY)); } catch { return []; }
  });
  const [storageError, setStorageError] = useState(false);
  useEffect(() => {
    try { localStorage.setItem(FAVORITES_KEY, JSON.stringify(favoriteIds)); setStorageError(false); }
    catch { setStorageError(true); }
  }, [favoriteIds]);
  useEffect(() => {
    function synchronize(event) {
      if (event.key === FAVORITES_KEY || event.key === null) setFavoriteIds(parseFavorites(event.newValue));
    }
    window.addEventListener('storage', synchronize);
    return () => window.removeEventListener('storage', synchronize);
  }, []);
  function toggleFavorite(perfume) {
    setFavoriteIds(current => current.includes(perfume.id) ? current.filter(id => id !== perfume.id) : [perfume.id, ...current]);
  }
  return { favoriteIds, toggleFavorite, storageError };
}
