import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { DEFAULT_MODEL } from './gemini.js';
import { perfumes } from './catalog.js';

// IntelliJ 실행 폴더와 관계없이 수정후/.env를 읽습니다. 비밀키는 클라이언트로 보내지 않습니다.
dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)), quiet: true });
const port = Number(process.env.PORT || 3001);
const model = process.env.GEMINI_MODEL || DEFAULT_MODEL;
const app = createApp({ apiKey: process.env.GEMINI_API_KEY, model });
app.listen(port, '127.0.0.1', () => console.log(`Snap & Scent API: http://127.0.0.1:${port} (등록 향수: ${perfumes.length}개)`));
