// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { GoogleGenAI } from '@google/genai';
import { createApp } from '../server/app.js';
import { buildGeminiRequest, createGeminiClient, createGeminiRecommender, DEFAULT_MODEL, validateGeminiResult } from '../server/gemini.js';
import { perfumes } from '../server/catalog.js';

const aiData = { analysis: { summary: '차분하고 싱그러운 분위기입니다.', keywords: ['차분함', '싱그러움'], selectionNote: '싱그러운 향과 차분한 잔향이 부드럽게 어우러집니다.' }, signals: { photo: ['floral','fruity'], text: ['floral','fruity'], family: ['floral'] }, recommendations: perfumes.slice(0, 3).map((p) => ({ perfumeId: p.id, reason: '싱그럽고 부드러운 향이 차분한 분위기와 어울립니다.' })) };
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aRZkAAAAASUVORK5CYII=', 'base64');

describe('입력부터 Gemini 요청까지', () => {
  it('AI가 고른 후보 번호를 서버의 실제 향수에 연결한다', () => {
    const result=validateGeminiResult({...aiData,recommendations:[{candidateIndex:1,reason:'부드러운 꽃향이 화사한 분위기와 어울립니다.'}]},perfumes.slice(0,3));
    expect(result.recommendations[0].id).toBe(perfumes[1].id);
    expect(result.recommendations[0].name).toBe(perfumes[1].name);
  });
  it.each([-1,0.5,999,'1'])('잘못된 후보 번호 %s를 결과로 보내지 않는다',candidateIndex=>{
    expect(()=>validateGeminiResult({...aiData,recommendations:[{candidateIndex,reason:'포근한 향입니다.'}]},perfumes.slice(0,3))).toThrow();
  });
  it('영어 분석을 한국어로 교정한 뒤 추천하고 내부 코드는 유지한다', async () => {
    const english = { ...aiData, analysis: { summary: 'The photograph has a cool and polished atmosphere.', keywords: ['cool-toned', 'minimalist'], selectionNote: 'Clean and fresh notes suit the atmosphere.' } };
    const create = vi.fn()
      .mockResolvedValueOnce({ output_text: JSON.stringify(english) })
      .mockResolvedValueOnce({ output_text: JSON.stringify(aiData) })
      .mockResolvedValueOnce({ output_text: JSON.stringify(aiData) });
    const result = await createGeminiRecommender({ client: { interactions: { create } } })({ image: { buffer: png, mimetype: 'image/png' }, candidates: perfumes.slice(0,8) });
    expect(result.analysis.summary).toBe(aiData.analysis.summary);
    expect(result.analysis.keywords).toEqual(['차분함', '싱그러움']);
    expect(create).toHaveBeenCalledTimes(3);
    expect(create.mock.calls[1][0].input).toHaveLength(1);
    expect(create.mock.calls[1][0].input[0].text).toContain('perfumeId, signals 및 배열의 순서는 바꾸지 마세요');
  });
  it('최우선·이미지 집중 안내와 영어 추천 이유를 교정한다', async () => {
    const invalid = structuredClone(aiData);
    invalid.analysis.selectionNote = '텍스트가 없어 이미지에 집중했습니다. 비누향을 최우선으로 선정했습니다.';
    invalid.recommendations[0].reason = 'Fresh and clean notes match the photograph.';
    const create = vi.fn()
      .mockResolvedValueOnce({ output_text: JSON.stringify(aiData) })
      .mockResolvedValueOnce({ output_text: JSON.stringify(invalid) })
      .mockResolvedValueOnce({ output_text: JSON.stringify(aiData) });
    const result = await createGeminiRecommender({ client: { interactions: { create } } })({ moodText: '차분한 향', candidates: perfumes.slice(0,8) });
    expect(result.analysis.selectionNote).toBe(aiData.analysis.selectionNote);
    expect(result.recommendations[0].reason).toBe(aiData.recommendations[0].reason);
    expect(create).toHaveBeenCalledTimes(3);
  });
  it('교정해도 영어가 남으면 영어 결과를 반환하지 않고 한국어 오류를 보낸다', async () => {
    const invalid = { ...aiData, analysis: { ...aiData.analysis, keywords: ['minimalist'] } };
    const create = vi.fn(async () => ({ output_text: JSON.stringify(invalid) }));
    await expect(createGeminiRecommender({ client: { interactions: { create } } })({ moodText: '차분한 향', candidates: perfumes })).rejects.toMatchObject({ code: 'INVALID_AI_LANGUAGE', message: expect.stringContaining('한국어') });
    expect(create).toHaveBeenCalledTimes(2);
  });
  it('한국어 교정 중 향 계열이 달라지면 바뀐 분석을 사용하지 않는다', async () => {
    const invalid = { ...aiData, analysis: { ...aiData.analysis, keywords: ['minimalist'] } };
    const changed = { ...aiData, signals: { ...aiData.signals, photo: ['woody'] } };
    const create = vi.fn().mockResolvedValueOnce({ output_text: JSON.stringify(invalid) }).mockResolvedValueOnce({ output_text: JSON.stringify(changed) });
    await expect(createGeminiRecommender({ client: { interactions: { create } } })({ image: { buffer: png, mimetype: 'image/png' }, candidates: perfumes })).rejects.toMatchObject({ code: 'INVALID_AI_LANGUAGE' });
  });
  it.each(['summary', 'keywords', 'reason'])('최종 결과의 영어 %s도 화면으로 보내지 않는다', (field) => {
    const invalid = structuredClone(aiData);
    if (field === 'summary') invalid.analysis.summary = 'The photograph has a cool and polished atmosphere.';
    if (field === 'keywords') invalid.analysis.keywords = ['clean'];
    if (field === 'reason') invalid.recommendations[0].reason = 'The clean fragrance matches the mood.';
    expect(() => validateGeminiResult(invalid, perfumes)).toThrow();
  });
  it('실제 SDK가 멀티모달 요청을 v1beta로 직렬화하고 무료 등급 지원 모델을 사용한다', async () => {
    const fetch = vi.fn(async () => new Response(JSON.stringify({ id: 'offline-interaction', object: 'interaction', status: 'completed', model: DEFAULT_MODEL, steps: [{ type: 'model_output', content: [{ type: 'text', text: JSON.stringify(aiData) }] }] }), { status: 200, headers: { 'content-type': 'application/json' } }));
    vi.stubGlobal('fetch', fetch);
    const recommend = createGeminiRecommender({ client: createGeminiClient('offline-test') });
    const result = await recommend({ moodText: '숲', image: { buffer: png, mimetype: 'image/png' }, candidates: perfumes.slice(0,8) });
    const [request, options] = fetch.mock.calls[0];
    expect(request.url || String(request)).toContain('/v1beta/interactions');
    const payload = request instanceof Request ? await request.json() : JSON.parse(options.body);
    expect(payload.model).toBe('gemini-3.1-flash-lite');
    expect(payload.input[1].data).toBe(png.toString('base64'));
    expect(payload.store).toBe(false);
    expect(result.source).toBe('gemini');
  });
  it('키가 없어도 실행되며, 추천에 고정 결과를 대신 반환하지 않는다', async () => {
    const app = createApp({ apiKey: 'api 키 입력' });
    expect((await request(app).get('/api/health')).body).toEqual({ ok: true, keyConfigured: false });
    const response = await request(app).post('/api/recommend').field('moodText', '차분한 향');
    expect(response.status).toBe(503);
    expect(response.body.error.code).toBe('API_KEY_REQUIRED');
    expect(response.body.recommendations).toBeUndefined();
  });
  it('무료 한도 초과 응답을 SDK가 자동으로 재시도하지 않는다', async () => {
    const fetch = vi.fn(async () => new Response(JSON.stringify({ error: { code: 429, status: 'RESOURCE_EXHAUSTED', message: 'Quota exceeded' } }), { status: 429, headers: { 'content-type': 'application/json' } }));
    vi.stubGlobal('fetch', fetch);
    const recommend = createGeminiRecommender({ client: createGeminiClient('offline-test') });
    await expect(recommend({ moodText: '숲', candidates: perfumes })).rejects.toMatchObject({ code: 'AI_BUSY' });
    expect(fetch).toHaveBeenCalledTimes(1);
  });
  it.each([
    ['', '', 'EMPTY_INPUT'], ['가'.repeat(1001), '', 'TEXT_TOO_LONG'], ['꽃향', 'unknown', 'INVALID_FAMILY'],
  ])('잘못된 입력을 Gemini 호출 전에 거절한다', async (moodText, family, code) => {
    const recommend = vi.fn();
    const res = await request(createApp({ recommend })).post('/api/recommend').field('moodText', moodText).field('family', family);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe(code);
    expect(recommend).not.toHaveBeenCalled();
  });
  it('사진·글·향 종류를 함께 전달하고 종류 하나로 다른 후보를 제거하지 않는다', async () => {
    const recommend = vi.fn(async ({ candidates }) => validateGeminiResult({ ...aiData, recommendations: [{ perfumeId: candidates[0].id, reason: '등록된 꽃향이 화사한 분위기와 어울립니다.' }] }, candidates));
    const response = await request(createApp({ recommend })).post('/api/recommend')
      .field('moodText', '  화사한 봄날  ').field('family', 'floral').attach('image', png, { filename: 'mood.png', contentType: 'image/png' });
    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
    const input = recommend.mock.calls[0][0];
    expect(input.moodText).toBe('화사한 봄날');
    expect(input.image.buffer.equals(png)).toBe(true);
    expect(input.family).toBe('floral');
    expect(input.candidates).toHaveLength(perfumes.length);
    expect(input.candidates.some((p) => p.family.includes('woody'))).toBe(true);
    expect(response.body.source).toBe('gemini');
  });
  it('재추천에서는 이전 향수를 제외하고 새 후보만 분석기에 전달한다', async () => {
    const recommend = vi.fn(async ({ candidates }) => validateGeminiResult({ ...aiData, recommendations: [{ perfumeId: candidates[0].id, reason: '입력을 함께 반영한 새로운 후보입니다.' }] }, candidates));
    const app = createApp({ recommend });
    const prior = perfumes.slice(0, 3).map(p => p.id);
    const response = await request(app).post('/api/recommend').field('moodText', '부드러운 나무 향').field('family', 'floral').field('previousIds', JSON.stringify(prior));
    expect(response.status).toBe(200);
    expect(recommend.mock.calls[0][0].candidates.every(p => !prior.includes(p.id))).toBe(true);
    expect(prior).not.toContain(response.body.recommendations[0].id);
    expect(response.body.noveltyNote).toContain('제외');
  });
  it('비정상적인 재추천 기록은 분석 전에 거절한다', async () => {
    const recommend = vi.fn();
    const res = await request(createApp({ recommend })).post('/api/recommend').field('moodText', '우디').field('previousIds', '["valid-id", 1]');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_HISTORY');
    expect(recommend).not.toHaveBeenCalled();
  });
  it('사진만으로도 요청할 수 있다', async () => {
    const recommend = vi.fn(async () => validateGeminiResult(aiData, perfumes));
    const res = await request(createApp({ recommend })).post('/api/recommend').attach('image', png, { filename: 'mood.png', contentType: 'image/png' });
    expect(res.status).toBe(200);
    expect(recommend.mock.calls[0][0].moodText).toBe('');
  });
  it('이미지로 위장한 파일과 5MB 초과 파일을 거절한다', async () => {
    const recommend = vi.fn();
    const app = createApp({ recommend });
    const fake = await request(app).post('/api/recommend').attach('image', Buffer.from('not a photo'), { filename: 'fake.png', contentType: 'image/png' });
    expect(fake.status).toBe(400);
    const large = await request(app).post('/api/recommend').attach('image', Buffer.alloc(5 * 1024 * 1024 + 1), { filename: 'large.png', contentType: 'image/png' });
    expect(large.body.error.code).toBe('LIMIT_FILE_SIZE');
    expect(recommend).not.toHaveBeenCalled();
  });
  it('정상 SDK 인스턴스에 Interactions API가 있고, 요청에 실제 이미지가 포함된다', async () => {
    expect(typeof new GoogleGenAI({ apiKey: 'offline-test' }).interactions.create).toBe('function');
    const create = vi.fn(async () => ({ status: 'completed', output_text: JSON.stringify(aiData) }));
    const recommend = createGeminiRecommender({ client: { interactions: { create } } });
    const result = await recommend({ moodText: '포근한 숲', image: { buffer: png, mimetype: 'image/png' }, family: '', candidates: perfumes.slice(0,8) });
    const [payload, options] = create.mock.calls[0];
    expect(payload.input[0].text).toContain('포근한 숲');
    expect(payload.input[0].text).toContain('동등한 재료로');
    expect(payload.input[1]).toEqual({ type: 'image', data: png.toString('base64'), mime_type: 'image/png' });
    expect(payload.store).toBe(false);
    expect(options.signal).toBeInstanceOf(AbortSignal);
    expect(result.recommendations).toHaveLength(3);
    const textOnly = buildGeminiRequest({ moodText: '숲', candidates: perfumes, model: 'configured-model' });
    expect(textOnly.input).toHaveLength(1);
    expect(textOnly.model).toBe('configured-model');
  });
  it('AI가 만든 제품 정보 대신 원본 카탈로그를 사용한다', () => {
    const data = structuredClone(aiData);
    data.recommendations[0].name = 'AI invented name';
    data.recommendations[0].detailUrl = 'https://untrusted.example';
    const result = validateGeminiResult(data, perfumes);
    expect(result.recommendations[0].name).toBe(perfumes[0].name);
    expect(result.recommendations[0].detailUrl).toBe(perfumes[0].detailUrl);
  });
  it('맞는 향수가 없다는 정상 분석은 임의의 제품으로 채우지 않는다', async () => {
    const analysis = { summary: '달콤한 복숭아의 분위기입니다.', keywords: ['복숭아', '프루티'], selectionNote: '등록된 후보에 요청한 향이 없어 추천할 제품이 없습니다.' };
    const client = { interactions: { create: async () => ({ status: 'completed', output_text: JSON.stringify({ analysis, recommendations: [], signals: aiData.signals }) }) } };
    const app = createApp({ recommend: createGeminiRecommender({ client }) });
    const response = await request(app).post('/api/recommend').field('moodText', '복숭아향만');
    expect(response.status).toBe(200);
    expect(response.body.analysis.selectionNote).toBe(analysis.selectionNote);
    expect(response.body.recommendations).toEqual([]);
    expect(response.body.catalogSize).toBe(perfumes.length);
    expect(response.body.candidateCount).toBeLessThanOrEqual(60);
  });
  it('선택 안내가 없는 응답은 적합성 설명 없이 표시하지 않는다', () => {
    const data = structuredClone(aiData);
    delete data.analysis.selectionNote;
    expect(() => validateGeminiResult(data, perfumes)).toThrow();
  });
  it.each(['unknown', 'duplicate', 'broken'])('잘못된 AI 응답(%s)을 결과 화면으로 보내지 않는다', (kind) => {
    const data = structuredClone(aiData);
    if (kind === 'unknown') data.recommendations[0].perfumeId = 'not-in-catalog';
    if (kind === 'duplicate') data.recommendations[1].perfumeId = data.recommendations[0].perfumeId;
    if (kind === 'broken') data.analysis = null;
    expect(() => validateGeminiResult(data, perfumes)).toThrow();
  });
  it('SDK 실패 시 키나 원본 오류를 사용자에게 노출하지 않는다', async () => {
    const recommend = createGeminiRecommender({ client: { interactions: { create: async () => { throw Object.assign(new Error('SECRET_KEY'), { status: 403 }); } } } });
    await expect(recommend({ moodText: '숲', candidates: perfumes })).rejects.toMatchObject({ code: 'API_ACCESS_ERROR', status: 503 });
  });
  it.each([[400, 'AI_REQUEST_REJECTED'], [404, 'AI_MODEL_UNAVAILABLE'], [429, 'AI_BUSY']])('Gemini 상태 %i의 원인을 구분한다', async (status, code) => {
    const recommend = createGeminiRecommender({ client: { interactions: { create: async () => { throw Object.assign(new Error('PRIVATE_PROVIDER_ERROR'), { status }); } } } });
    await expect(recommend({ moodText: '숲', candidates: perfumes })).rejects.toMatchObject({ code });
  });
});
