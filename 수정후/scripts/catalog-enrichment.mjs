import fs from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const read = async path => JSON.parse(await fs.readFile(new URL(path,root),'utf8'));
const normalize = value => value.normalize('NFC').replace(/[\u200b-\u200d\ufeff]/gu,'').trim().toLowerCase();

export async function enrichCatalog(catalog) {
  const patches = (await Promise.all(['tom-ford','niche','other'].map(group=>read(`catalog-import/enrichment-${group}.json`).catch(error=>{if(error.code==='ENOENT')return [];throw error;})))).flat();
  const assets = await read('catalog-import/image-assets.json').catch(error=>{if(error.code==='ENOENT')return {};throw error;});
  const translations = await read('src/data/noteTranslations.ko.json');
  for (const patch of patches) {
    const product = catalog.find(item=>item.id===patch.id);
    if (!product) throw new Error(`Unknown enriched perfume: ${patch.id}`);
    Object.assign(product,{notes:patch.notes,notesKo:patch.notesKo,notesSourceUrl:patch.notesSourceUrl,notesSourceKind:patch.notesSourceKind||patch.sourceKind,verifiedAt:patch.verifiedAt});
    const english=patch.notes.split(/,\s*/),korean=patch.notesKo.split(/,\s*/);
    if(english.length!==korean.length)throw new Error(`Note translation count differs: ${patch.id}`);
    english.forEach((note,index)=>{translations[normalize(note)]=korean[index].trim().replace(/CO[₂2]/giu,'이산화탄소');});
  }
  for (const product of catalog) {
    product.notes = (product.notes||'').split(/,\s*/).filter(note=>!/^\s*(?:India|Sri Lanka)\s+Orpur[®™]?\s*$/i.test(note)).join(', ');
    const photo = assets[product.id];
    if(photo)Object.assign(product,{originalImageUrl:photo.sourceUrl,imageUrl:photo.path,imageSourceUrl:photo.sourceUrl,imageVerifiedAt:photo.verifiedAt});
  }
  await fs.writeFile(new URL('src/data/noteTranslations.ko.json',root),JSON.stringify(Object.fromEntries(Object.entries(translations).sort(([a],[b])=>a.localeCompare(b))),null,2)+'\n');
  return catalog;
}
