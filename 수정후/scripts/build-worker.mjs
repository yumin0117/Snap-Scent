import { build } from 'esbuild';
import { mkdir, copyFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
await build({ entryPoints: [fileURLToPath(new URL('../worker/index.js', import.meta.url))], outfile: `${root}/dist/server/index.js`, bundle: true, format: 'esm', platform: 'browser', target: 'es2022', minify: true, legalComments: 'none' });
await mkdir(`${root}/dist/.openai`, { recursive: true });
await copyFile(`${root}/.openai/hosting.json`, `${root}/dist/.openai/hosting.json`);
console.log('Worker ESM 빌드 완료');
