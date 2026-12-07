import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { fragranceGroup } from '../server/candidatePool.js';
import { enrichCatalog } from './catalog-enrichment.mjs';

const root = new URL('../', import.meta.url);
const read = async (path) => JSON.parse(await readFile(new URL(path, root), 'utf8'));
const originals = await read('src/data/perfumes.json');
const imports = (await Promise.all(['elc', 'niche', 'italy'].map(async group => {
  const data = await read(`catalog-import/${group}.json`);
  return Array.isArray(data) ? data : data.perfumes || data.products;
}))).flat();

const normalize = text => String(text || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/&amp;/gi, '&').toLowerCase();
const slug = text => normalize(text).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 130);
function brandName(value) {
  const name = normalize(value).replace(/[^a-z]/g, '');
  return ({jomalonelondon:'Jo Malone',jomalone:'Jo Malone',tomford:'Tom Ford',diptyque:'Diptyque',byredo:'Byredo',lelabo:'Le Labo',aesop:'Aesop',acquadiparma:'Acqua di Parma',maisonmargiela:'Maison Margiela',maisonmargielafragrances:'Maison Margiela',penhaligons:"Penhaligon's",clinique:'Clinique'})[name] || value;
}
function nameKey(value) {
  return normalize(value).replace(/eau de parfum|eau-de-parfum/g,' edp ').replace(/eau de toilette|eau-de-toilette/g,' edt ').replace(/\b\d+(?:\.\d+)?\s*(?:ml|oz|fl\.?\s*oz)\b/g,'').replace(/\b(?:refillable|refill|spray|bottle|fragrance)\b/g,'').replace(/[^a-z0-9]+/g,'');
}
const classifications = [
  ['floral','Floral',/floral|rose|jasmine|peony|iris|violet|lily|tuberose|neroli|magnolia|orange blossom|ylang|장미|작약|꽃향/],
  ['fruity','Fruity',/fruity|peach|pear|apple|litchi|lychee|fig|plum|cherry|blackberry|currant|raspberry|rhubarb|과일|복숭아|리치|사과/],
  ['citrus','Citrus',/citrus|bergamot|lemon|lime|mandarin|orange|grapefruit|yuzu|시트러스|유자|레몬/],
  ['woody','Woody',/woody|woods|wood|vetiver|sandal|cedar|cypress|guaiac|나무|우디|베티버/],
  ['musk','Musk',/musk|머스크/], ['clean','Clean',/clean|soap|linen|cotton|aldehyd|비누|린넨/],
  ['fresh','Fresh',/fresh|crisp|breeze|marine|ocean|청량|싱그|산뜻/],
  ['green','Green',/green|grass|leaf|leaves|galbanum|tea|풀향|초록|찻잎/],
  ['aquatic','Aquatic',/aquatic|marine|ocean|sea salt|water lily|바다|바닷|물향/],
  ['aromatic','Aromatic',/aromatic|herb|lavender|basil|sage|rosemary|mint|허브|라벤더/],
  ['gourmand','Gourmand',/gourmand|caramel|chocolate|coffee|cocoa|honey|almond|pistachio|tonka|디저트|카라멜/],
  ['vanilla','Vanilla',/vanilla|바닐라/], ['powdery','Powdery',/powder|orris|heliotrope|파우더|분향/],
  ['spicy','Spicy',/spic|pepper|cardamom|cinnamon|clove|saffron|ginger|후추|스파이시/],
  ['leather','Leather',/leather|suede|가죽|스웨이드/], ['smoky','Smoky',/smok|incense|tobacco|birch|스모키|담배|연기/],
  ['amber','Amber',/amber|labdanum|benzoin|앰버/], ['oud','Oud',/\boud\b|agarwood|침향/],
  ['chypre','Chypre',/chypre|oakmoss|시프레/], ['fougere','Fougere',/fougere|푸제르/],
];
function classify(item) {
  const text = normalize([item.notes, item.description, ...(Array.isArray(item.family) ? item.family : [item.family || ''])].join(' '));
  return classifications.filter(([id,,pattern]) => pattern.test(text) || item.family?.includes(id)).map(([id]) => id);
}

const originalAliases = {
  'diptyque-eau-rose': p => p.brand === 'Diptyque' && /eaurose/.test(nameKey(p.name)) && !/edp|parfum/.test(nameKey(p.name)),
  'jo-malone-peony': p => p.brand === 'Jo Malone' && /peonyblushsuede/.test(nameKey(p.name)),
  'acqua-mirto': p => p.brand === 'Acqua di Parma' && /mirtodipanarea/.test(nameKey(p.name)) && !/riserva|forte/.test(nameKey(p.name)),
  'byredo-blanche': p => p.brand === 'Byredo' && /^blanche(?:edp)?$/.test(nameKey(p.name)),
  'aesop-tacit': p => p.brand === 'Aesop' && /tacit/.test(nameKey(p.name)),
  'le-labo-santal33': p => p.brand === 'Le Labo' && /^santal33(?:edp)?$/.test(nameKey(p.name)),
  'tom-ford-white-suede': p => p.brand === 'Tom Ford' && /whitesuede/.test(nameKey(p.name)),
  'margiela-jazz-club': p => p.brand === 'Maison Margiela' && /jazzclub/.test(nameKey(p.name)),
};
const catalog = originals.map(p => ({ ...p, tags: [...p.tags], sourceUrl: '', verifiedAt: '', dataOrigin: 'original-class-project' }));
const merged = new Set();
const seen = new Map();
let skipped = 0;
for (const source of imports) {
  const item = { ...source, brand: brandName(source.brand), name: String(source.name || '').replace(/&amp;/g, '&').trim(), notes: String(source.notes || '').trim().slice(0, 300), description: String(source.description || '').trim().slice(0, 220) };
  if (!item.name || !item.brand || !/^https:\/\//.test(item.sourceUrl || item.detailUrl || '')) { skipped++; continue; }
  const key = `${normalize(item.brand)}:${nameKey(item.name)}`;
  if (seen.has(key)) continue;
  const original = originals.find(p => !merged.has(p.id) && originalAliases[p.id]?.(item));
  const families = classify(item);
  const prepared = {
    id: original?.id || slug(`${item.brand}-${item.name}`), name: original?.name || item.name, brand: item.brand,
    family: families, tags: [...new Set([...(original?.tags || []), ...families])],
    label: families.slice(0,3).map(id => classifications.find(row => row[0] === id)[1]).join(' / ') || 'Fragrance',
    notes: item.notes, description: item.description || `${item.brand}의 ${item.name} 향수입니다.`,
    imageUrl: item.imageUrl || original?.imageUrl || '', detailUrl: item.detailUrl || item.sourceUrl,
    sourceUrl: item.sourceUrl || item.detailUrl, verifiedAt: item.verifiedAt || '2026-12-03', dataOrigin: 'official-brand',
    ...(original ? { season: original.season } : {}),
  };
  if (original) { catalog[catalog.findIndex(p => p.id === original.id)] = prepared; merged.add(original.id); }
  else catalog.push(prepared);
  seen.set(key, prepared.id);
}
const ids = new Set();
const result = catalog.filter(p => { if (ids.has(p.id)) return false; ids.add(p.id); return true; });
await enrichCatalog(result);
for (const perfume of result) {
  perfume.family = classify(perfume);
  perfume.tags = [...new Set([...perfume.tags,...perfume.family])];
}
if (result.length < 300) throw new Error(`검증된 향수가 300개 미만입니다: ${result.length}`);
if(result.some(perfume=>!perfume.notes.trim()||!perfume.imageUrl.startsWith('/images/perfumes/')))throw new Error('All perfumes require main notes and a local product photo.');
const info = { verifiedAt: '2026-12-03', count: result.length, brands: [...new Set(result.map(p=>p.brand))].sort(), byBrand: {}, officialCount: result.filter(p=>p.dataOrigin==='official-brand').length, withNotes: result.filter(p=>p.notes).length, classification: '향 계열은 공식 노트·설명을 바탕으로 분류한 탐색용 태그이며 브랜드의 공식 분류와 다를 수 있습니다.', coverage: '공식 사이트에서 공개·확인 가능한 제품을 수집했습니다. 단종·국가 한정·비공개 제품까지 전 세계 모든 제품을 보장하지 않습니다.' };
info.fragranceGroups = new Set(result.map(fragranceGroup)).size;
info.notesUpdatedAt='2026-12-07';
info.localPhotoCount=result.filter(perfume=>perfume.imageUrl.startsWith('/images/perfumes/')).length;
for(const p of result) info.byBrand[p.brand]=(info.byBrand[p.brand]||0)+1;
await writeFile(new URL('src/data/perfumeCatalog.json', root), JSON.stringify(result,null,2)+'\n');
await writeFile(new URL('src/data/catalogInfo.json', root), JSON.stringify(info,null,2)+'\n');
for (const original of originals) {
  const product = result.find(item=>item.id===original.id);
  if (product?.imageUrl?.startsWith('/images/perfumes/')) original.imageUrl=product.imageUrl;
  if(product?.notes)Object.assign(original,{notes:product.notes,notesSourceUrl:product.notesSourceUrl||product.sourceUrl});
}
await writeFile(new URL('src/data/perfumes.json',root),JSON.stringify(originals,null,2)+'\n');
console.log(JSON.stringify({ ...info, skipped },null,2));
