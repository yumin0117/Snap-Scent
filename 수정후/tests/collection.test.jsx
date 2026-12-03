import { expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CollectionPage from '../src/pages/CollectionPage.jsx';
import catalog from '../src/data/perfumeCatalog.json';

it('향수 도감의 페이지를 넘기고 브랜드와 한글 주요 향으로 검색한다', async () => {
  const user = userEvent.setup();
  render(<CollectionPage onDetail={vi.fn()} onCompare={vi.fn()} comparedIds={[]} />);
  expect(screen.getAllByRole('article')).toHaveLength(12);
  expect(screen.getByRole('status')).toHaveTextContent(`검색 결과 ${catalog.length}개`);
  await user.click(screen.getByRole('button', { name: '다음 페이지' }));
  expect(screen.getByRole('status')).toHaveTextContent('2 /');
  await user.selectOptions(screen.getByLabelText('브랜드'), 'Tom Ford');
  expect(screen.getByRole('status')).toHaveTextContent('1 /');
  expect(screen.getByRole('status')).toHaveTextContent(`검색 결과 ${catalog.filter(p=>p.brand==='Tom Ford').length}개`);
  await user.type(screen.getByLabelText('향수·브랜드·주요 향 검색'), '복숭아');
  expect(screen.getAllByRole('article').length).toBeGreaterThan(0);
  expect(screen.getByRole('heading', { name: /Bitter Peach/i })).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: '검색 조건 초기화' }));
  expect(screen.getByRole('status')).toHaveTextContent(`검색 결과 ${catalog.length}개`);
});
