import { beginGoogle, googleEnabled, googleReturnUrl } from "@/lib/google-auth";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export async function GET() {
  if(!googleEnabled())return Response.redirect(googleReturnUrl("unavailable"));
  try{return Response.redirect(await beginGoogle());}
  catch{return Response.redirect(googleReturnUrl("error"));}
}
