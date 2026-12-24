export async function GET() { return Response.json({ status: "ok", service: "hotwheels-frames", timestamp: new Date().toISOString() }, { headers: { "Cache-Control": "no-store" } }); }
