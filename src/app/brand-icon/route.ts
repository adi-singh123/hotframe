import sharp from "sharp";
import { store } from "@/lib/cms";
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export async function GET(request: Request) {
  const size=new URL(request.url).searchParams.get("size")==="180"?180:512;
  const site=await store.get("settings","site");
  const match=String(site?.logoUrl||"").match(/^\/(?:media|uploads)\/([a-zA-Z0-9-]+\.(?:png|jpg|webp))$/);
  if(!match)return Response.redirect(new URL("/apple-touch-icon.png",request.url),307);
  const info=await store.mediaInfo(match[1]);
  const bytes=info?await store.readMedia(match[1],0,info.size):null;
  if(!bytes)return Response.redirect(new URL("/apple-touch-icon.png",request.url),307);
  const logo=await sharp(bytes).resize(Math.round(size*.92),Math.round(size*.8),{fit:"inside"}).png().toBuffer();
  const icon=await sharp({create:{width:size,height:size,channels:4,background:"#171717"}}).composite([{input:logo,gravity:"centre"}]).png().toBuffer();
  return new Response(new Uint8Array(icon),{headers:{"Content-Type":"image/png","Cache-Control":"public, max-age=60, s-maxage=300"}});
}
