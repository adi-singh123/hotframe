import { store } from "@/lib/cms";
import { InfoPage } from "@/components/info-page";
import { notFound } from "next/navigation";
type PageContent = { title: string; intro: string; sections: { title: string; text: string }[]; published: boolean };
export async function ManagedInfoPage({ id }: { id: string }) {
  const page = await store.get("pages", id) as PageContent | null;
  if (!page?.published) notFound();
  const site = await store.get("settings", "site");
  return <InfoPage title={page.title} intro={page.intro} sections={page.sections} contactEmail={id === "contact" ? String(site?.supportEmail || "") : ""} />;
}

