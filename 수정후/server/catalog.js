import { readFileSync } from 'node:fs';
export const perfumes = JSON.parse(readFileSync(new URL('../src/data/perfumeCatalog.json', import.meta.url), 'utf8'));
export { familyCodes as families } from '../src/data/fragranceFamilies.js';
