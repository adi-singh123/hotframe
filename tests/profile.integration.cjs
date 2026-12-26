const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const net = require("node:net");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "hotframe-profile-test-"));
const env = { ...process.env, TURSO_DATABASE_URL:"", TURSO_AUTH_TOKEN:"", VERCEL:"", ADMIN_PASSWORD:"", HOTFRAM_DB:path.join(dir,"test.sqlite"), NODE_ENV:"production" };
const children = [];
function start(args, extra={}) {
  const child=spawn(process.execPath,args,{cwd:root,env:{...env,...extra},stdio:["ignore","pipe","pipe"]});
  child.stderr.on("data",chunk=>process.stderr.write(chunk));
  children.push(child);
}
async function wait(url) {
  for(let i=0;i<100;i++){
    if(children.some(c=>c.exitCode!==null)) throw Error("Test server exited early.");
    try{const r=await fetch(url);if(r.ok)return;}catch{}
    await new Promise(resolve=>setTimeout(resolve,500));
  }
  throw Error("Server did not start: "+url);
}
async function ensurePortAvailable(port) {
  const server=net.createServer();
  await new Promise((resolve,reject)=>{server.once("error",reject);server.listen(port,"127.0.0.1",resolve);});
  await new Promise(resolve=>server.close(resolve));
}
async function main(){
  const web="http://127.0.0.1:3197", cms="http://127.0.0.1:3198";
  try{
    await ensurePortAvailable(3197);await ensurePortAvailable(3198);
    try { fs.accessSync(path.join(root,".next","BUILD_ID")); } catch { throw Error("Build the website before running profile tests."); }
    start(["node_modules/next/dist/bin/next","start","-p","3197","-H","127.0.0.1"]);
    start(["cms-hotfram/server.cjs"],{PORT:"3198"});
    await wait(web+"/api/auth");await wait(cms+"/api/session");
    function call(url,method="GET",data,cookie,origin=web){
      return fetch(url,{method,headers:{Origin:origin,...(data?{"Content-Type":"application/json"}:{}),...(cookie?{Cookie:cookie}:{})},body:data?JSON.stringify(data):undefined});
    }
    async function signup(name,email){
      const r=await call(web+"/api/auth","POST",{mode:"signup",name,email,password:"Test-password-123!"});
      assert.equal(r.status,200);
      return r.headers.get("set-cookie").split(";")[0];
    }
    const a=await signup("Test Alpha","alpha@example.test"), b=await signup("Test Beta","beta@example.test");
    assert.equal((await call(web+"/api/profile")).status,401);
    const fields={name:"Test Alpha",phone:"9876543210",address:"12 Test Street",pincode:"302001"};
    assert.equal((await call(web+"/api/profile","PATCH",fields,a,"https://other.example")).status,403);
    assert.equal((await call(web+"/api/profile","PATCH",{...fields,phone:"123"},a)).status,400);
    const saved=await call(web+"/api/profile","PATCH",{...fields,id:"someone-else"},a);
    assert.equal(saved.status,200);
    const alpha=(await saved.json()).user;
    const beta=(await (await call(web+"/api/profile","GET",undefined,b)).json()).user;
    assert.equal(beta.email,"beta@example.test");assert.equal(beta.phone,"");assert.notEqual(beta.id,alpha.id);
    const own=(await (await call(web+"/api/profile","GET",undefined,a)).json()).user;
    assert.equal(own.address,fields.address);
    const users=await (await call(cms+"/api/records/users","GET",undefined,undefined,cms)).json();
    assert.equal(users.length,2);assert.equal(users[0].passwordHash,undefined);
    const detail=await (await call(cms+"/api/records/users/"+alpha.id,"GET",undefined,undefined,cms)).json();
    assert.equal(detail.phone,fields.phone);assert.equal(detail.pincode,fields.pincode);
    assert.equal(detail.passwordHash,undefined);assert.equal(detail.salt,undefined);assert.equal(detail.googleSub,undefined);
    console.log("Profile integration checks passed.");
  }finally{
    for(const child of children)child.kill();
  }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
