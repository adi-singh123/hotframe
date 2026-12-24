import Link from "next/link";
import { notFound } from "next/navigation";
import { store } from "@/lib/cms";
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const order = /^[a-f0-9-]{36}$/.test(id) ? await store.get("orders", id) : null;
  if (!order) notFound();
  return <main className="info-page"><h1>Order request received</h1><p className="info-intro">Your request for {String(order.frameName)} has been saved.</p><p>Reference: {id}</p><p>Status: {String(order.status)}</p><Link href="/" className="info-contact-link">Back to home</Link></main>;
}
