import { AppError, createGeminiRecommender, DEFAULT_MODEL, isKeyConfigured } from '../server/gemini.js';
import perfumes from '../src/data/perfumeCatalog.json';
import { familyCodes as families } from '../src/data/fragranceFamilies.js';
import { parsePreviousIds, selectCandidates } from '../server/candidatePool.js';

const MAX_IMAGE = 5 * 1024 * 1024;
const MAX_REQUEST = MAX_IMAGE + 64 * 1024;
const requests = new Map();
let inFlight = 0;

function response(data, status, origin) {
  const headers = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', Vary: 'Origin' };
  if (origin) Object.assign(headers, { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, X-Class-Code' });
  return new Response(JSON.stringify(data), { status, headers });
}

function signatureMatches(bytes, mime) {
  if (mime === 'image/jpeg') return bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  if (mime === 'image/png') return [137,80,78,71,13,10,26,10].every((n, i) => bytes[i] === n);
  if (mime === 'image/webp') return new TextDecoder().decode(bytes.subarray(0,4)) === 'RIFF' && new TextDecoder().decode(bytes.subarray(8,12)) === 'WEBP';
  return false;
}

function toBase64(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(binary);
}

async function sameSecret(left, right) {
  const hash = async (s) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
  const [a, b] = await Promise.all([hash(left), hash(right)]);
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

// 메모리에서 짧은 시간의 요청 횟수만 제한합니다. 사진·글·키는 기록하지 않습니다.
function rateLimit(request) {
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const now = Date.now();
  if (requests.size > 2000) for (const [key, value] of requests) if (value.until < now) requests.delete(key);
  const value = requests.get(ip);
  if (value && value.until > now && value.count >= 8) throw new AppError(429, 'RATE_LIMITED', '짧은 시간에 요청이 많아요. 1분 정도 기다린 뒤 다시 시도해 주세요.');
  requests.set(ip, value && value.until > now ? { ...value, count: value.count + 1 } : { until: now + 60_000, count: 1 });
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin');
    const allowed = env.ALLOWED_ORIGIN || 'https://yumin0117.github.io';
    const corsOrigin = origin === allowed ? origin : null;
    const url = new URL(request.url);
    if (origin && !corsOrigin) return response({ error: { code: 'ORIGIN_NOT_ALLOWED', message: '허용된 수업 페이지에서 접속해 주세요.' } }, 403);
    if (request.method === 'OPTIONS') return response(null, 200, corsOrigin);
    if (url.pathname === '/api/health' && request.method === 'GET') return response({ ok: true, keyConfigured: isKeyConfigured(env.GEMINI_API_KEY), accessCodeRequired: Boolean(env.CLASS_ACCESS_CODE) }, 200, corsOrigin);
    if (url.pathname !== '/api/recommend' || request.method !== 'POST') return response({ error: { code: 'NOT_FOUND', message: '요청한 API 주소를 찾을 수 없습니다.' } }, 404, corsOrigin);
    try {
      rateLimit(request);
      if (env.CLASS_ACCESS_CODE && !await sameSecret(request.headers.get('X-Class-Code') || '', env.CLASS_ACCESS_CODE)) throw new AppError(401, 'CLASS_ACCESS_REQUIRED', '수업 접속 비밀번호가 올바르지 않아요. 공유받은 비밀번호를 확인해 주세요.');
      if (!request.headers.get('Content-Type')?.startsWith('multipart/form-data')) throw new AppError(400, 'INVALID_INPUT', '사진과 글을 올바른 형식으로 보내 주세요.');
      if (Number(request.headers.get('Content-Length')) > MAX_REQUEST) throw new AppError(413, 'REQUEST_TOO_LARGE', '사진은 5MB 이하로 선택해 주세요.');
      // Content-Length가 없어도 읽을 수 있는 실제 본문 크기를 제한합니다.
      const reader = request.body?.getReader();
      if (!reader) throw new AppError(400, 'EMPTY_INPUT', '사진이나 원하는 느낌을 하나 이상 입력해 주세요.');
      const chunks = []; let size = 0;
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > MAX_REQUEST) { await reader.cancel(); throw new AppError(413, 'REQUEST_TOO_LARGE', '사진은 5MB 이하로 선택해 주세요.'); }
        chunks.push(value);
      }
      const raw = new Blob(chunks);
      let form;
      try { form = await new Response(raw, { headers: { 'Content-Type': request.headers.get('Content-Type') } }).formData(); }
      catch { throw new AppError(400, 'INVALID_INPUT', '입력 형식을 확인해 주세요.'); }
      if ([...form.keys()].some(k => !['image','moodText','family','previousIds'].includes(k)) || ['image','moodText','family','previousIds'].some(k => form.getAll(k).length > 1)) throw new AppError(400, 'INVALID_INPUT', '사진은 한 장만, 올바른 입력 항목으로 보내 주세요.');
      const mood = form.get('moodText') || ''; const family = form.get('family') || '';
      if (typeof mood !== 'string' || typeof family !== 'string') throw new AppError(400, 'INVALID_INPUT', '입력 형식을 확인해 주세요.');
      const moodText = mood.trim();
      const file = form.get('image');
      if (!moodText && !file) throw new AppError(400, 'EMPTY_INPUT', '사진이나 원하는 느낌을 하나 이상 입력해 주세요.');
      if (moodText.length > 1000 || (family && !families.includes(family))) throw new AppError(400, 'INVALID_INPUT', '글은 1,000자 이내로 적고 목록에서 향 종류를 선택해 주세요.');
      let image;
      if (file) {
        if (typeof file === 'string' || file.size > MAX_IMAGE || !['image/jpeg','image/png','image/webp'].includes(file.type)) throw new AppError(400, 'INVALID_IMAGE', '5MB 이하의 JPG, PNG, WEBP 사진을 선택해 주세요.');
        const bytes = new Uint8Array(await file.arrayBuffer());
        if (!signatureMatches(bytes, file.type)) throw new AppError(400, 'INVALID_IMAGE', '정상적인 사진 파일인지 확인해 주세요.');
        image = { base64: toBase64(bytes), mimetype: file.type };
      }
      if (inFlight >= 3) throw new AppError(429, 'SERVER_BUSY', '다른 추천을 처리 중이에요. 잠시 후 다시 시도해 주세요.');
      let previousIds;
      try { previousIds = parsePreviousIds(form.get('previousIds') || ''); }
      catch { throw new AppError(400, 'INVALID_HISTORY', '이전 추천 정보 형식을 확인해 주세요.'); }
      const { candidates, noveltyNote } = selectCandidates(perfumes, previousIds);
      inFlight++;
      try {
        const recommend = createGeminiRecommender({ apiKey: env.GEMINI_API_KEY, model: env.GEMINI_MODEL || DEFAULT_MODEL });
        return response({ ...await recommend({ moodText, image, family, candidates }), noveltyNote }, 200, corsOrigin);
      } finally { inFlight--; }
    } catch (error) {
      return response({ error: { code: error instanceof AppError ? error.code : 'SERVER_ERROR', message: error instanceof AppError ? error.message : '요청을 처리하지 못했어요. 잠시 후 다시 시도해 주세요.' } }, error instanceof AppError ? error.status : 500, corsOrigin);
    }
  },
};
