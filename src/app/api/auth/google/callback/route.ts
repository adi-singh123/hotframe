import { clearGoogle, finishGoogle, googleReturnUrl } from "@/lib/google-auth";
import { googleUser, endSession, startSession } from "@/lib/customer-auth";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export async function GET(request:Request) {
  const params=new URL(request.url).searchParams;
  try {
    if(params.has("error")||!params.get("code")||!params.get("state")) {
      await clearGoogle();return Response.redirect(googleReturnUrl("cancelled"));
    }
    const identity=await finishGoogle(params.get("code")!,params.get("state")!);
    const user=await googleUser(identity);
    if(!user)return Response.redirect(googleReturnUrl("account-exists"));
    await endSession();await startSession(user.id);
    return Response.redirect(googleReturnUrl("success"));
  }catch {
    await clearGoogle();
    return Response.redirect(googleReturnUrl("error"));
  }
}
