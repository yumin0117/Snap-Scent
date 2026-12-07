import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import ProductImage, { productImageUrl } from '../src/components/ProductImage.jsx';

describe('제품 사진 경로',()=>{
  it('GitHub Pages의 저장소 경로를 로컬 사진 앞에 붙인다',()=>{
    vi.stubEnv('BASE_URL','/Snap-Scent/');
    expect(productImageUrl('/images/perfumes/diptyque-eau-rose.webp')).toBe('/Snap-Scent/images/perfumes/diptyque-eau-rose.webp');
    expect(productImageUrl('https://brand.example/product.jpg')).toBe('https://brand.example/product.jpg');
    vi.unstubAllEnvs();
  });
  it('사진 요청 실패 시 텍스트 대신 동일 제품의 원본 사진을 사용한다',()=>{
    render(<ProductImage perfume={{brand:'브랜드',name:'제품',imageUrl:'/images/perfumes/product.webp',originalImageUrl:'https://brand.example/product.jpg'}} />);
    const image=screen.getByRole('img',{name:'브랜드 제품 향수'});
    fireEvent.error(image);
    expect(image).toHaveAttribute('src','https://brand.example/product.jpg');
    expect(screen.queryByText('제품')).not.toBeInTheDocument();
  });
});
