import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../src/App.jsx';
import { FAVORITES_KEY } from '../src/hooks/useFavorites.js';

beforeEach(() => { localStorage.clear(); window.location.hash = '#season'; });

describe('관심 향수 목록', () => {
  it('여러 하트 선택을 저장하고 화면을 다시 열어도 유지하며 해제하면 목록에서 지운다', async () => {
    const user = userEvent.setup();
    const first = render(<App />);
    await user.click(screen.getByRole('button', { name: 'Eau Rose 관심 향수에 담기' }));
    await user.click(screen.getByRole('button', { name: 'Peony & Blush Suede 관심 향수에 담기' }));
    expect(JSON.parse(localStorage.getItem(FAVORITES_KEY))).toEqual(['jo-malone-peony','diptyque-eau-rose']);
    await user.click(screen.getByRole('link', { name: '관심 향수 (2)' }));
    expect(await screen.findByRole('heading', { name: '나의 관심 향수' })).toBeInTheDocument();
    expect(screen.getAllByRole('article')).toHaveLength(2);
    first.unmount();
    render(<App />);
    const saved = await screen.findByRole('button', { name: 'Peony & Blush Suede 관심 향수에서 빼기' });
    expect(saved).toHaveAttribute('aria-pressed','true');
    await user.click(saved);
    expect(screen.getAllByRole('article')).toHaveLength(1);
    await user.click(screen.getByRole('button', { name: 'Eau Rose 관심 향수에서 빼기' }));
    expect(screen.getByRole('heading', { name: '아직 담아 둔 관심 향수가 없어요' })).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem(FAVORITES_KEY))).toEqual([]);
  });
  it('카드·상세보기·도감의 하트와 메뉴 개수가 함께 바뀌며 비교 목록과 독립적이다', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Eau Rose 관심 향수에 담기' }));
    await user.click(screen.getAllByRole('button', { name: '비교에 담기' })[0]);
    await user.click(screen.getAllByRole('button', { name: '상세보기' })[0]);
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Eau Rose 관심 향수에서 빼기' }));
    fireEvent(screen.getByRole('dialog'), new Event('cancel', { bubbles: true, cancelable: true }));
    expect(screen.getByRole('button', { name: 'Eau Rose 관심 향수에 담기' })).toHaveAttribute('aria-pressed','false');
    expect(screen.getByText('비교할 향수 1 / 6')).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: '향수 도감' }));
    await user.click(await screen.findByRole('button', { name: 'Eau Rose 관심 향수에 담기' }));
    expect(screen.getByRole('link', { name: '관심 향수 (1)' })).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: '계절별 추천' }));
    expect(await screen.findByRole('button', { name: 'Eau Rose 관심 향수에서 빼기' })).toHaveAttribute('aria-pressed','true');
  });
  it('깨진 저장 값을 무시하고 다른 탭의 변경도 반영한다', async () => {
    localStorage.setItem(FAVORITES_KEY, '{broken');
    render(<App />);
    expect(screen.getByRole('link', { name: '관심 향수 (0)' })).toBeInTheDocument();
    fireEvent(window, new StorageEvent('storage', { key: FAVORITES_KEY, newValue: '["diptyque-eau-rose","diptyque-eau-rose",null]' }));
    expect(await screen.findByRole('link', { name: '관심 향수 (1)' })).toBeInTheDocument();
  });
  it('브라우저 저장이 실패해도 하트 선택과 현재 목록은 사용할 수 있다', async () => {
    vi.spyOn(Storage.prototype,'setItem').mockImplementation(() => { throw new DOMException('Full','QuotaExceededError'); });
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Eau Rose 관심 향수에 담기' }));
    expect(screen.getByRole('link', { name: '관심 향수 (1)' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('현재 화면에서만 유지');
  });
});
