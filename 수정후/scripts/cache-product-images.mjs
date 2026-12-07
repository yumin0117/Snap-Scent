import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = async name => JSON.parse(await fs.readFile(path.join(root,name),'utf8'));
const catalog = await read('src/data/perfumeCatalog.json');
const enrichment = (await Promise.all(['tom-ford','niche','other'].map(group => read(`catalog-import/enrichment-${group}.json`)))).flat();
for(const group of ['tom-ford','other'])enrichment.push(...await read(`catalog-import/image-repairs-${group}.json`).catch(error=>{if(error.code==='ENOENT')return [];throw error;}));
const researched = new Map(enrichment.map(item=>[item.id,item]));
const manifestPath = path.join(root,'catalog-import/image-assets.json');
const manifest = await read('catalog-import/image-assets.json').catch(()=>({}));
const failures = [];
const unavailable = new Set();
const temp = await fs.mkdtemp(path.join(os.tmpdir(),'snap-scent-photos-'));
const publicRoot = path.join(root,'public');
await fs.mkdir(path.join(publicRoot,'images/perfumes'),{recursive:true});
let next=0,completed=0;
async function saveManifest() { await fs.writeFile(manifestPath,JSON.stringify(manifest,null,2)+'\n'); }
async function photo(item) {
  const info = researched.get(item.id);
  const target = path.join(publicRoot,'images/perfumes',item.id+'.webp');
  if (manifest[item.id] && await fs.stat(target).catch(()=>null)) return;
  const sourceUrl = info?.imageAssetUrl || info?.imageSourceUrl || item.imageUrl;
  const temporary = path.join(temp,item.id+'.bin');
  try {
    let source;
    if (info?.imagePath && await fs.stat(path.join(publicRoot,info.imagePath.replace(/^\//,''))).catch(()=>null)) source = path.join(publicRoot,info.imagePath.replace(/^\//,''));
    else {
      if (!sourceUrl || unavailable.has(new URL(sourceUrl).hostname)) throw new Error('Image source unavailable');
      const response = await fetch(sourceUrl,{signal:AbortSignal.timeout(25000)});
      if ([403,429].includes(response.status)) unavailable.add(new URL(sourceUrl).hostname);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const bytes = Buffer.from(await response.arrayBuffer());
      if (bytes.length>20*1024*1024) throw new Error('Image exceeds size limit');
      await fs.writeFile(temporary,bytes);
      source = temporary;
    }
    const converted = spawnSync('python',[path.join(root,'scripts/optimize-product-photo.py'),source,target],{encoding:'utf8'});
    if (converted.status !== 0) throw new Error('Product photo cannot be decoded');
    const dimensions=JSON.parse(converted.stdout);
    const bytes=await fs.readFile(target);
    manifest[item.id]={path:'/images/perfumes/'+item.id+'.webp',sourceUrl,...dimensions,sha256:createHash('sha256').update(bytes).digest('hex'),verifiedAt:'2026-12-07'};
  } catch(error) { failures.push({id:item.id,url:sourceUrl,error:error.message}); }
  finally { await fs.unlink(temporary).catch(()=>{}); }
}
await Promise.all(Array.from({length:4},async()=>{ while(next<catalog.length){ const item=catalog[next++]; await photo(item); completed++; if(completed%40===0)console.log(`Photos ${completed}/${catalog.length}; saved ${Object.keys(manifest).length}`); } }));
await saveManifest();
await fs.writeFile(path.join(root,'catalog-import/image-failures.json'),JSON.stringify(failures,null,2)+'\n');
await fs.rmdir(temp);
console.log(JSON.stringify({saved:Object.keys(manifest).length,failures},null,2));
