const {createClient}=require('@libsql/client');
const url=process.env.TURSO_DATABASE_URL, authToken=process.env.TURSO_AUTH_TOKEN;
if(!url||!authToken) throw new Error('Set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN.');
const client=createClient({url,authToken});
const tables={frames:'frames',users:'users',customerSessions:'customer_sessions',adminSessions:'admin_sessions',bags:'bags',orders:'orders',stories:'stories',settings:'settings',pages:'pages'};
const table=collection=>{if(!Object.hasOwn(tables,collection))throw new Error('Unsupported collection');return tables[collection];};
const execute=(sql,args=[])=>client.execute({sql,args});
const statement=(sql,args=[])=>({sql,args});
const blob=value=>{const bytes=Buffer.from(value);return bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);};
let initialization;
function ready(){
 if(!initialization) initialization=(async()=>{
  const sql=require('./schema.cjs');
  await client.batch(sql.split(';').map(s=>s.trim()).filter(Boolean),'write');
  const defaults=require('./content-defaults.cjs');
  const seed=defaults.pages.map(p=>{const q=recordStatement('pages',p.id,p);return {...q,sql:q.sql.split(' ON CONFLICT')[0]+' ON CONFLICT(id) DO NOTHING'};});
  seed.push(statement('INSERT OR IGNORE INTO settings(id,data) VALUES(?,?)',['site',JSON.stringify({...defaults.site,id:'site'})]));
  await client.batch(seed,'write');
 })().catch(error=>{initialization=undefined;throw error;});
 return initialization;
}
function recordStatement(collection,id,data){
 const d={...data,id}; const json=JSON.stringify(d);
 const fields={
  frames:[['model','make','category','price_amount','published'],[d.model,d.make||null,d.category,d.priceAmount,d.published?1:0]],
  users:[['name','email','salt','password_hash'],[d.name,d.email,d.salt,d.passwordHash]],
  customerSessions:[['user_id','expires'],[d.userId,d.expires]],
  adminSessions:[['expires'],[d.expires]],
  bags:[[],[]],
  orders:[['user_id','name','phone','address','pincode','state','email','price_amount','status','created_at'],[d.userId||null,d.name,d.phone,d.address,d.pincode,d.state,d.email||null,d.priceAmount,d.status,d.createdAt]],
  stories:[['title','category','published'],[d.title,d.category,d.published?1:0]],
  pages:[['title','intro','published'],[d.title,d.intro,d.published?1:0]],
  settings:[[],[]]
 }[collection];
 if(!fields)throw new Error('Unsupported collection');
 const columns=['id',...fields[0],'data'], values=[id,...fields[1],json];
 return statement('INSERT INTO '+table(collection)+' ('+columns.join(',')+') VALUES ('+columns.map(()=>'?').join(',')+') ON CONFLICT(id) DO UPDATE SET '+columns.slice(1).map(c=>c+'=excluded.'+c).join(',')+',updated_at=CURRENT_TIMESTAMP',values);
}
function relatedStatements(collection,id,d){
 const out=[];
 if(collection==='frames'){
  out.push(statement('DELETE FROM frame_highlights WHERE frame_id=?',[id]),statement('DELETE FROM frame_media WHERE frame_id=?',[id]));
  (d.highlights||[]).forEach((h,i)=>out.push(statement('INSERT INTO frame_highlights VALUES(?,?,?,?)',[id,i,h.label,h.value])));
  const sources=[...new Set([d.imageUrl,...(d.imageUrls||[])].filter(Boolean))];
  sources.forEach((src,i)=>out.push(statement('INSERT INTO frame_media VALUES(?,?,?)',[id,i,src])));
 }
 if(collection==='settings'){
  out.push(statement('DELETE FROM banner_slides WHERE settings_id=?',[id]));
  (d.heroSlides||[]).forEach((s,i)=>out.push(statement('INSERT INTO banner_slides VALUES(?,?,?,?,?)',[id,i,s.type,s.src,s.alt])));
 }
 if(collection==='bags'){
  out.push(statement('DELETE FROM bag_items WHERE user_id=?',[id]));
  Object.entries(d.items||{}).forEach(([frame,qty])=>out.push(statement('INSERT INTO bag_items VALUES(?,?,?)',[id,frame,qty])));
 }
 if(collection==='orders'){
  out.push(statement('DELETE FROM order_items WHERE order_id=?',[id]));
  (d.items||[]).forEach((item,i)=>out.push(statement('INSERT INTO order_items VALUES(?,?,(SELECT id FROM frames WHERE id=?),?,?,?)',[id,i,item.frameId,item.name,item.priceAmount,item.quantity])));
 }
 return out;
}
module.exports={
 async get(collection,id){await ready();const r=await execute('SELECT data FROM '+table(collection)+' WHERE id=?',[id]);if(!r.rows.length)return null;const data=JSON.parse(String(r.rows[0].data));if(collection==='bags'){const items=await execute('SELECT frame_id,quantity FROM bag_items WHERE user_id=?',[id]);data.items=Object.fromEntries(items.rows.map(x=>[String(x.frame_id),Number(x.quantity)]));}return data;},
 async list(collection){await ready();const r=await execute('SELECT data FROM '+table(collection)+' ORDER BY updated_at DESC,id');return r.rows.map(x=>JSON.parse(String(x.data)));},
 async createUser(id,data){await ready();const q=recordStatement('users',id,data);const r=await client.execute({...q,sql:q.sql.split(' ON CONFLICT')[0]+' ON CONFLICT DO NOTHING'});return r.rowsAffected===1;},
 async put(collection,id,data){await ready();await client.batch([recordStatement(collection,id,data),...relatedStatements(collection,id,data)],'write');},
 async delete(collection,id){await ready();await execute('DELETE FROM '+table(collection)+' WHERE id=?',[id]);},
 async saveUploadPart(id,part,bytes){await ready();if(part===0)await execute('DELETE FROM upload_parts WHERE created_at<?',[Date.now()-3600000]);await execute('INSERT INTO upload_parts(upload_id,part,bytes,created_at) VALUES(?,?,?,?) ON CONFLICT(upload_id,part) DO UPDATE SET bytes=excluded.bytes,created_at=excluded.created_at',[id,part,blob(bytes),Date.now()]);},
 async readUploadParts(id){await ready();const r=await execute('SELECT part,bytes FROM upload_parts WHERE upload_id=? ORDER BY part',[id]);return r.rows.map(x=>({part:Number(x.part),bytes:Buffer.from(x.bytes)}));},
 async deleteUploadParts(id){await ready();await execute('DELETE FROM upload_parts WHERE upload_id=?',[id]);},
 async consumeAdminAttempt(id,now){await ready();const expires=now+600000;const data=JSON.stringify({id,count:1,expires});const r=await execute("INSERT INTO admin_sessions(id,expires,data) VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET expires=CASE WHEN admin_sessions.expires<=? THEN excluded.expires ELSE admin_sessions.expires END, data=CASE WHEN admin_sessions.expires<=? THEN excluded.data ELSE json_set(admin_sessions.data,'$.count',coalesce(json_extract(admin_sessions.data,'$.count'),0)+1) END,updated_at=CURRENT_TIMESTAMP RETURNING data",[id,expires,data,now,now]);return JSON.parse(String(r.rows[0].data)).count;},
 async putMedia(name,type,bytes){await ready();const statements=[statement('INSERT INTO media(id,content_type,bytes) VALUES(?,?,?)',[name,type,blob(bytes)])];if(type.startsWith('video/'))statements.push(statement('INSERT INTO videos(id,content_type) VALUES(?,?)',[name,type]));await client.batch(statements,'write');},
 async mediaInfo(name){await ready();const r=await execute('SELECT content_type,length(bytes) AS size FROM media WHERE id=?',[name]);return r.rows.length?{content_type:String(r.rows[0].content_type),size:Number(r.rows[0].size)}:null;},
 async readMedia(name,start,length){await ready();const r=await execute('SELECT substr(bytes,?,?) AS bytes FROM media WHERE id=?',[start+1,length,name]);return r.rows.length?Buffer.from(r.rows[0].bytes):null;},
 close(){client.close();}
};

