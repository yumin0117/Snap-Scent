import { useState } from 'react';

export function productImageUrl(value = '') {
  return value.startsWith('/') ? `${import.meta.env.BASE_URL}${value.slice(1)}` : value;
}

export default function ProductImage({ perfume, className = '', eager = false }) {
  const [backup, setBackup] = useState(false);
  const source = backup && perfume.originalImageUrl ? perfume.originalImageUrl : perfume.imageUrl;
  return <img className={className} src={productImageUrl(source)} alt={`${perfume.brand} ${perfume.name} 향수`} loading={eager ? 'eager' : 'lazy'} decoding="async" onError={() => { if (!backup && perfume.originalImageUrl) setBackup(true); }} />;
}
