const fs=require('node:fs');const path=require('node:path');const store=require('./local-store.cjs');
const root=path.resolve(__dirname,'..');const publicDir=path.join(root,'public');const backupDir=path.join(root,'data','backups');fs.mkdirSync(backupDir,{recursive:true});
const types={'.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.mp4':'video/mp4','.webm':'video/webm'};
async function main(){
 const stamp=new Date().toISOString().replace(/[:.]/g,'-');await store.backup(path.join(backupDir,'before-media-'+stamp+'.sqlite'));
 const files=[];const uploads=path.join(publicDir,'uploads');
 if(fs.existsSync(uploads))for(const entry of fs.readdirSync(uploads,{withFileTypes:true})){if(entry.isFile()&&/^[a-zA-Z0-9-]+\.(png|jpg|webp|mp4|webm)$/.test(entry.name))files.push({file:path.join(uploads,entry.name),name:entry.name,upload:true});}
 for(const [source,name] of [['fallback image.png','fallback-image.png'],['logo.png','logo-original.png'],['brand-logo.webp','brand-logo.webp']]){const file=path.join(publicDir,source);if(fs.existsSync(file))files.push({file,name,upload:false});}
 for(const item of files){const bytes=fs.readFileSync(item.file);const type=types[path.extname(item.name).toLowerCase()];const existing=store.mediaInfo(item.name);if(!existing)store.putMedia(item.name,type,bytes);const stored=store.readMedia(item.name,0,bytes.length);if(!stored||!bytes.equals(stored))throw Error('Media verification failed: '+item.name);}
 function rewrite(value){if(typeof value==='string')return value.replace(/^\/uploads\//,'/media/').replace(/^\/fallback%20image\.png$/,'/media/fallback-image.png');if(Array.isArray(value))return value.map(rewrite);if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,rewrite(v)]));return value;}
 for(const collection of ['frames','stories','settings','orders'])for(const record of store.list(collection))store.put(collection,record.id,rewrite(record));
 await store.backup(path.join(backupDir,'after-media-'+stamp+'.sqlite'));
 for(const item of files){const resolved=path.resolve(item.file);const parent=item.upload?uploads:publicDir;if(path.dirname(resolved)!==parent)throw Error('Unexpected migration path');fs.unlinkSync(resolved);}
 console.log('Migrated and verified '+files.length+' media files. Database backups saved in data/backups.');
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
