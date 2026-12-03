import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import RecommendPage from '../src/pages/RecommendPage.jsx';
import App from '../src/App.jsx';
import perfumes from '../src/data/perfumes.json';

const props = { onDetail: vi.fn(), onCompare: vi.fn(), comparedIds: [] };
const result = { source: 'gemini', analysis: { summary: '입력한 사진과 글은 차분한 숲의 분위기입니다.', keywords: ['차분함', '나무'] }, recommendations: perfumes.slice(0, 3).map((p) => ({ ...p, reason: '등록된 주요 향이 입력한 느낌과 어울려요.' })) };
const json = (data, ok = true) => ({ ok, json: async () => data });
function mockFetch(post) { const fn = vi.fn((url, options) => url === '/api/health' ? Promise.resolve(json({ keyConfigured: true })) : post(options)); vi.stubGlobal('fetch', fn); return fn; }

describe('추천 입력과 결과', () => {
  it('빈 입력을 안내하고, 서버에 보내지 않는다', async () => {
    const fetch = mockFetch(vi.fn());
    render(<RecommendPage {...props} />);
    await userEvent.click(screen.getByRole('button', { name: '내 분위기에 맞는 향수 추천받기' }));
    expect(screen.getByRole('alert')).toHaveTextContent('하나 이상');
    expect(fetch).toHaveBeenCalledTimes(1);
  });
  it('사진과 글을 FormData로 보내고 실제 응답이 도착한 뒤 여러 결과를 표시한다', async () => {
    let resolve;
    const fetch = mockFetch(() => new Promise((r) => { resolve = r; }));
    const user = userEvent.setup();
    render(<RecommendPage {...props} />);
    const image = new File(['photo bytes'], 'forest.png', { type: 'image/png' });
    await user.upload(screen.getByLabelText('분위기를 담은 사진'), image);
    expect(screen.getByAltText('선택한 사진 미리보기')).toBeInTheDocument();
    await user.type(screen.getByLabelText('어떤 향을 찾고 있나요?'), '포근한 숲');
    await user.selectOptions(screen.getByLabelText(/원하는 향의 종류/), 'woody');
    await user.click(screen.getByRole('button', { name: '내 분위기에 맞는 향수 추천받기' }));
    expect(screen.getByRole('button', { name: /Gemini가 분석/ })).toBeDisabled();
    expect(screen.queryByText(result.analysis.summary)).not.toBeInTheDocument();
    const body = fetch.mock.calls.find(([url]) => url === '/api/recommend')[1].body;
    expect(body.get('image')).toBe(image);
    expect(body.get('moodText')).toBe('포근한 숲');
    expect(body.get('family')).toBe('woody');
    resolve(json(result));
    expect(await screen.findByText(result.analysis.summary)).toBeInTheDocument();
    expect(screen.getAllByRole('article')).toHaveLength(3);
    await user.click(screen.getAllByRole('button', { name: '비교에 담기' })[0]);
    expect(props.onCompare).toHaveBeenCalledWith(result.recommendations[0]);
  });
  it('서버 오류가 나도 입력한 글을 보존하고 가짜 추천은 표시하지 않는다', async () => {
    mockFetch(async () => json({ error: { message: 'Gemini API 키를 설정한 뒤 다시 시도해 주세요.' } }, false));
    const user = userEvent.setup();
    render(<RecommendPage {...props} />);
    await user.type(screen.getByLabelText('어떤 향을 찾고 있나요?'), '시원한 바다');
    await user.click(screen.getByRole('button', { name: '내 분위기에 맞는 향수 추천받기' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('API 키');
    expect(screen.getByLabelText('어떤 향을 찾고 있나요?')).toHaveValue('시원한 바다');
    expect(screen.queryByRole('article')).not.toBeInTheDocument();
  });
  it('분석 중 초기화하면 이전 응답이 늦게 와도 결과를 표시하지 않는다', async () => {
    let resolve;
    mockFetch(() => new Promise((r) => { resolve = r; }));
    const user = userEvent.setup();
    render(<RecommendPage {...props} />);
    await user.click(screen.getByRole('button', { name: '포근한 우디향, 너무 달지 않게' }));
    await user.click(screen.getByRole('button', { name: '내 분위기에 맞는 향수 추천받기' }));
    await user.click(screen.getByRole('button', { name: '초기화' }));
    resolve(json(result));
    await waitFor(() => expect(screen.getByLabelText('어떤 향을 찾고 있나요?')).toHaveValue(''));
    expect(screen.queryByText(result.analysis.summary)).not.toBeInTheDocument();
  });
});

describe('페이지 간 공통 비교 목록', () => {
  it('계절별 향수 두 개를 표로 비교하고 키보드로 닫은 뒤 선택을 유지한다', async () => {
    window.location.hash = '#season';
    const user = userEvent.setup();
    render(<App />);
    const buttons = screen.getAllByRole('button', { name: '비교에 담기' });
    await user.click(buttons[0]); await user.click(buttons[1]);
    await user.click(screen.getByRole('button', { name: '선택한 향수 비교하기' }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByRole('table')).toBeInTheDocument();
    expect(within(dialog).getByText(perfumes[0].name)).toBeInTheDocument();
    fireEvent(dialog, new Event('cancel', { bubbles: true, cancelable: true }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: '비교 선택됨' })).toHaveLength(2);
    await user.click(screen.getByRole('link', { name: '본문으로 이동' }));
    expect(window.location.hash).toBe('#season');
  });
});
