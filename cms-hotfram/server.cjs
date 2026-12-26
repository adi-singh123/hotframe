const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const store = require('./store.cjs');
const {cleanSeo,cleanSiteSeo} = require('./seo-validation.cjs');
const password = process.env.ADMIN_PASSWORD;
const hosted = Boolean(process.env.VERCEL);
const localOnly = !password && !hosted;
const hash = crypto.scryptSync(password || crypto.randomBytes(32).toString('hex'), 'hotfram-admin', 32);
const tokenHash = token => crypto.createHash('sha256').update(token).digest('hex');
const attempts = new Map();
const production = process.env.NODE_ENV === 'production';
const root = path.resolve(__dirname, '..');
function send(res, status, body, type='application/json') { res.writeHead(status, {'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'same-origin'}); res.end(type==='application/json' ? JSON.stringify(body) : body); }
function body(req, limit=1024*1024) { return new Promise((resolve,reject)=>{ let size=0; const chunks=[]; req.on('data',chunk=>{size+=chunk.length;if(size>limit){reject(new Error('Request too large'));req.destroy();}else chunks.push(chunk);}); req.on('end',()=>resolve(Buffer.concat(chunks))); req.on('error',reject); }); }
async function session(req) { const token=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('hotfram_session='))?.slice(16); if(!token||!/^[a-f0-9]{64}$/.test(token))return null; const id=tokenHash(token), record=await store.get('adminSessions',id);if(record && record.expires>Date.now())return token;if(record)await store.delete('adminSessions',id);return null; }
function validText(value,max=200) { return typeof value==='string' && value.trim().length>0 && value.length<=max && !/[<>\x00-\x08\x0b\x0c\x0e-\x1f]/.test(value); }
function validImage(value) { return typeof value==='string' && (value==='' || /^\/(uploads|media)\/[a-zA-Z0-9-]+\.(png|jpg|webp)$/.test(value) || value==='/fallback%20image.png'); }
function validVideo(value) { return typeof value==='string' && (value==='' || /^\/media\/[a-zA-Z0-9-]+\.(mp4|webm)$/.test(value)); }
async function validate(collection, data) {
 if(collection==='frames') {
  if(!validText(data.model,80)||!['car','money','other'].includes(data.category)||!Number.isSafeInteger(data.priceAmount)||data.priceAmount<1||data.priceAmount>10000000) throw new Error('Enter a name, category and valid price.');
  if(!validImage(data.imageUrl||'')||!Array.isArray(data.imageUrls)||data.imageUrls.length>12||!data.imageUrls.every(validImage)) throw new Error('Use uploaded image paths.');
  if(!Array.isArray(data.highlights)||data.highlights.length>30||!data.highlights.every(x=>validText(x.label,80)&&validText(x.value,300))) throw new Error('Invalid product highlights.');
  return {seo:cleanSeo(data.seo),model:data.model.trim(),category:data.category.trim(),priceAmount:data.priceAmount,price:'₹'+data.priceAmount.toLocaleString('en-IN'),imageUrl:data.imageUrl||'',imageUrls:data.imageUrls,highlights:data.highlights,published:data.published===true};
 }
 if(collection==='stories') { if(!validText(data.title,160)||!validText(data.category,80)||!validText(data.label,80)||(data.body && !validText(data.body,20000))||!validImage(data.imageUrl||'')) throw new Error('Check the story title, category, label, content and image.'); return {seo:cleanSeo(data.seo),title:data.title.trim(),category:data.category.trim(),label:data.label.trim(),body:data.body||'',imageUrl:data.imageUrl||'',published:data.published===true}; }
 if(collection==='pages') {
  if(!validText(data.title,120)||!validText(data.intro,1000)||!Array.isArray(data.sections)||data.sections.length>30||!data.sections.every(x=>validText(x.title,120)&&validText(x.text,3000))) throw new Error('Complete the page title, introduction and sections.');
  return {seo:cleanSeo(data.seo),title:data.title.trim(),intro:data.intro.trim(),sections:data.sections,published:data.published===true};
 }
 if(collection==='settings') {
  const previous=await store.get('settings','site')||{};
  if(!validImage(data.heroImage||'')||!validVideo(data.heroVideo||'')) throw new Error('Use uploaded hero media.');
  const slides=data.heroSlides||[];const interval=Number(data.heroInterval||5);
  if(!Array.isArray(slides)||slides.length>12||!slides.every(x=>x && ['image','video'].includes(x.type) && x.src && (x.type==='image'?validImage(x.src):validVideo(x.src)) && validText(x.alt,200))) throw new Error('Complete each banner slide.');
  if(!Number.isInteger(interval)||interval<2||interval>30) throw new Error('Choose an interval from 2 to 30 seconds.');
  if(!validText(data.brandName,100)||!validText(data.footerDescription,300)||!validImage(data.logoUrl||'')||(data.supportEmail && (typeof data.supportEmail!=='string'||data.supportEmail.length>254||!/^[^\\s@<>]+@[^\\s@<>]+\\.[^\\s@<>]+$/.test(data.supportEmail)))) throw new Error('Check the site name, footer, logo and support email.');
  const homeCopy=data.homeCopy||previous.homeCopy;
  if(homeCopy && !['quickTitle','quickDescription','priceTitle','storyEyebrow','storyTitle','storyDescription'].every(key=>validText(homeCopy[key],300)))throw new Error('Complete the homepage headings and descriptions.');
  return {...previous,seo:data.seo?cleanSiteSeo(data.seo):previous.seo,homeCopy,brandName:data.brandName.trim(),footerDescription:data.footerDescription.trim(),supportEmail:data.supportEmail||'',logoUrl:data.logoUrl||'',heroImage:data.heroImage||'',heroVideo:data.heroVideo||'',heroSlides:slides,heroInterval:interval};
 }
 throw new Error('Unsupported collection.');
}
async function saveMediaUpload(type,bytes){
 if(type==='video'){
  let ext='';if(bytes.length>=12&&bytes.toString('ascii',4,8)==='ftyp')ext='mp4';
  else if(bytes.length>=4&&bytes.subarray(0,4).equals(Buffer.from([0x1a,0x45,0xdf,0xa3])))ext='webm';
  if(!ext)throw new Error('Upload an MP4 or WebM video.');
  const name=crypto.randomUUID()+'.'+ext;await store.putMedia(name,ext==='mp4'?'video/mp4':'video/webm',bytes);return {url:'/media/'+name};
 }
 const sharp=require('sharp');let compressed;
 try{
  for(const [width,height,quality] of [[1600,2000,82],[1600,2000,68],[1400,1750,58],[1100,1375,50],[800,1000,42]]){
   compressed=await sharp(bytes,{limitInputPixels:40000000}).rotate().resize({width,height,fit:'inside',withoutEnlargement:true}).webp({quality}).toBuffer();
   if(compressed.length<=2*1024*1024)break;
  }
  if(!compressed||compressed.length>2*1024*1024)throw new Error();
 }catch{throw new Error('Choose a valid image under 32 MB and 40 megapixels.');}
 const name=crypto.randomUUID()+'.webp';await store.putMedia(name,'image/webp',compressed);
 return {url:'/media/'+name,originalBytes:bytes.length,storedBytes:compressed.length};
}
async function handler(req,res){
 try {
  if(hosted && !password)return send(res,503,{error:'CMS administrator configuration is required.'});
  if (localOnly && (!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress) || !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(req.headers.host||''))) return send(res,403,{error:'Local access only.'});
  const url=new URL(req.url,'http://localhost'); const pathname=url.pathname;
  if(req.method==='GET' && ['/', '/cms-client.js', '/style.css'].includes(pathname)) { const file=pathname==='/'?'index.html':pathname.slice(1); const types={'index.html':'text/html; charset=utf-8','cms-client.js':'text/javascript; charset=utf-8','style.css':'text/css; charset=utf-8'}; return send(res,200,fs.readFileSync(path.join(__dirname,file)),types[file]); }
  const media=pathname.match(/^\/media\/([a-zA-Z0-9-]+\.(png|jpg|webp|mp4|webm))$/);
  if(req.method==='GET' && media) {
   const info=await store.mediaInfo(media[1]);if(!info)return send(res,404,{error:'Media not found.'});
   return require('./serve-db-media.cjs')(req,res,media[1],info,store);
  }
  if(!pathname.startsWith('/api/')) return send(res,404,{error:'Not found'});
  if(req.method!=='GET' && req.headers.origin && new URL(req.headers.origin).host!==req.headers.host) return send(res,403,{error:'Invalid origin'});
  if(pathname==='/api/login' && req.method==='POST') {
   const ip=hosted?(req.headers['x-real-ip']||req.socket.remoteAddress):req.socket.remoteAddress;
   const rateId='attempt-'+tokenHash(String(ip||'unknown'));let record;
   if(hosted){if(await store.consumeAdminAttempt(rateId,Date.now())>10)return send(res,429,{error:'Too many attempts. Try again in 10 minutes.'});}
   else {record=attempts.get(ip)||{count:0,until:Date.now()+600000};if(record.until<Date.now()){record.count=0;record.until=Date.now()+600000;}if(record.count>=10)return send(res,429,{error:'Too many attempts. Try again in 10 minutes.'});}
   const input=JSON.parse((await body(req,4096)).toString()); const candidate=crypto.scryptSync(String(input.password||''),'hotfram-admin',32);
   if(!crypto.timingSafeEqual(hash,candidate)){if(record){record.count++;attempts.set(ip,record);}return send(res,401,{error:'Invalid password.'});}
   if(hosted)await store.delete('adminSessions',rateId);else attempts.delete(ip);const token=crypto.randomBytes(32).toString('hex');await store.put('adminSessions',tokenHash(token),{expires:Date.now()+8*3600000});
   res.setHeader('Set-Cookie',`hotfram_session=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800${production?'; Secure':''}`);return send(res,200,{ok:true});
  }
  const token=localOnly ? 'local' : await session(req); if(!token) return send(res,401,{error:'Sign in required.'});
  if(pathname==='/api/logout' && req.method==='POST') {if(!localOnly)await store.delete('adminSessions',tokenHash(token));res.setHeader('Set-Cookie','hotfram_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0');return send(res,200,{ok:true});}
  if(pathname==='/api/session' && req.method==='GET') return send(res,200,{ok:true,localOnly});
  const part=pathname.match(/^\/api\/upload-part\/([a-f0-9-]{36})\/(\d{1,2})$/);
  if(part && req.method==='POST'){
   const index=Number(part[2]);if(index>=50)return send(res,400,{error:'Too many upload parts.'});
   const bytes=await body(req,1024*1024);if(!bytes.length)return send(res,400,{error:'Empty upload part.'});
   await store.saveUploadPart(part[1],index,bytes);return send(res,200,{ok:true});
  }
  if(pathname==='/api/upload-complete' && req.method==='POST'){
   const input=JSON.parse((await body(req,4096)).toString());
   if(!/^[a-f0-9-]{36}$/.test(input.id||'')||!['image','video'].includes(input.type)||!Number.isInteger(input.count)||input.count<1||input.count>50)return send(res,400,{error:'Invalid upload.'});
   const parts=await store.readUploadParts(input.id);
   if(parts.length!==input.count||parts.some((p,i)=>p.part!==i))return send(res,400,{error:'Upload parts are missing.'});
   const bytes=Buffer.concat(parts.map(p=>p.bytes));const limit=input.type==='video'?50*1024*1024:32*1024*1024;
   if(bytes.length>limit)return send(res,400,{error:'Upload exceeds the size limit.'});
   const result=await saveMediaUpload(input.type,bytes);await store.deleteUploadParts(input.id);return send(res,200,result);
  }
  if(['/api/upload','/api/upload-video'].includes(pathname) && req.method==='POST'){
   const type=pathname==='/api/upload-video'?'video':'image';
   const bytes=await body(req,(type==='video'?50:32)*1024*1024);
   return send(res,200,await saveMediaUpload(type,bytes));
  }
  const match=pathname.match(/^\/api\/records\/(frames|stories|settings|orders|pages|users)(?:\/([a-zA-Z0-9-]+))?$/);
  if(!match) return send(res,404,{error:'Not found'});
  const [,collection,id]=match;
  if(collection==='users') {
   if(req.method!=='GET')return send(res,405,{error:'Customer records are read only.'});
   const summary=u=>({id:u.id,name:u.name||'',email:u.email||''});
   if(id){
    const user=await store.get('users',id);
    if(!user)return send(res,404,{error:'Customer not found.'});
    return send(res,200,{...summary(user),phone:user.phone||'',address:user.address||'',pincode:user.pincode||''});
   }
   const users=await store.list('users');return send(res,200,users.map(summary));
  }
  if(collection==='pages' && id && !['about','contact','privacy-policy','terms','shipping-returns'].includes(id)) return send(res,403,{error:'Unsupported page.'});
  if(collection==='settings' && id && id!=='site') return send(res,403,{error:'Unsupported setting.'});
  if(req.method==='GET') {
   if(collection==='settings'){const site=await store.get('settings','site');if(!site)return send(res,200,id?null:[]);const defaults=require('./seo-templates.cjs');const editable={...site,seo:{...site.seo,templates:site.seo?.templates||defaults}};return send(res,200,id?editable:[editable]);}
   return send(res,200,id?await store.get(collection,id):await store.list(collection));
  }
  if(req.method==='DELETE' && id && ['frames','stories'].includes(collection)) {await store.delete(collection,id);return send(res,200,{ok:true});}
  if(req.method==='PUT' && id) {
   const data=JSON.parse((await body(req)).toString());
   if(collection==='pages' && !['about','contact','privacy-policy','terms','shipping-returns'].includes(id)) throw new Error('Unsupported page.');
   if(collection==='orders') {const order=await store.get(collection,id);if(!order || !['new','confirmed','shipped','cancelled'].includes(data.status)) throw new Error('Invalid order status.');await store.put(collection,id,{...order,status:data.status});}
   else { const clean=await validate(collection,data); if(collection==='frames' && (await store.list('frames')).some(x=>x.id!==id && x.model.toLowerCase()===clean.model.toLowerCase())) throw new Error('Frame name already exists.'); await store.put(collection,id,clean); }
   return send(res,200,{ok:true});
  }
  return send(res,405,{error:'Method not allowed'});
 } catch(error) { if(!res.headersSent && !res.destroyed) send(res,400,{error:error.message||'Request failed'}); }
}
module.exports=handler;
if(require.main===module)http.createServer(handler).listen(Number(process.env.PORT||3001),localOnly ? '127.0.0.1' : (process.env.HOST||'127.0.0.1'),()=>console.log('CMS listening on port '+(process.env.PORT||3001)));



