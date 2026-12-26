import sharp from "sharp";
import { store } from "@/lib/cms";
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export async function GET(request: Request) {
  const site=await store.get("settings","site");
  const source=String(site?.logoUrl||"");
  const match=source.match(/^\/(?:media|uploads)\/([a-zA-Z0-9-]+\.(?:png|jpg|webp))$/);
  if(!match)return Response.redirect(new URL("/hotframe-logo-social.png",request.url),307);
  const info=await store.mediaInfo(match[1]);
  if(!info)return Response.redirect(new URL("/hotframe-logo-social.png",request.url),307);
  const bytes=await store.readMedia(match[1],0,info.size);
  if(!bytes)return Response.redirect(new URL("/hotframe-logo-social.png",request.url),307);
  const logo=await sharp(bytes).resize(780,430,{fit:"inside"}).png().toBuffer();
  const image=await sharp({create:{width:1200,height:630,channels:3,background:"#171717"}}).composite([{input:logo,gravity:"centre"}]).png().toBuffer();
  return new Response(new Uint8Array(image),{headers:{"Content-Type":"image/png","Cache-Control":"public, max-age=60, s-maxage=300"}});
}
