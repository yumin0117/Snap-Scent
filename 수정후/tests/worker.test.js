// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import worker from '../worker/index.js';
import perfumes from '../src/data/perfumes.json';

const origin = 'https://yumin0117.github.io';
const env = { GEMINI_API_KEY: 'offline-unit-key', CLASS_ACCESS_CODE: 'offline-class-code', ALLOWED_ORIGIN: origin };
let requestId = 0;
function post(form, code = env.CLASS_ACCESS_CODE, requestOrigin = origin) {
  return new Request('https://worker.example/api/recommend', { method: 'POST', headers: { Origin: requestOrigin, 'X-Class-Code': code, 'CF-Connecting-IP': `test-${requestId++}` }, body: form });
}
function textForm(text = '편안한 숲') { const form = new FormData(); form.set('moodText', text); return form; }

describe('공개 추천 서버와 비밀키 보호', () => {
  it('상태 API에는 키나 수업 비밀번호 대신 설정 여부만 반환한다', async () => {
    const res = await worker.fetch(new Request('https://worker.example/api/health', { headers: { Origin: origin } }), env);
    expect(await res.json()).toEqual({ ok: true, keyConfigured: true, accessCodeRequired: true });
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe(origin);
  });
  it('허용하지 않은 출처와 잘못된 수업 비밀번호를 AI 호출 전에 거절한다', async () => {
    const fetch = vi.fn(); vi.stubGlobal('fetch', fetch);
    expect((await worker.fetch(post(textForm(), '', 'https://untrusted.example'), env)).status).toBe(403);
    const res = await worker.fetch(post(textForm(), 'incorrect'), env);
    expect(res.status).toBe(401);
    expect((await res.json()).error.code).toBe('CLASS_ACCESS_REQUIRED');
    expect(fetch).not.toHaveBeenCalled();
  });
  it('큰 사진·위장 이미지·중복 필드·잘못된 입력을 거절한다', async () => {
    expect((await worker.fetch(post(textForm('')), env)).status).toBe(400);
    expect((await worker.fetch(post(textForm('가'.repeat(1001))), env)).status).toBe(400);
    const duplicate = textForm(); duplicate.append('moodText', '두번째 글');
    expect((await worker.fetch(post(duplicate), env)).status).toBe(400);
    const fake = textForm(); fake.set('image', new Blob(['fake'], { type: 'image/png' }), 'fake.png');
    expect((await worker.fetch(post(fake), env)).status).toBe(400);
    const big = textForm(); big.set('image', new Blob([new Uint8Array(5 * 1024 * 1024 + 1)], { type: 'image/png' }), 'big.png');
    expect((await worker.fetch(post(big), env)).status).toBe(400);
  });
  it('사진과 글은 Gemini로 보내고 응답에는 비밀키와 업로드 원문을 넣지 않는다', async () => {
    const ai = { analysis: { summary: '차분한 숲의 분위기입니다.', keywords: ['나무'], selectionNote: '등록된 후보에서 우디향을 골랐습니다.' }, signals: {photo:['woody'],text:['woody'],family:['woody']}, recommendations: [{ perfumeId: 'aesop-tacit', reason: '베티버의 차분한 향이 어울립니다.' }] };
    const fetch = vi.fn(async () => new Response(JSON.stringify({ id: 'mock', object: 'interaction', status: 'completed', steps: [{ type: 'model_output', content: [{ type: 'text', text: JSON.stringify(ai) }] }] }), { status: 200, headers: { 'content-type': 'application/json' } }));
    vi.stubGlobal('fetch', fetch);
    const png = Uint8Array.from([137,80,78,71,13,10,26,10]);
    const form = textForm(); form.set('family', 'woody'); form.set('image', new Blob([png], { type: 'image/png' }), 'mood.png');
    const res = await worker.fetch(post(form), env);
    expect(res.status).toBe(200);
    const text = await res.text(); const data = JSON.parse(text);
    expect(data.source).toBe('gemini');
    expect(data.recommendations[0].name).toBe(perfumes.find(p => p.id === 'aesop-tacit').name);
    expect(text).not.toContain(env.GEMINI_API_KEY); expect(text).not.toContain(env.CLASS_ACCESS_CODE);
    const outbound = fetch.mock.calls[0][0];
    expect(outbound.url).toContain('https://generativelanguage.googleapis.com/v1beta/interactions');
    const payload = await outbound.json();
    expect(payload.input[1]).toMatchObject({ type: 'image', mime_type: 'image/png' });
    expect(payload.store).toBe(false);
    expect(payload.input[0].text).toContain('편안한 숲');
    expect(res.headers.get('Cache-Control')).toBe('no-store');
  });
});
