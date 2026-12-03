/* Official public catalog importer. Run from project root: node scripts/catalog-import/niche.cjs
 * No credentials, inferred perfume names, or size-only variants are used.
 * Aesop is a hand-transcribed 2026-12-03 official-page snapshot because direct
 * HTTP requests receive Cloudflare 403. Each row retains the exact official PDP.
 */
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '../..');
const DATE = '2026-12-03';
const out = [], sources = [], failures = [];
const slug = s => s.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const clean = s => String(s||'').replace(/<[^>]*>/g,' ').replace(/\\u003cbr\\u003e/g,' ').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/\s+/g,' ').trim();
const sleep = ms => new Promise(r=>setTimeout(r,ms));
async function html(url) {
  for(let attempt=0;attempt<5;attempt++) {
    const r = await fetch(url, {signal:AbortSignal.timeout(30000)});
    const t = await r.text();
    if(r.ok && t.length>1000 && !t.includes('local_rate_limited')) return t;
    if(attempt===4) throw new Error(`HTTP ${r.status}: ${url}`);
    await sleep(1500*(attempt+1));
  }
}
function ld(t) {return [...t.matchAll(/<script[^>]+type=['"]application\/ld\+json['"][^>]*>([\s\S]*?)<\/script>/g)].flatMap(x=>{try{return [JSON.parse(x[1])]}catch{return []}});}
function add(brand,name,notes,imageUrl,url,sourceUrl,description,family=[]) {
  name=clean(name); const id=slug(brand)+'-'+slug(name);
  if(out.some(x=>x.id===id))return;
  notes=clean(notes); while(notes.length>250)notes=notes.split(', ').slice(0,-1).join(', ');
  description=description||`${brand} 공식 카탈로그에 수록된 향수입니다.`;
  if(description.length>200)description=notes?`공식 주요 향조: ${notes.split(', ').slice(0,6).join(', ')}.`:`${brand} 공식 카탈로그에 수록된 향수입니다.`;
  out.push({id,name,brand,notes,description,imageUrl:imageUrl||'',detailUrl:url,sourceUrl:sourceUrl||url,verifiedAt:DATE,family});
}
async function byredo() {
  for(let page=1;page<=10;page++) {
    const url='https://www.byredo.com/us_en/c/perfume'+(page>1?'?page='+page:'');
    const t=await html(url); const p=JSON.parse(t.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/)[1]).props.pageProps;
    const records=p.packedKlevuResult.queryResults[0].records;
    sources.push({brand:'Byredo',url,method:'Official rendered Next.js public catalog records; top_note/heart_note/base_note, imageUrl, product type',records:records.length});
    for(const r of records) {
      const type=r.product_type_level_2;
      if(!['Eau de Parfum','Absolu de Parfum','Perfume extract'].includes(type))continue;
      if(/holiday|selection|necessaire|miniature|collection set|travel/i.test(r.url+' '+r.name))continue;
      const name=r.name.toLowerCase().endsWith(type.toLowerCase())?r.name:r.name+' '+type;
      const notes=[...new Set([r.top_note,r.heart_note,r.base_note].filter(Boolean).join(',').split(',').map(clean).filter(Boolean))].join(', ');
      add('Byredo',name,notes,r.imageUrl,r.url,url,notes?`공식 향조: ${notes}.`:'바이레도 공식 향수 컬렉션의 제품입니다.',r.olfactory?[r.olfactory.toLowerCase()]:[]);
    }
    if(!p.hasNextPage)break;
  }
}
async function diptyque() {
  for(const category of ['eaux-de-parfum','eaux-de-toilette','les-essences-de-diptyque']) {
    const url='https://diptyqueparis.com/en-eu/collections/'+category;
    const t=await html(url), d=ld(t).find(x=>x['@type']==='ItemList');
    if(!d?.itemListElement)throw new Error('Diptyque ItemList missing: '+url);
    sources.push({brand:'Diptyque',url,method:'Official collection JSON-LD ItemList Product name/image/url/description; same scent/concentration deduplicated',records:d.itemListElement.length});
    for(const {item:r} of d.itemListElement) {
      if(/set|large format|holiday/i.test(r.name))continue;
      const intro=clean(r.description).split(/[.!?]/)[0];
      // Keep only concise ingredient-like introductions, never guess from a name.
      const notes=intro.length<=60 && !/\b(like|the|a |an |and |with|its|this|scent|fragrance|tribute|collection|journey|perfume|invitation|discover|inspired)\b/i.test(intro)?intro:'';
      add('Diptyque',r.name,notes,r.image,r.url,url,notes?`공식 소개의 중심 향조는 ${notes}입니다.`:'딥티크 공식 향수 컬렉션의 제품입니다.');
    }
  }
}
const noteTerms=['bergamot','cardamom','iris','violet','sandalwood','cedarwood','cedar','musk','musks','ambrox','ambroxan','jasmine','patchouli','orange blossom','neroli','rose','vetiver','vanilla','tonka','black tea','fig','cistus','cumin','incense','labdanum','leather','tobacco','lavender','eucalyptus','petitgrain','orange flower','ambrette','osmanthus','tuberose','ylang ylang','oakmoss','grapefruit','black pepper','pink pepper','coriander','coconut','gaiac','guaiac','saffron','agarwood','benzoin'];
async function lelabo() {
  const sitemap='https://www.lelabofragrances.com/sitemap_en1.xml';
  const t=await (await fetch(sitemap)).text();
  const urls=[...t.matchAll(/<loc>(.*?)<\/loc>/g)].map(x=>x[1]).filter(x=>/^https:\/\/www\.lelabofragrances\.com\/[^/]+-\d+\.html$/.test(x)||/eau-de-parfum(?:\.html)?$/.test(x));
  sources.push({brand:'Le Labo',url:sitemap,method:'Official sitemap discovers PDPs; accept only JSON-LD ProductGroup with Eau de Parfum; body/home/sample/travel variants excluded',candidates:urls.length});
  let next=0,done=0;
  async function worker() {while(next<urls.length) {
    const url=urls[next++];
    try {
      const page=await html(url), d=ld(page).find(x=>x['@type']==='ProductGroup');
      if(!d || !/\|\s*Eau de Parfum$/i.test(d.name))continue;
      if(/sample|discovery|travel|refill|set|body|hair|shower|lotion|cream/i.test(d.name+' '+url))continue;
      const name=clean(d.name.replace(/^Le Labo Fragrances\s*/i,'').replace(/\s*\|\s*/,' '));
      const scentName=name.replace(/ Eau de Parfum$/i,'');
      const desc=clean(d.description).replaceAll(scentName,'');
      const notes=noteTerms.filter(word=>new RegExp('\\b'+word+'\\b','i').test(desc)).slice(0,10).join(', ');
      add('Le Labo',name,notes,d.hasVariant?.[0]?.image||'',d.url||url,url,notes?`공식 설명에서 ${notes} 향조를 소개합니다.`:'르 라보의 오 드 퍼퓸입니다.');
    } catch(e) {failures.push({brand:'Le Labo',url,error:e.message});}
    finally {if(++done%40===0)console.log('Le Labo pages',done,'/',urls.length);}
  }}
  await Promise.all([worker(),worker(),worker()]);
}
// Each record was verified on this exact official Aesop PDP via web retrieval.
const aesopRows=[
 ['Entirely Aurner','entirely-aurner-eau-de-parfum','FR38','Roman Chamomile, Magnolia Leaf, Sandalwood','c168727f','Entirely_Aurner','50'],
 ['Silently, Hwyl','silently--hwyl-eau-de-parfum','FR43','Cypress, Frankincense, Vetiver','997aeef2','Silently_Hwyl','50'],
 ['Eternal Karst','eternal-karst-eau-de-parfum','FR45','Juniper, Cumin, Sandalwood','9d0fe2c7','Eternal_Karst','100'],
 ['Evoking Eidesis','evoking-eidesis-eau-de-parfum','FR37','Petitgrain, Cumin, Sandalwood','1d3a4a39','Evoking_Eidesis','50'],
 ['Tacit Truths','tacit-truths-eau-de-parfum','FR41','Yuzu, Vetiver Heart, Basil','0a113551','Tacit_Truths','50'],
 ['Marrakech Intense','marrakech-intense-eau-de-parfum','FR39','Bergamot, Rose, Sandalwood','d59f63b2','Marrakech_Intense','50'],
 ['Unforeseen Aer','fresh/unforeseen-aer-eau-de-parfum','FR44','Petitgrain, Eucalyptus, Geranium','597a6c59','Unforeseen_Aer','50'],
 ['Above Us, Steorra','above-us--steorra-eau-de-parfum','FR34','Cardamom, Vanilla Bean, Frankincense','06ec43f6','Above_Us_Steorra','50'],
 ['Rōzu Arises','rozu-arises-eau-de-parfum','FR40','Rose, Shiso, Guaiacwood','ff4d77ce','Rozu_Arises','50'],
 ['Seeking Virēre','seeking-virere-eau-de-parfum','FR42','Bergamot, Green Tea, Cedar','5d458d19','Seeking_Virere','50'],
 ['Journey to Ouranon','journey-to-ouranon-eau-de-parfum','FR36','Petitgrain, Hay, Myrrh','bd6f9dc9','Journey_to_Ouranon','50']
];
function aesop() {
  for(const [name,handle,code,notes,hash,img,size] of aesopRows) {
    const url=`https://www.aesop.com/fragrance/${handle}/${code}.html`;
    const image=`https://www.aesop.com/dw/image/v2/AANG_PRD/on/demandware.static/-/Sites-aesop-us-master-catalog/default/dw${hash}/images/products/${code}/Aesop_Fragrance_${img}_Eau_de_Parfum_${size}mL_NGL_Front_1_2000x2000px.webp?bgcolor=fffef2&q=70&sfrm=png&sw=430`;
    add('Aesop',name+' Eau de Parfum',notes,image,url,url,`공식 주요 향조는 ${notes}입니다.`);
    sources.push({brand:'Aesop',url,method:'2026-12-03 hand-verified official PDP snapshot (direct HTTP Cloudflare 403); official category and PDP key notes + official image link',verifiedAt:DATE});
  }
}
// Verified official collection links / PDP snapshots retained when Diptyque's
// live collection endpoint returns 429. Blank notes/images mean unavailable.
const diptyqueRows=[
 ['Do Son - Eau de parfum','do-son-eau-de-parfum-dosonp75cv1'],
 ['Fleur de Peau - Eau de parfum','fleur-de-peau-eau-de-parfum-fleurp75cv1'],
 ['Eau Rose - Eau de parfum','eau-de-parfum-eau-rose-75ml-rosep75c'],
 ['Philosykos - Eau de parfum','eau-de-parfum-philosykos-2'],
 ['Tam Dao - Eau de parfum','eau-de-parfum-tam-dao-2'],
 ['Orphéon - Eau de parfum','orpheon-eau-de-parfum-orphp75c'],
 ['Eau Rihla - Eau de parfum intense','eau-rihla-eau-de-parfum-meastp75c'],
 ['Eau des Sens - Eau de toilette','eau-des-sens-eau-de-toilette-sens100v2'],
 ['Eau Rose - Eau de toilette','eau-de-toilette-eau-rose-102'],
 ['Philosykos - Eau de toilette','eau-de-toilette-philosykos-100ml-1'],
 ["L'Eau Papier - Eau de toilette",'leau-papier-eau-de-toilette-papier100'],
 ['Lazulio - Eau de parfum','lazulio-eau-de-parfum-prem06100'],
 ['Do Son - Eau de toilette','eau-de-toilette-do-son-doson100v2','Tuberose, Orange blossom, Jasmine, Marine accord','diptyque-do-son-eau-de-toilette-100ml-doson100-1_694199fa-441a-43f4-9676-d5a6897f7fb5.jpg?v=1756926248'],
 ["L'Ombre dans l'Eau - Eau de toilette",'eau-de-toilette-ombre-dans-eau-ombre100v3','Rose, Blackcurrant buds, Petitgrain, Blackcurrant leaves','diptyque-l-ombre-dans-l-eau-eau-de-toilette-100ml-ombre100-1_baa5f0e8-8124-42b1-951e-4c19350a8aab.jpg?v=1756926421'],
 ['Tam Dao - Eau de toilette','eau-de-toilette-tam-dao-tamdao100v2','Sandalwood, Cedar, Cypress, Myrtle','diptyque-tam-dao-eau-de-toilette-TAMDAO100V2_front.webp?v=1759146802'],
 ['Lilyphéa - Eau de parfum','eau-de-parfum-lilyphea-lilyphea100','Cardamom, violet leaves, vanilla','diptyque-lilyphea-LILYPHEA100-front.webp?v=1761147490'],
 ['Corail Oscuro - Eau de parfum','eau-de-parfum-corail-oscuro-corail100','Mandarin, rose bourbon, salty mineral accord','diptyque-corail-oscuro_CORAIL100_front.webp?v=1761308090'],
 ['Lunamaris - Eau de parfum','eau-de-parfum-lunamaris-lunamar100','Pink peppercorn, incense, rockrose','diptyque-lunamaris_LUNAMAR100_front.webp?v=1761312061'],
 ['Rose Roche - Eau de parfum','eau-de-parfum-rose-roche-roseroc100','Lemon, centifolia rose, patchouli','diptyque-rose-roche_ROSEROC100_front.webp?v=1761313768'],
 ['Bois Corsé - Eau de parfum','eau-de-parfum-bois-corse-boiscor100','Café arabica, sandalwood, tonka bean','diptyque-bois-corse-BOISCOR100-front.webp?v=1761148913']
];
function diptyqueSnapshot() {
  for(const [name,handle,notes='',image=''] of diptyqueRows) {
    const url='https://diptyqueparis.com/en-be/products/'+handle;
    const supporting=notes?url:'https://diptyqueparis.com/en-eu/collections/eaux-de-parfum';
    add('Diptyque',name,notes,image?'https://diptyqueparis.com/cdn/shop/files/'+image+'&width=963':'',url,supporting,notes?`공식 주요 향조는 ${notes}입니다.`:'딥티크 공식 향수 컬렉션에 수록된 제품입니다.');
    sources.push({brand:'Diptyque',url:supporting,detailUrl:url,method:notes?'2026-12-03 official PDP and image-link verified snapshot':'2026-12-03 official collection refill list / linked product snapshot; note/image unavailable',verifiedAt:DATE});
  }
}
async function bdk() {
  // Ten distinct compositions, one concentration each; no size-only records.
  const handles=['gris-charnel','pas-ce-soir','rouge-smoking','bouquet-de-hongrie','312-saint-honore','nuit-de-sable','silver-ceremony','velvet-tonka','tubereuse-imperiale','creme-de-cuir'];
  for(const handle of handles) {
    const url='https://bdkparfums.com/en/products/'+handle;
    const t=await html(url), d=ld(t).find(x=>x['@type']==='ProductGroup');
    if(!d||!/^(Eau de Parfum|Absolu de Parfum)$/i.test(d.description))throw new Error('BDK perfume type not verified: '+url);
    const notes=[...t.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/g)].filter(x=>/Top notes|Heart notes|Base notes/i.test(x[1])).flatMap(x=>[...x[1].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/g)]).flatMap(x=>[...x[1].matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/g)].map(y=>clean(y[1]))).join(', ');
    add('BDK Parfums',d.name+' '+d.description,notes,d.hasVariant?.[0]?.image||'',d.url||url,url,notes?`공식 주요 향조는 ${notes}입니다.`:'BDK Parfums 공식 향수입니다.');
    sources.push({brand:'BDK Parfums',url,method:'Official PDP JSON-LD ProductGroup name/type/image and Top/Heart/Base notes specification table',verifiedAt:DATE});
  }
}
(async()=>{
  if(process.argv.includes('--snapshots-only')) {
    out.push(...JSON.parse(fs.readFileSync(path.join(ROOT,'catalog-import/niche.json'),'utf8')));
    const prior=JSON.parse(fs.readFileSync(path.join(ROOT,'catalog-import/niche-sources.json'),'utf8'));sources.push(...prior.sources);failures.push(...prior.failures);
  } else {
    await byredo(); console.log('Byredo',out.length);
    try {await diptyque();}catch(e){failures.push({brand:'Diptyque',error:e.message});}console.log('After Diptyque',out.length);
    await lelabo();
  }
  aesop(); diptyqueSnapshot();
  if(!process.argv.includes('--snapshots-only')||process.argv.includes('--add-bdk'))await bdk();
  out.sort((a,b)=>a.brand.localeCompare(b.brand)||a.name.localeCompare(b.name));
  const counts=Object.fromEntries([...new Set(out.map(x=>x.brand))].map(b=>[b,out.filter(x=>x.brand===b).length]));
  fs.mkdirSync(path.join(ROOT,'catalog-import'),{recursive:true});
  fs.writeFileSync(path.join(ROOT,'catalog-import/niche.json'),JSON.stringify(out,null,2)+'\n');
  const uniqueSources=[...new Map(sources.map(s=>[JSON.stringify(s),s])).values()];
  fs.writeFileSync(path.join(ROOT,'catalog-import/niche-sources.json'),JSON.stringify({verifiedAt:DATE,counts,total:out.length,sources:uniqueSources,failures,exclusions:['candles','home fragrance','body/hair products','discovery sets','gift sets','samples','travel sets','refills','size-only duplicates','packaging-only holiday variants'],notesPolicy:'Only explicit official scent notes/description terms; blank if unavailable. Le Labo notes are terms mentioned in its official fragrance description after removing the product name. No inferred product names.'},null,2)+'\n');
  console.log(JSON.stringify({counts,total:out.length,failures:failures.length},null,2));
})().catch(e=>{console.error(e);process.exitCode=1;});
