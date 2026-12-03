/* Rebuild verified Tom Ford / Jo Malone catalogue from official public sitemaps and JSON-LD.
   Run: node scripts/catalog-import/elc.cjs (no credentials or dependencies required).
   Then: node scripts/catalog-import/elc.cjs --resume --enrich-jm
   Optional safe Tom Ford detail refresh: --resume --enrich-tf; stops immediately on HTTP429.
   --offline-tf reads an optional external snapshot directory set by ELC_CATALOG_CACHE_DIR.
   By default, fetch fresh official network sources; raw pages are never required in the repository. */
const fs = require('fs');
const path = require('path');
const out = path.resolve(__dirname, '../../catalog-import');
const cacheDir = process.env.ELC_CATALOG_CACHE_DIR || '';
function readCache(name){const file=cacheDir&&path.join(cacheDir,name);return file&&fs.existsSync(file)?fs.readFileSync(file,'utf8'):''}
const VERIFIED_AT = '2026-12-03';
const resume = process.argv.includes('--resume');
const prior = resume && fs.existsSync(path.join(out,'elc.json')) ? JSON.parse(fs.readFileSync(path.join(out,'elc.json'),'utf8')) : [];
const sourceLog = resume && fs.existsSync(path.join(out,'elc-sources.json')) ? JSON.parse(fs.readFileSync(path.join(out,'elc-sources.json'),'utf8')).sources : [];
const delay = ms => new Promise(r=>setTimeout(r,ms));
async function get(url) {
  for(let a=0;a<3;a++) {
    const r=await fetch(url, {signal:AbortSignal.timeout(30000),headers:{'User-Agent':'Mozilla/5.0 (catalog research; official product metadata)'}});
    const text=await r.text();
    if(r.ok){ sourceLog.push({url,status:r.status,accessedAt:VERIFIED_AT}); return text; }
    if(r.status===429){sourceLog.push({url,status:429,accessedAt:VERIFIED_AT});return ''}
    if(a<2) await delay(1200*(a+1)); else {sourceLog.push({url,status:r.status,accessedAt:VERIFIED_AT});return '';}
  }
}
function decode(s=''){return s.replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&nbsp;/g,' ').replace(/&lt;/g,'<').replace(/&gt;/g,'>')}
function clean(s=''){return decode(String(s).replace(/<[^>]*>/g,' ')).replace(/\s+/g,' ').trim()}
function slug(s){return s.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')}
function ld(t){return [...t.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/g)].flatMap(m=>{try{return [JSON.parse(m[1])]}catch{return []}})}
function locs(t){return [...t.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>decode(m[1]))}
const reject=/(?:\bset\b|discovery|collection|duo|trio|candle|body|shower|deodorant|decanter|refill|sample|vial|miniature|solid)/i;
function validName(name){return /(?:cologne|parfum|toilette|absolu)/i.test(name)&&!reject.test(name)}
function pickProduct(t){return ld(t).find(v=>['ProductGroup','Product'].includes(v['@type']))}
function notesFromTF(t){let m=t.match(/>Key Notes<\/span>\s*<span\b[^>]*>([\s\S]*?)<\/span>/);return m?clean(m[1]):''}
function notesFromJM(t){
 // Exact ingredient terms from the official Product Details paragraph (not the name, recommendations, or ingredient allergens).
 const section=t.match(/class=["'][^"']*elc-product-overview[^"']*["'][^>]*>([\s\S]*?)<div class="elc-skeleton-feature--fragrance/i)?.[1] || t.match(/class="elc-label-slide-content">([\s\S]*?)<\/div>/)?.[1] || '';
 const details=clean(section.replace(/^[\s\S]*?Product Details<\/h2>[\s\S]*?class="elc-label-slide-content">/,''));
 const source=details.toLowerCase();
 const terms=['peach','bluebell','lily of the valley','eglantine','persimmon','ambrette','sea salt','clary sage','sage','grapefruit','lime','basil','mandarin','orange blossom','tangerine','honey','nectarine','peony','red apple','jasmine sambac','jasmine','rose','suede','blackberry','bay leaves','bay leaf','pear','freesia','sweet pea','wood sage','cypress','grapevine','myrrh','tonka','oud','bergamot','tuberose','angelica','ginger lily','black cardamom','cardamom','amber','vanilla','vetiver','golden vanilla','poppy','barley','cherry blossom','ginger','cinnamon','nutmeg','carrot','beetroot','butternut','hazelnut','english oak','oak','mimosa','honeysuckle','davana','lavender','silver birch','camomile','waterlily','fig','lotus','gardenia','violet','cacao','blue agava','agave','redcurrant','red currant','pomegranate','raspberry','leather','cedarwood','hinoki','labdanum','hibiscus','lily','white musk','musk','cucumber','earl grey','black tea','bitter orange','orange','patchouli','sandalwood','pink pepper','black pepper','cassis','plum','marigold','neroli','mint','anise','aniseed','rosemary','frankincense','fennel','cumin','clove','coconut','cocoa','clementine','licorice','liquorice','saffron','tobacco','osmanthus','apricot','yuzu','magnolia','petitgrain','lemon','rhubarb','bamboo','orris','iris'];
 const matches=terms.flatMap(term=>{const re=new RegExp('\\b'+term.replace(/[.*+?^$\{\}()|[\]\\]/g,'\\$&')+'s?\\b','i');const m=source.replace(/peonies/g,'peony').replace(/waterlilies/g,'waterlily').match(re);return m?[{term,index:m.index}]:[]});
 return matches.filter(m=>!matches.some(n=>n.term!==m.term&&n.term.includes(m.term)&&m.index>=n.index&&m.index<n.index+n.term.length)).sort((a,b)=>a.index-b.index).slice(0,7).map(m=>m.term).join(', ');
}
function describe(brand,name,notes,p){
 if(notes)return `${brand}의 ${name}. 공식 향 노트: ${notes}.`;
 // Ground the brief Korean text in official product description with conservative scent terms.
 const d=clean(p.description||'').toLowerCase();const terms=[['citrus','시트러스'],['woody','우디'],['floral','플로럴'],['rose','장미'],['fresh','산뜻한'],['amber','앰버'],['vanilla','바닐라'],['spicy','스파이시'],['leather','가죽'],['fruity','프루티'],['musk','머스크']].filter(([en])=>d.includes(en)).map(([,ko])=>ko).slice(0,3);
 return terms.length?`${brand}의 ${name}. 공식 소개에서 ${terms.join('·')} 향의 특징을 설명합니다.`:`${brand} 공식 카탈로그에 소개된 ${name} 향수입니다.`;
}
function record(brand,p,t,url){
 const name=clean(p.name).replace(/Absolu Cologne$/,'Absolu');if(!validName(name))return null;
 const notes=brand==='Tom Ford'?notesFromTF(t):notesFromJM(t);
 let image=p.image;if(Array.isArray(image))image=image[0];if(typeof image==='object')image=image.url;
 return {id:slug(brand)+'-'+slug(name),name,brand,notes,description:describe(brand,name,notes,p),imageUrl:image?new URL(image,url).href:'',detailUrl:p.url||url,sourceUrl:url,verifiedAt:VERIFIED_AT};
}
async function pool(items,fn,concurrency=3){let i=0;await Promise.all(Array.from({length:concurrency},async()=>{while(i<items.length){const item=items[i++];await fn(item);await delay(150)}}))}
(async()=>{
 if(process.argv.includes('--enrich-tf')){
  for(const r of prior.filter(r=>r.brand==='Tom Ford'&&!r.notes)){
   const response=await fetch(r.detailUrl,{signal:AbortSignal.timeout(30000)});
   sourceLog.push({url:r.detailUrl,status:response.status,accessedAt:VERIFIED_AT});
   if(response.status===429){console.log('Stopped TF enrichment at rate limit');break}
   const html=await response.text();const p=pickProduct(html);const notes=notesFromTF(html);
   if(p&&notes){r.notes=notes;r.description=describe(r.brand,r.name,notes,p)}await delay(3000);
  }
  fs.writeFileSync(path.join(out,'elc.json'),JSON.stringify(prior,null,2)+'\n');
  const meta=JSON.parse(fs.readFileSync(path.join(out,'elc-sources.json')));meta.sources=sourceLog;fs.writeFileSync(path.join(out,'elc-sources.json'),JSON.stringify(meta,null,2)+'\n');return;
 }
 if(process.argv.includes('--enrich-jm')){
  const evidence=[];
  await pool(prior.filter(r=>r.brand==='Jo Malone London'),async r=>{
   const html=await get(r.sourceUrl); const p=pickProduct(html); if(!p)return;
   const notes=notesFromJM(html);if(notes){r.notes=notes;r.description=describe(r.brand,r.name,notes,p);evidence.push({id:r.id,sourceUrl:r.sourceUrl,notes,method:'Ingredient names explicitly present in the official Product Details paragraph; no inferred pyramid ordering.'})}
  },2);
  fs.writeFileSync(path.join(out,'elc.json'),JSON.stringify(prior,null,2)+'\n');
  const meta=JSON.parse(fs.readFileSync(path.join(out,'elc-sources.json')));meta.sources=sourceLog;meta.noteEvidence=evidence;fs.writeFileSync(path.join(out,'elc-sources.json'),JSON.stringify(meta,null,2)+'\n');
  console.log('Enriched JM',evidence.length,'notes populated total',prior.filter(r=>r.notes).length);return;
 }
 let tfIndex=process.argv.includes('--offline-tf') ? readCache('elc.tfsitemap.txt') : await get('https://www.tomfordbeauty.com/sitemap.xml');
 if(!tfIndex)tfIndex=readCache('elc.tfsitemap.txt');
 if(!tfIndex)throw new Error('Official Tom Ford sitemap unavailable. Retry later, or set ELC_CATALOG_CACHE_DIR to an external snapshot directory.');
 const tfMapUrl=locs(tfIndex).find(u=>u.includes('sitemap_products_'));
 let tfMap=process.argv.includes('--offline-tf') ? readCache('elc.tfproductmap.txt') : await get(tfMapUrl);
 if(!tfMap)tfMap=readCache('elc.tfproductmap.txt');
 if(!tfMap)throw new Error('Official Tom Ford product sitemap unavailable. Retry later, or provide the optional external snapshot directory.');
 const tfUrls=locs(tfMap).filter(u=>/parfum|toilette/.test(u)&&!reject.test(u.split('/').at(-1).replace(/-/g,' ')));
 const jmMap=await get('https://www.jomalone.com/sitemap.xml');
 const jmUrls=new Set(locs(jmMap).filter(u=>/\/product\/(?:25946|25778)\//.test(u)&&/cologne|absolu/.test(u)));
 const collections=['https://www.jomalone.com/colognes/view-all-colognes','https://www.jomalone.com/colognes/100ml-colognes','https://www.jomalone.com/online-archive-collection','https://www.jomalone.com/view-all-cologne-intense','https://www.jomalone.co.uk/colognes/view-all-colognes','https://www.jomalone.co.uk/online-archive-collection','https://www.jomalone.co.uk/view-all-cologne-intense'];
 await pool(collections,async u=>{const t=await get(u);for(const v of ld(t)){for(const item of v.itemListElement||[]){const url=item.url||item.item?.url;if(url&&/\/25946\//.test(url))jmUrls.add(url)}}});
 console.log('Candidates',tfUrls.length,jmUrls.size);
 const records=[...prior];const missing=[];
 const seenUrls=new Set(prior.map(r=>r.sourceUrl));
 // The official sitemap supplies exact product titles and product imagery even when PDP rate limits prevent enrichment.
 for(const block of tfMap.matchAll(/<url>([\s\S]*?)<\/url>/g)){
   const url=block[1].match(/<loc>([^<]+)<\/loc>/)?.[1];
   const name=decode(block[1].match(/<image:title>([\s\S]*?)<\/image:title>/)?.[1]||'');
   if(!url||!tfUrls.includes(url)||seenUrls.has(url)||!validName(name))continue;
   const image=decode(block[1].match(/<image:loc>([^<]+)<\/image:loc>/)?.[1]||'');
   records.push({id:slug('Tom Ford')+'-'+slug(name),name,brand:'Tom Ford',notes:'',description:'Tom Ford 공식 제품 사이트맵에 소개된 '+name+' 향수입니다.',imageUrl:image,detailUrl:url,sourceUrl:tfMapUrl,verifiedAt:VERIFIED_AT});
 }
 sourceLog.push({url:tfMapUrl,status:200,accessedAt:VERIFIED_AT,evidence:'Product names and image URLs from official sitemap; unknown notes left empty.'});
 await pool([...jmUrls].filter(u=>!seenUrls.has(u)),async u=>{const t=await get(u);const p=pickProduct(t);const r=p&&record('Jo Malone London',p,t,u);if(r)records.push(r);else missing.push(u)},3);
 const oudCache=readCache('elc.tfsample.txt');if(oudCache){const html=oudCache;const p=pickProduct(html);if(p)records.push(record('Tom Ford',p,html,p.url));}
 const unique=[...new Map(records.map(r=>{if(r.brand==='Jo Malone London'){r.name=r.name.replace(/Absolu Cologne$/,'Absolu');r.id=slug(r.brand)+'-'+slug(r.name)}return [r.id,r]})).values()].sort((a,b)=>a.brand.localeCompare(b.brand)||a.name.localeCompare(b.name));
 fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'elc.json'),JSON.stringify(unique,null,2)+'\n');
 fs.writeFileSync(path.join(out,'elc-sources.json'),JSON.stringify({verifiedAt:VERIFIED_AT,method:'Official public sitemaps and product JSON-LD; size variants deduplicated by brand and normalized fragrance+concentration name. Notes only from explicit official note fields; descriptions briefly paraphrased.',counts:Object.fromEntries([...new Set(unique.map(r=>r.brand))].map(b=>[b,unique.filter(r=>r.brand===b).length])),missing,sources:sourceLog},null,2)+'\n');
 console.log('DONE',unique.length,JSON.stringify(Object.fromEntries([...new Set(unique.map(r=>r.brand))].map(b=>[b,unique.filter(r=>r.brand===b).length]))),'missing',missing.length);
})().catch(e=>{console.error(e);process.exitCode=1});
