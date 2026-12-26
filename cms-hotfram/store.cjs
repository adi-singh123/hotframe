// Select the database at request time so configuration errors can be reported by health checks.
let active;
function getStore(){
 if(active)return active;
 const url=process.env.TURSO_DATABASE_URL, token=process.env.TURSO_AUTH_TOKEN;
 if(Boolean(url)!==Boolean(token))throw new Error('Both TURSO_DATABASE_URL and TURSO_AUTH_TOKEN are required.');
 if(process.env.VERCEL && (!url || !token))throw new Error('Turso environment variables are required on Vercel.');
 active=url?require('./remote-store.cjs'):require('./local-store.cjs');
 return active;
}
for(const method of ['get','list','put','delete','putMedia','mediaInfo','readMedia','createUser','saveUploadPart','readUploadParts','deleteUploadParts','consumeAdminAttempt']){
 module.exports[method]=(...args)=>getStore()[method](...args);
}
module.exports.close=()=>active?.close?.();

