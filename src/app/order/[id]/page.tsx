import Link from "next/link";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { PageFaq } from "@/components/page-faq";
import { getSeoSite } from "@/lib/seo";
import { notFound } from "next/navigation";
import { store } from "@/lib/cms";
export const metadata = { title: "Order confirmation", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const order = /^[a-f0-9-]{36}$/.test(id) ? await store.get("orders", id) : null;
  if (!order) notFound();
  const site=await getSeoSite();
  return <><Breadcrumbs origin={site.origin} items={[{name:"Home",path:"/"},{name:"Order confirmation",path:"/order/"+id}]}/><main className="info-page"><h1>Order request received</h1><p className="info-intro">Your request for {String(order.frameName)} has been saved.</p><p>Reference: {id}</p><p>Status: {String(order.status)}</p><Link href="/" className="info-contact-link">Back to home</Link>  <PageFaq defaults={[{question:"Where can I find my order reference?",answer:"Your order reference is shown on this confirmation page."}]}/>
  </main></>;
}
