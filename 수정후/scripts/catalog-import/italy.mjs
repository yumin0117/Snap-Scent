/** Reproducible official-source perfume import. Run: node scripts/catalog-import/italy.mjs
 * Catalog boundaries: Acqua di Parma US sitemap + fragrance pages; Maison Margiela EU
 * sitemap and current perfume collections; Penhaligon's UK public sitemap and product API.
 * Only complete perfume compositions are retained, not sizes, refills, packaging, body/home.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const out=path.resolve(here,'../../catalog-import');
await fs.mkdir(out,{recursive:true});
const cachePath=path.join(here,'italy.cache.json');
let cache={};try{cache=JSON.parse(await fs.readFile(cachePath,'utf8'))}catch{}
const errors=[];
async function get(url){
 if(cache[url])return cache[url];
 try{const r=await fetch(url,{signal:AbortSignal.timeout(35000)});if(!r.ok)throw Error('HTTP '+r.status);let s=await r.text();cache[url]=s;return s}catch(e){errors.push({url,error:e.message});return ''}
}
const decode=s=>String(s??'').replace(/&amp;/g,'&').replace(/&nbsp;/g,' ').replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&#x([a-f0-9]+);/gi,(_,x)=>String.fromCodePoint(parseInt(x,16))).replace(/&#(\d+);/g,(_,x)=>String.fromCodePoint(+x));
const clean=s=>decode(s).replace(/<[^>]*>/g,' ').replace(/\\"/g,'').replace(/\s+/g,' ').trim();
const slug=s=>clean(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
function shortNotes(s){let parts=clean(s).split(/[,;]\s*/);let keep=[];for(const p of parts){if(keep.concat(p).join(', ').length>250)break;keep.push(p)}return keep.join(', ')}
const locs=s=>[...s.matchAll(/<loc>(.*?)<\/loc>/g)].map(x=>decode(x[1]));
const links=(s,base)=>[...new Set([...s.matchAll(/href=["']([^"']+)["']/g)].map(x=>{try{return new URL(decode(x[1]),base).href.split('?')[0]}catch{return ''}}))];
const ld=s=>[...s.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/g)].flatMap(x=>{try{let j=JSON.parse(x[1]);return Array.isArray(j)?j:j['@graph']??[j]}catch{return []}});
async function mapLimit(xs,fn){let n=0;await Promise.all(Array.from({length:4},async()=>{while(n<xs.length){const i=n++;await fn(xs[i],i);if(i%25===0)console.log('Progress',i,'/',xs.length);await new Promise(r=>setTimeout(r,150))}}));}
const records=[],evidence=[];
function add(r,raw){if(!r.name||!r.detailUrl)return;records.push({...r,notes:shortNotes(r.notes),description:r.description.slice(0,200),verifiedAt:'2026-12-03'});evidence.push({id:r.id,url:r.sourceUrl,rawName:raw.name,rawDescription:clean(raw.description??''),notesEvidence:raw.notes??'',retrievedAt:'2026-12-03'});}
const excluded=/candle|diffuser|gift|discovery|selection.set|travel.case|holder|deodorant|body|shower|wash|soap|cream|lotion|balm|refill|limited|holiday|summeredt|splash|masterpiece|collectionset|trunk|hatbox|portami/i;

// Acqua di Parma: official master product sitemap includes all product groups.
const adpSitemap='https://www.acquadiparma.com/en/int/sitemap_0-product.xml';
const adpUrls=locs(await get(adpSitemap)).filter(u=>u.includes('/en/us/')&&!excluded.test(u)&&/ED[PTC]|AMBROSIA\.html|NDC[IV]+EDC|COLONIAMILLESIMATO|\/CEDROEDP/i.test(u));
// Current launch linked on the official fragrance page but not yet present in sitemap.
for(const u of links(await get('https://www.acquadiparma.com/en/us/fragrances/'),'https://www.acquadiparma.com'))if(/\/CEDROEDP\.html/.test(u)&&!adpUrls.includes(u))adpUrls.push(u);
console.log('ADP candidates',adpUrls.length);
await mapLimit(adpUrls,async url=>{
 const html=await get(url);const p=ld(html).find(p=>p['@type']==='Product');if(!p)return;
 const desc=clean(p.description);if(!/eau de|extrait/i.test(p.name)||excluded.test(p.name))return;
 const concentration=p.name.match(/^(EAU DE (?:PARFUM|TOILETTE|COLOGNE)|EXTRAIT(?: DE PARFUM)?)/i)?.[1]??'';
 const component=decodeURIComponent(new URL(url).pathname.split('/').at(-2)).trim();
 const name=component.replace(/-/g,' ').replace(/\b\w/g,x=>x.toUpperCase())+(concentration?' '+concentration.toLowerCase().replace(/\b\w/g,x=>x.toUpperCase()):'');
 const pyramid=desc.split(/(?:Olfactive|Fragrance) Family:/i).at(-1);
 const noteText=pyramid.match(/(?:Top|Head)(?: Notes)?\s*:?\s*(.*?)(?:Heart|Middle)(?: Notes)?\s*:?\s*(.*?)(?:Base|Bottom)(?: Notes)?\s*:?\s*(.*?)(?:The new|$)/i);
 const notes=noteText?noteText.slice(1).map(s=>s.replace(/"/g,'').trim()).join('; '):'';
 const family=desc.match(/(?:Olfactive|Fragrance) Family:\s*(.*?)(?:(?:Top|Head)(?: Notes)?\s*:?|$)/i)?.[1]?.trim();
 const image=Array.isArray(p.image)?p.image[0]:p.image;
 add({id:'acqua-di-parma-'+slug(component+' '+concentration),name,brand:'Acqua di Parma',notes,description:notes?`${name}: ${notes.split('; ')[0]}에서 시작하는 향수.`:`Acqua di Parma의 ${name} 향수.`,imageUrl:typeof image==='string'?image:image?.url??image?.contentUrl??'',detailUrl:url,sourceUrl:url,...(family?{family:[family]}:{})},{name:p.name,description:desc,notes});
});

// Maison Margiela EU: current categories add launches absent from its legacy sitemap.
const mmBase='https://www.maisonmargiela-fragrances.eu';
const mmIndex=mmBase+'/sitemap_0.xml';
const mmCategories=['/en_GB/fragrances/','/en_GB/fragrances/by-collection/replica-memories-eau-de-toilette/','/en_GB/fragrances/by-collection/replica-fantasies-eau-de-parfum/','/en_GB/scentsorium-parfum/'];
let mmSet=new Set(locs(await get(mmIndex)).filter(x=>/\/fragrances\/by-collection\/.*\/MM\d+\.html$/.test(x)));
for(const p of mmCategories){const url=mmBase+p+'?sz=100';for(const u of links(await get(url),url))if(/\/MM\d+\.html$/.test(u)&&!excluded.test(u)&&!/(?:home-scenting|bath-body|gifts-sets|candle)/i.test(u))mmSet.add(u);}
// Collapse URLs for the same official master id, preferring current category URLs.
const mmUrls=[...new Map([...mmSet].filter(u=>!excluded.test(u)).map(u=>[u.match(/MM\d+\.html/)[0],u])).values()];
console.log('MM candidates',mmUrls.length);
await mapLimit(mmUrls,async url=>{
 const html=await get(url);const ps=ld(html);const master=url.match(/MM\d+/)?.[0];const p=ps.find(p=>p['@type']==='ProductGroup'&&p.productGroupID===master)??ps.find(p=>p['@type']==='Product');if(!p||excluded.test(p.name))return;
 const image=Array.isArray(p.image)?p.image[0]:p.image??p.hasVariant?.[0]?.image;
 const description=clean(p.description);
 const meta=html.match(/<meta[^>]+name="description"[^>]+content="([^"]*)"/)?.[1]??'';
 const notePanel=html.split('data-tab-hash="notes"')[1]?.split('data-tab-hash="composition"')[0]??'';
 let notes=[...new Set([...notePanel.matchAll(/<span[^>]+class="h-text-bold"[^>]*>([\s\S]*?)<\/span>/g)].map(x=>clean(x[1]).replace(/:$/,'')).filter(x=>!/(?:NOTES?|FAMILY|CONCENTRATION)/i.test(x)))].slice(0,10).join(', ');
 if(!notes){
   const blocks=[...notePanel.matchAll(/<span[^>]+class="h-text-bold"[^>]*>(?:TOP|HEART|MIDDLE|BASE) NOTES?:?<\/span>([\s\S]*?)(?:<\/p>|<\/div>)/gi)];
   notes=[...new Set(blocks.flatMap(x=>x[1].split(/<br\s*\/?\s*>/i).map(clean).map(x=>x.replace(/^-\s*/,''))).filter(Boolean))].slice(0,12).join(', ');
 }
 // Only the labeled note panel is interpreted; missing note fields remain empty.
 const name=clean(p.name).replace(/\bREPLICA\b/g,'Replica').replace(/\s+\d+(?:\.\d+)?\s?ml\b/gi,'');
 add({id:'maison-margiela-'+slug(name),name,brand:'Maison Margiela',notes,description:notes?`${name}: ${notes.split(', ').slice(0,3).join(', ')} 노트의 향수.`:`Maison Margiela의 ${name} 향수.`,imageUrl:typeof image==='string'?image:image?.url??image?.contentUrl??'',detailUrl:url,sourceUrl:url},{name:p.name,description:description||decode(meta),notes});
});

// Penhaligon's: official public commerce API identifies fragrance type and concentration.
const penSitemap='https://api.penhaligons.com/puigcommercewebservices/v2/basesites/penhaligonsUkSpSite/sitemap/product.xml';
const penUrls=locs(await get(penSitemap)).filter(u=>!excluded.test(u)&&/(?:eau-de-(?:parfum|toilette)|extrait|parfum)/i.test(u));
console.log('Penhaligons candidates',penUrls.length);
await mapLimit(penUrls,async url=>{
 const id=url.match(/--([^/]+)$/)?.[1];if(!id)return;
 const api=`https://api.penhaligons.com/puigcommercewebservices/v2/penhaligonsUkSpSite/products/${id}?fields=FULL`;
 let p;try{p=JSON.parse(await get(api))}catch{return}
 if((p.productType&&p.productType!=='FRAGRANCE')||excluded.test(p.name)||/sample/i.test(p.name))return;
 const concentration=clean(p.typeOfPerfume?.name);if(!/parfum|toilette|cologne/i.test(concentration))return;
 const name=clean(p.name).toLowerCase().replace(/\b\w/g,x=>x.toUpperCase())+' '+concentration;
 const notes=(p.keyIngredients?.keyIngredientItems??[]).map(x=>clean(x.title)).filter(Boolean).join(', ');
 const image=p.images?.find(x=>x.imageType==='PRIMARY')?.url??p.images?.[0]?.url??'';
 add({id:'penhaligons-'+slug(name),name,brand:"Penhaligon's",notes,description:notes?`${name}: ${notes} 노트의 향수.`:`Penhaligon's의 ${name} 향수.`,imageUrl:decode(image),detailUrl:url,sourceUrl:api},{name:p.name,description:p.description,notes});
});

// Prefer a note-rich standard bottle over a smaller-size listing when both exist.
const quality=r=>(r.notes?10:0)+(/100ml/i.test(r.detailUrl)?3:/75ml/i.test(r.detailUrl)?2:/30ml/i.test(r.detailUrl)?1:0);
const byId=new Map();for(const r of records){if(!byId.has(r.id)||quality(r)>quality(byId.get(r.id)))byId.set(r.id,r)}
const unique=[...byId.values()].sort((a,b)=>a.brand.localeCompare(b.brand)||a.name.localeCompare(b.name));
const finalIds=new Set(unique.map(x=>x.id));
await fs.writeFile(path.join(out,'italy.json'),JSON.stringify(unique,null,2)+'\n');
await fs.writeFile(path.join(out,'italy-sources.json'),JSON.stringify({verifiedAt:'2026-12-03',method:'Official sitemaps, JSON-LD and public first-party commerce API. Size variants and packaging variants deduplicated by fragrance name/concentration. Prefer note-rich standard bottles over smaller sizes.',discovery:[adpSitemap,mmIndex,...mmCategories.map(x=>mmBase+x),penSitemap],counts:Object.fromEntries([...new Set(unique.map(x=>x.brand))].map(b=>[b,unique.filter(x=>x.brand===b).length])),errors,records:unique.map(r=>evidence.find(x=>x.id===r.id&&x.url===r.sourceUrl))},null,2)+'\n');
if(process.argv.includes('--cache'))await fs.writeFile(cachePath,JSON.stringify(cache));
console.log('Saved',unique.length,Object.fromEntries([...new Set(unique.map(x=>x.brand))].map(b=>[b,unique.filter(x=>x.brand===b).length])),'errors',errors.length);
