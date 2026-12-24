import Link from "next/link";

type Section = { title: string; text: string };
export function InfoPage({ title, intro, sections, contact = false }: { title: string; intro: string; sections: Section[]; contact?: boolean }) {
  return (
    <main className="info-page">
      <Link href="/" className="detail-back">← Back to home</Link>
      <h1>{title}</h1>
      <p className="info-intro">{intro}</p>
      {sections.map((section) => <section key={section.title}><h2>{section.title}</h2><p>{section.text}</p></section>)}
      {contact && <p><a className="info-contact-link" href="mailto:hello@example.com">Email our team</a></p>}
    </main>
  );
}
