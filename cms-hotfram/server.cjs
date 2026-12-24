const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const store = require('./store.cjs');
const password = process.env.ADMIN_PASSWORD;
const localOnly = !password;
if (!localOnly && password.length < 16) throw new Error('ADMIN_PASSWORD must have at least 16 characters.');
const hash = crypto.scryptSync(password || crypto.randomBytes(32).toString('hex'), 'hotfram-admin', 32);
const sessions = new Map();
const attempts = new Map();
const production = process.env.NODE_ENV === 'production';
const root = path.resolve(__dirname, '..');
function send(res, status, body, type='application/json') { res.writeHead(status, {'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'same-origin'}); res.end(type==='application/json' ? JSON.stringify(body) : body); }
function body(req, limit=1024*1024) { return new Promise((resolve,reject)=>{ let size=0; const chunks=[]; req.on('data',chunk=>{size+=chunk.length;if(size>limit){reject(new Error('Request too large'));req.destroy();}else chunks.push(chunk);}); req.on('end',()=>resolve(Buffer.concat(chunks))); req.on('error',reject); }); }
function session(req) { const token=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('hotfram_session='))?.slice(16); const expiry=sessions.get(token); if(expiry && expiry>Date.now()) return token; if(token) sessions.delete(token); return null; }
function validText(value,max=200) { return typeof value==='string' && value.trim().length>0 && value.length<=max && !/[<>\x00-\x08\x0b\x0c\x0e-\x1f]/.test(value); }
function validImage(value) { return typeof value==='string' && (value==='' || /^\/(uploads|media)\/[a-zA-Z0-9-]+\.(png|jpg|webp)$/.test(value) || value==='/fallback%20image.png'); }
function validVideo(value) { return typeof value==='string' && (value==='' || /^\/media\/[a-zA-Z0-9-]+\.(mp4|webm)$/.test(value)); }
function validate(collection, data) {
 if(collection==='frames') {
  if(!validText(data.model,80)||!validText(data.category,80)||!Number.isSafeInteger(data.priceAmount)||data.priceAmount<1||data.priceAmount>10000000) throw new Error('Enter a name, category and valid price.');
  if(!validImage(data.imageUrl||'')||!Array.isArray(data.imageUrls)||data.imageUrls.length>12||!data.imageUrls.every(validImage)) throw new Error('Use uploaded image paths.');
  if(!Array.isArray(data.highlights)||data.highlights.length>30||!data.highlights.every(x=>validText(x.label,80)&&validText(x.value,300))) throw new Error('Invalid product highlights.');
  return {model:data.model.trim(),category:data.category.trim(),make:validText(data.make||'Frame',80)?data.make||'Frame':'Frame',priceAmount:data.priceAmount,price:'₹'+data.priceAmount.toLocaleString('en-IN'),imageUrl:data.imageUrl||'',imageUrls:data.imageUrls,highlights:data.highlights,published:data.published===true};
 }
 if(collection==='stories') { if(!validText(data.title,160)||!validText(data.category,80)||!validText(data.label,80)) throw new Error('Enter a title, category and label.'); return {title:data.title.trim(),category:data.category.trim(),label:data.label.trim(),published:data.published===true}; }
 if(collection==='settings') {
  const previous=store.get('settings','site')||{};
  if(!validImage(data.heroImage||'')||!validVideo(data.heroVideo||'')) throw new Error('Use uploaded hero media.');
  const slides=data.heroSlides||[];const interval=Number(data.heroInterval||5);
  if(!Array.isArray(slides)||slides.length>12||!slides.every(x=>x && ['image','video'].includes(x.type) && x.src && (x.type==='image'?validImage(x.src):validVideo(x.src)) && validText(x.alt,200))) throw new Error('Complete each banner slide.');
  if(!Number.isInteger(interval)||interval<2||interval>30) throw new Error('Choose an interval from 2 to 30 seconds.');
  return {...previous,heroImage:data.heroImage||'',heroVideo:data.heroVideo||'',heroSlides:slides,heroInterval:interval};
 }
 throw new Error('Unsupported collection.');
}
http.createServer(async(req,res)=>{
 try {
  if (localOnly && (!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress) || !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(req.headers.host||''))) return send(res,403,{error:'Local access only.'});
  const url=new URL(req.url,'http://localhost'); const pathname=url.pathname;
  if(req.method==='GET' && ['/', '/app.js', '/style.css'].includes(pathname)) { const file=pathname==='/'?'index.html':pathname.slice(1); const types={'index.html':'text/html; charset=utf-8','app.js':'text/javascript; charset=utf-8','style.css':'text/css; charset=utf-8'}; return send(res,200,fs.readFileSync(path.join(__dirname,file)),types[file]); }
  const media=pathname.match(/^\/media\/([a-zA-Z0-9-]+\.(png|jpg|webp|mp4|webm))$/);
  if(req.method==='GET' && media) {
   const info=store.mediaInfo(media[1]);if(!info)return send(res,404,{error:'Media not found.'});
   return require('./serve-db-media.cjs')(req,res,media[1],info,store);
  }
  if(!pathname.startsWith('/api/')) return send(res,404,{error:'Not found'});
  if(req.method!=='GET' && req.headers.origin && new URL(req.headers.origin).host!==req.headers.host) return send(res,403,{error:'Invalid origin'});
  if(pathname==='/api/login' && req.method==='POST') {
   const ip=req.socket.remoteAddress; const record=attempts.get(ip)||{count:0,until:Date.now()+600000}; if(record.until<Date.now()){record.count=0;record.until=Date.now()+600000;} if(record.count>=10) return send(res,429,{error:'Too many attempts. Try again in 10 minutes.'});
   const input=JSON.parse((await body(req,4096)).toString()); const candidate=crypto.scryptSync(String(input.password||''),'hotfram-admin',32);
   if(!crypto.timingSafeEqual(hash,candidate)){record.count++;attempts.set(ip,record);return send(res,401,{error:'Invalid password.'});}
   attempts.delete(ip);const token=crypto.randomBytes(32).toString('hex');sessions.set(token,Date.now()+8*3600000);
   res.setHeader('Set-Cookie',`hotfram_session=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800${production?'; Secure':''}`);return send(res,200,{ok:true});
  }
  const token=localOnly ? 'local' : session(req); if(!token) return send(res,401,{error:'Sign in required.'});
  if(pathname==='/api/logout' && req.method==='POST') {sessions.delete(token);res.setHeader('Set-Cookie','hotfram_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0');return send(res,200,{ok:true});}
  if(pathname==='/api/session' && req.method==='GET') return send(res,200,{ok:true,localOnly});
  if(pathname==='/api/upload-video' && req.method==='POST') {
   const bytes=await body(req,50*1024*1024);
   let ext=''; if(bytes.length>=12 && bytes.toString('ascii',4,8)==='ftyp') ext='mp4';
   else if(bytes.length>=4 && bytes.subarray(0,4).equals(Buffer.from([0x1a,0x45,0xdf,0xa3]))) ext='webm';
   if(!ext)return send(res,400,{error:'Upload an MP4 or WebM video.'});
   const name=crypto.randomUUID()+'.'+ext;store.putMedia(name,ext==='mp4'?'video/mp4':'video/webm',bytes);
   return send(res,200,{url:'/media/'+name});
  }
  if(pathname==='/api/upload' && req.method==='POST') {
   const bytes=await body(req,32*1024*1024);
   const sharp=require('sharp');let compressed;
   try {
    const maxBytes=2*1024*1024;
    for(const [width,height,quality] of [[1600,2000,82],[1600,2000,68],[1400,1750,58],[1100,1375,50],[800,1000,42]]) {
     compressed=await sharp(bytes,{limitInputPixels:40000000}).rotate().resize({width,height,fit:'inside',withoutEnlargement:true}).webp({quality}).toBuffer();
     if(compressed.length<=maxBytes) break;
    }
    if(!compressed || compressed.length>maxBytes) throw new Error('Image exceeds limit');
   }
   catch { return send(res,400,{error:'Choose a valid image under 32 MB and 40 megapixels.'}); }
   const name=crypto.randomUUID()+'.webp';store.putMedia(name,'image/webp',compressed);
   return send(res,200,{url:'/media/'+name,originalBytes:bytes.length,storedBytes:compressed.length});
  }
  const match=pathname.match(/^\/api\/records\/(frames|stories|settings|orders)(?:\/([a-zA-Z0-9-]+))?$/);
  if(!match) return send(res,404,{error:'Not found'});
  const [,collection,id]=match;
  if(collection==='settings' && id && id!=='site') return send(res,403,{error:'Unsupported setting.'});
  if(req.method==='GET') return send(res,200,id?store.get(collection,id):(collection==='settings'?[store.get('settings','site')]:store.list(collection)));
  if(req.method==='DELETE' && id && ['frames','stories'].includes(collection)) {store.delete(collection,id);return send(res,200,{ok:true});}
  if(req.method==='PUT' && id) {
   const data=JSON.parse((await body(req)).toString());
   if(collection==='orders') {const order=store.get(collection,id);if(!order || !['new','confirmed','shipped','cancelled'].includes(data.status)) throw new Error('Invalid order status.');store.put(collection,id,{...order,status:data.status});}
   else { const clean=validate(collection,data); if(collection==='frames' && store.list('frames').some(x=>x.id!==id && x.model.toLowerCase()===clean.model.toLowerCase())) throw new Error('Frame name already exists.'); store.put(collection,id,clean); }
   return send(res,200,{ok:true});
  }
  return send(res,405,{error:'Method not allowed'});
 } catch(error) { if(!res.headersSent && !res.destroyed) send(res,400,{error:error.message||'Request failed'}); }
}).listen(Number(process.env.PORT||3001),localOnly ? '127.0.0.1' : (process.env.HOST||'127.0.0.1'),()=>console.log('CMS listening on port '+(process.env.PORT||3001)));



