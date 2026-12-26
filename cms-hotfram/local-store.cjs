const Database = require('better-sqlite3');
const fs = require('node:fs');
const path = require('node:path');
const root = path.basename(process.cwd()) === 'cms-hotfram' ? path.resolve(process.cwd(), '..') : process.cwd();
const dbPath = process.env.HOTFRAM_DB || path.join(root, 'data', 'hotfram.sqlite');
fs.mkdirSync(path.dirname(dbPath), { recursive: true });
const db = new Database(dbPath);
db.exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS records (collection TEXT NOT NULL, id TEXT NOT NULL, data TEXT NOT NULL, updated TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(collection,id));');
const get = db.prepare('SELECT data FROM records WHERE collection=? AND id=?');
const list = db.prepare('SELECT data FROM records WHERE collection=? ORDER BY updated DESC, id');
const put = db.prepare('INSERT INTO records(collection,id,data,updated) VALUES(?,?,?,CURRENT_TIMESTAMP) ON CONFLICT(collection,id) DO UPDATE SET data=excluded.data, updated=CURRENT_TIMESTAMP');
const del = db.prepare('DELETE FROM records WHERE collection=? AND id=?');
db.exec('CREATE TABLE IF NOT EXISTS media (name TEXT PRIMARY KEY, content_type TEXT NOT NULL, bytes BLOB NOT NULL, created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)');
const mediaPut = db.prepare('INSERT INTO media (name, content_type, bytes) VALUES (?, ?, ?)');
const mediaInfo = db.prepare('SELECT content_type, length(bytes) AS size FROM media WHERE name=?');
const mediaRead = db.prepare('SELECT substr(bytes, ?, ?) AS bytes FROM media WHERE name=?');
db.exec('CREATE TABLE IF NOT EXISTS media (name TEXT PRIMARY KEY, content_type TEXT NOT NULL, bytes BLOB NOT NULL, created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)');
db.exec('CREATE TABLE IF NOT EXISTS upload_parts (upload_id TEXT NOT NULL, part INTEGER NOT NULL, bytes BLOB NOT NULL, created_at INTEGER NOT NULL, PRIMARY KEY(upload_id,part))');
const store = {
 saveUploadPart(id,part,bytes){if(part===0)db.prepare('DELETE FROM upload_parts WHERE created_at<?').run(Date.now()-3600000);db.prepare('INSERT OR REPLACE INTO upload_parts VALUES(?,?,?,?)').run(id,part,bytes,Date.now());},
 readUploadParts(id){return db.prepare('SELECT part,bytes FROM upload_parts WHERE upload_id=? ORDER BY part').all(id);},
 deleteUploadParts(id){db.prepare('DELETE FROM upload_parts WHERE upload_id=?').run(id);},
 createUser: (id,data) => db.prepare("INSERT OR IGNORE INTO records(collection,id,data) SELECT 'users',?,? WHERE NOT EXISTS (SELECT 1 FROM records WHERE collection='users' AND lower(json_extract(data,'$.email'))=lower(?))").run(id,JSON.stringify({...data,id}),data.email).changes===1,
 putMedia: (name,type,bytes) => mediaPut.run(name,type,bytes),
 mediaInfo: name => mediaInfo.get(name) || null,
 readMedia: (name,start=0,length=-1) => mediaRead.get(start+1,length,name)?.bytes || null,
 backup: filename => db.backup(filename),
 get: (collection,id) => { const row=get.get(collection,id); return row ? JSON.parse(row.data) : null; },
 list: collection => list.all(collection).map(row=>JSON.parse(row.data)),
 put: (collection,id,data) => put.run(collection,id,JSON.stringify({...data,id})),
 delete: (collection,id) => del.run(collection,id),
};
const seedPath = path.join(root, 'cms-hotfram', 'seed-media.sqlite');
if (fs.existsSync(seedPath)) {
 const seedDb = new Database(seedPath, { readonly: true, fileMustExist: true });
 try { for (const asset of seedDb.prepare('SELECT name, content_type, bytes FROM media').iterate()) {
  if (!store.mediaInfo(asset.name)) store.putMedia(asset.name, asset.content_type, asset.bytes);
 } } finally { seedDb.close(); }
}
if (!store.get('settings','site')) store.put('settings','site',{heroEyebrow:'A BETTER WAY TO FIND YOUR RIDE',heroTitle:'Find the frame that\nfeels like you.',heroDescription:'Explore standout frames, compare prices, and find the one you can picture in your space.',heroImage:'',heroAlt:'Featured frame'});
if (!store.get('settings','seed')) {
 const specs=[{label:'Material',value:'Wood and acrylic'},{label:'Frame size',value:'12 × 16 inches'},{label:'Finish',value:'Black'},{label:'Mounting',value:'Wall mount'},{label:'Package contents',value:'1 car frame'},{label:'Type',value:'Display frame'}];
 for (const [id,model,priceAmount,make] of [['gv','Grand Vitara',799,'Maruti Suzuki'],['creta','Creta',999,'Hyundai'],['nexon','Nexon',1499,'Tata Motors'],['thar','Thar',1999,'Mahindra']]) {
  if (!store.get('frames',id)) store.put('frames',id,{model,make,priceAmount,price:'₹'+priceAmount.toLocaleString('en-IN'),category:'SUV',imageUrl:'',imageUrls:[],highlights:specs,published:true});
 }
 for (const [id,category,label,title] of [['story-1','BUYING GUIDE','THE FIRST RIDE','A little help choosing your first frame'],['story-2','ON THE ROAD','WEEKEND ROUTE','Make room for the long way home'],['story-3','CAR CULTURE','GOOD DESIGN','The details that make a frame feel right']]) if (!store.get('stories',id)) store.put('stories',id,{category,label,title,published:true});
 store.put('settings','seed',{done:true});
}
const defaults=require('./content-defaults.cjs');
for(const page of defaults.pages) if(!store.get('pages',page.id)) store.put('pages',page.id,page);
module.exports=store;


