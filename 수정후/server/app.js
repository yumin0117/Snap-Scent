import express from 'express';
import multer from 'multer';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppError, createGeminiRecommender, DEFAULT_MODEL, isKeyConfigured } from './gemini.js';
import { perfumes, families } from './catalog.js';
import { parsePreviousIds, selectCandidates } from './candidatePool.js';

const LIMIT = 5 * 1024 * 1024;
export function hasImageSignature(file) {
  const b = file.buffer;
  if (file.mimetype === 'image/jpeg') return b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  if (file.mimetype === 'image/png') return b.length >= 8 && b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (file.mimetype === 'image/webp') return b.length >= 12 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP';
  return false;
}

export function createApp({ apiKey = '', model = DEFAULT_MODEL, recommend = createGeminiRecommender({ apiKey, model }) } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.use((req, res, next) => { res.set('X-Content-Type-Options', 'nosniff'); next(); });
  app.get('/api/health', (req, res) => res.json({ ok: true, keyConfigured: isKeyConfigured(apiKey) }));
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: LIMIT, files: 1, fields: 3, fieldSize: 24000 },
    fileFilter(req, file, cb) {
      cb(['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype) ? null : new AppError(400, 'INVALID_FILE', 'JPG, PNG, WEBP 이미지 파일을 선택해 주세요.'), true);
    },
  });
  let inFlight = 0;
  app.post('/api/recommend', upload.single('image'), async (req, res, next) => {
    try {
      const moodText = req.body?.moodText;
      const family = req.body?.family || '';
      if ((moodText !== undefined && typeof moodText !== 'string') || typeof family !== 'string') throw new AppError(400, 'INVALID_INPUT', '입력 형식을 확인해 주세요.');
      const text = (moodText || '').trim();
      if (!text && !req.file) throw new AppError(400, 'EMPTY_INPUT', '사진이나 원하는 느낌을 하나 이상 입력해 주세요.');
      if (text.length > 1000) throw new AppError(400, 'TEXT_TOO_LONG', '원하는 느낌을 1,000자 이내로 적어 주세요.');
      if (family && !families.includes(family)) throw new AppError(400, 'INVALID_FAMILY', '목록에서 향의 종류를 선택해 주세요.');
      if (req.file && !hasImageSignature(req.file)) throw new AppError(400, 'INVALID_IMAGE', '정상적인 JPG, PNG, WEBP 사진인지 확인해 주세요.');
      if (inFlight >= 3) throw new AppError(429, 'SERVER_BUSY', '다른 추천을 처리 중이에요. 잠시 후 다시 시도해 주세요.');
      let previousIds;
      try { previousIds = parsePreviousIds(req.body?.previousIds); }
      catch { throw new AppError(400, 'INVALID_HISTORY', '이전 추천 정보 형식을 확인해 주세요.'); }
      const { candidates, noveltyNote } = selectCandidates(perfumes, previousIds);
      inFlight++;
      try {
        const result = await recommend({ moodText: text, image: req.file, family, candidates });
        res.set('Cache-Control', 'no-store').json({ ...result, noveltyNote });
      } finally { inFlight--; }
    } catch (error) { next(error); }
  });
  app.use('/api', (req, res) => res.status(404).json({ error: { code: 'NOT_FOUND', message: '요청한 API 주소를 찾을 수 없습니다.' } }));
  const dist = fileURLToPath(new URL('../dist/', import.meta.url));
  if (existsSync(dist)) {
    app.use(express.static(dist));
    app.get('/', (req, res) => res.sendFile(path.join(dist, 'index.html')));
  }
  app.use((error, req, res, next) => {
    if (error instanceof multer.MulterError) return res.status(400).json({ error: { code: error.code, message: error.code === 'LIMIT_FILE_SIZE' ? '사진은 5MB 이하로 선택해 주세요.' : '사진은 한 장만, 올바른 입력 항목으로 보내 주세요.' } });
    res.status(error.status || 500).json({ error: { code: error.code || 'SERVER_ERROR', message: error instanceof AppError ? error.message : '요청을 처리하지 못했어요. 잠시 후 다시 시도해 주세요.' } });
  });
  return app;
}
