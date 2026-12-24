import { store } from "@/lib/cms";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(request: Request, { params }: { params: Promise<{ filename: string }> }) {
  const { filename } = await params;
  if (!/^[a-zA-Z0-9-]+\.(png|jpg|webp|mp4|webm)$/.test(filename)) return new Response(null, { status: 404 });
  const info = await store.mediaInfo(filename);
  if (!info) return new Response(null, { status: 404 });
  const headers: Record<string, string> = { "Content-Type": info.content_type, "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff", "Accept-Ranges": "bytes" };
  let start = 0, end = info.size - 1, status = 200;
  const range = request.headers.get("range");
  if (range) {
    const m = /^bytes=(\d+)-(\d*)$/.exec(range);
    if (!m) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${info.size}` } });
    start = Number(m[1]); end = m[2] ? Math.min(Number(m[2]), info.size - 1) : info.size - 1;
    if (start > end || start >= info.size) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${info.size}` } });
    status = 206; headers["Content-Range"] = `bytes ${start}-${end}/${info.size}`;
  }
  headers["Content-Length"] = String(end - start + 1);
  let offset = start;
  const stream = new ReadableStream<Uint8Array>({ async pull(controller) {
    if (offset > end) { controller.close(); return; }
    const bytes = await store.readMedia(filename, offset, Math.min(262144, end - offset + 1));
    if (!bytes) { controller.error(new Error("Media read failed")); return; }
    controller.enqueue(new Uint8Array(bytes)); offset += bytes.length;
  } });
  return new Response(stream, { status, headers });
}
