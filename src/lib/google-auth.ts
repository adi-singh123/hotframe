import { createCipheriv, createDecipheriv, createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { OAuth2Client, CodeChallengeMethod } from "google-auth-library";
import { cookies } from "next/headers";

const production=process.env.NODE_ENV==="production";
const cookieName=production?"__Host-hotfram_oauth":"hotfram_oauth";
const redirectUri=()=>process.env.GOOGLE_REDIRECT_URI || (production
  ?"https://hotframe-seven.vercel.app/api/auth/google/callback"
  :"http://localhost:3000/api/auth/google/callback");
export function googleReturnUrl(status:string) { const url=new URL("/",redirectUri());url.searchParams.set("google",status);return url.toString(); }
export async function clearGoogle() { (await cookies()).set(cookieName,"",{httpOnly:true,secure:production,sameSite:"lax",path:"/",maxAge:0}); }
export function googleEnabled() { return !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET); }
export function googleClient() {
  if(!googleEnabled())throw new Error("Google sign-in is unavailable.");
  return new OAuth2Client(process.env.GOOGLE_CLIENT_ID,process.env.GOOGLE_CLIENT_SECRET,redirectUri());
}
function key() { return createHash("sha256").update("hotfram-oauth-v1:"+process.env.GOOGLE_CLIENT_SECRET).digest(); }
type Flow={state:string;nonce:string;verifier:string;expires:number};
function seal(flow:Flow) {
  const iv=randomBytes(12), cipher=createCipheriv("aes-256-gcm",key(),iv);
  const encrypted=Buffer.concat([cipher.update(JSON.stringify(flow),"utf8"),cipher.final()]);
  return Buffer.concat([iv,cipher.getAuthTag(),encrypted]).toString("base64url");
}
function unseal(value:string):Flow|null {
  try {
    const bytes=Buffer.from(value,"base64url");if(bytes.length<29)return null;
    const decipher=createDecipheriv("aes-256-gcm",key(),bytes.subarray(0,12));
    decipher.setAuthTag(bytes.subarray(12,28));
    const flow=JSON.parse(Buffer.concat([decipher.update(bytes.subarray(28)),decipher.final()]).toString("utf8")) as Flow;
    return flow.expires>Date.now()&&typeof flow.state==="string"&&typeof flow.nonce==="string"&&typeof flow.verifier==="string"?flow:null;
  }catch{return null;}
}
export async function beginGoogle() {
  const client=googleClient(), pkce=await client.generateCodeVerifierAsync();
  const flow:Flow={state:randomBytes(32).toString("base64url"),nonce:randomBytes(32).toString("base64url"),verifier:pkce.codeVerifier,expires:Date.now()+600000};
  (await cookies()).set(cookieName,seal(flow),{httpOnly:true,secure:production,sameSite:"lax",path:"/",maxAge:600});
  return client.generateAuthUrl({scope:["openid","email","profile"],state:flow.state,nonce:flow.nonce,code_challenge:pkce.codeChallenge,code_challenge_method:CodeChallengeMethod.S256,prompt:"select_account"});
}
function equal(a:string,b:string) {
  const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y);
}
export async function finishGoogle(code:string,state:string) {
  const jar=await cookies(), value=jar.get(cookieName)?.value;await clearGoogle();
  const flow=value&&googleEnabled()?unseal(value):null;
  if(!flow||!code||!equal(flow.state,state))throw new Error("Invalid sign-in request.");
  const client=googleClient();
  const {tokens}=await client.getToken({code,codeVerifier:flow.verifier,redirect_uri:redirectUri()});
  if(!tokens.id_token)throw new Error("Missing identity token.");
  const ticket=await client.verifyIdToken({idToken:tokens.id_token,audience:process.env.GOOGLE_CLIENT_ID});
  const payload=ticket.getPayload();
  if(!payload?.sub||!payload.email||!payload.email_verified||typeof payload.nonce!=="string"||!equal(payload.nonce,flow.nonce))throw new Error("Invalid Google identity.");
  return {subject:payload.sub,email:payload.email.toLowerCase(),name:payload.name||"Google customer"};
}
