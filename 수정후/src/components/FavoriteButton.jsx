import { productDisplayName } from '../data/productNames.js';

export default function FavoriteButton({ perfume, onFavorite, favorited = false }) {
  const action = favorited ? '관심 향수에서 빼기' : '관심 향수에 담기';
  return <button type="button" className={`favorite-toggle ${favorited ? 'selected' : ''}`} aria-label={`${productDisplayName(perfume)} ${action}`} aria-pressed={favorited} title={action} onClick={() => onFavorite(perfume)}>
    <svg viewBox="0 0 24 24" width="23" height="23" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z" /></svg>
  </button>;
}
