import fs from 'node:fs/promises';
import { explainNote } from '../src/data/scentGlossary.js';

const root=new URL('../',import.meta.url);
const read=async name=>JSON.parse(await fs.readFile(new URL(name,root),'utf8'));
const normalize=value=>value.normalize('NFC').replace(/[\u200b-\u200d\ufeff]/gu,'').trim().toLowerCase();
const products=[...await read('src/data/perfumeCatalog.json'),...await read('src/data/perfumes.json')];
const specialties=await read('catalog-import/glossary-specialties.json');
const translations=await read('src/data/noteTranslations.ko.json');
const descriptions={};
const missing=[];
for(const note of [...new Set(products.flatMap(product=>(product.notes||'').split(/,\s*/)).filter(Boolean))]){
  const key=normalize(note);
  const special=Object.entries(specialties).find(([name])=>key.includes(name));
  const description=special?.[1].description||explainNote(note);
  if(!description||!translations[key]||/[a-z]/iu.test(translations[key]))missing.push(note);
  else descriptions[key]=description.replace(/입니다\.$/u,'').replace(/향입니다\.$/u,'향').replaceAll('스모키한','연기를 떠올리는').replaceAll('머스크에','향에').replaceAll('파우더처럼','분가루처럼');
}
if(missing.length)throw new Error(`Missing beginner descriptions or translations: ${JSON.stringify(missing)}`);
await fs.writeFile(new URL('src/data/noteDescriptions.ko.json',root),JSON.stringify(Object.fromEntries(Object.entries(descriptions).sort(([a],[b])=>a.localeCompare(b))),null,2)+'\n');
console.log(`Beginner scent explanations: ${Object.keys(descriptions).length}`);
